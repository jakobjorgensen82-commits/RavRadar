#!/usr/bin/env python3
"""Acquire and atomically seal the private Copernicus current range cache."""
from __future__ import annotations

import argparse
import importlib.metadata
import json
import math
import os
import shutil
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, NamedTuple

from lib.copernicus_current import (
    COMPONENT_PAIR,
    FUTURE_ACQUISITION_FRESHNESS_HOURS,
    PreparedJsonSnapshot,
    VerifiedPreparedJsonSnapshot,
    empty_shadow,
    LOCAL_MAX_DISTANCE_KM,
    REQUEST_CONTRACT_ID,
    SELECTION_POLICY_ID,
    atomic_write_shadow,
    atomic_write_shadow_checkpoint,
    canonical_sha256,
    _commit_verified_json_snapshot,
    _discard_prepared_json_snapshot,
    _prepare_validated_json_snapshot,
    _verify_prepared_json_document,
    _verify_prepared_json_snapshot,
    file_sha256,
    load_shadow_with_salvage,
    load_targets,
    make_acquisition,
    copernicus_source_contract,
    make_coverage_collection,
    make_record,
    merge_cache_evidence,
    nearest_shared_uv_times,
    required_pairs_sha256,
    safe_shadow_summary,
    select_required_records,
    utc_iso,
    validated_native_times,
    validate_shadow,
    validate_target_registry,
)
from lib.copernicus_current_source_stage import (
    PINNED_PRODUCTS,
    SOURCE_STAGE_STATUS,
    SPATIAL_SHARD_LATITUDE_DEGREES,
    SPATIAL_SHARD_LONGITUDE_DEGREES,
    SPATIAL_SHARD_MAX_TARGETS,
    SPATIAL_SHARD_POLICY_ID,
    atomic_write_source_stage,
    atomic_write_source_stage_progress,
    build_source_stage,
    build_source_stage_progress,
    build_source_stage_progress_values,
    _build_source_stage_progress_from_validated_shadow,
    eligible_target,
    make_source_attempt,
    historical_admission_policy_sha256,
    historical_positive_admissions_from_attempts,
    source_attempt_product,
    stage_positive_evidence,
    safe_source_stage_summary,
    select_source_order_admissible_records,
    validate_reusable_source_stage,
)
from lib.copernicus_target_identity import target_fingerprint
from lib.current_model_reference import extract_subset_model_references
from lib.copernicus_current_donor_bank import (
    BANK_MAX_BYTES, DEFAULT_DONOR_BANK,
    _advance_validated_copernicus_donor_bank,
    _project_validated_donor_shadow,
    atomic_write_copernicus_donor_bank,
    build_copernicus_donor_bank, legacy_donor_bank, load_copernicus_donor_bank,
    projected_donor_shadow, validate_copernicus_donor_bank,
)
from lib.copernicus_current_segment_journal import (
    append_segment_journal,
    default_segment_journal_path,
    load_segment_journal,
    remove_segment_journal,
)


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TARGETS = ROOT / ".cache/copernicus-current-targets.json"
DEFAULT_AUTHORITATIVE_TARGETS = ROOT / "data/live/coastal-parts-v2.json"
DEFAULT_SHADOW = ROOT / ".cache/copernicus-current-shadow.json"
DEFAULT_SOURCE_STAGE = ROOT / ".cache/copernicus-current-source-stage.json"
DEFAULT_REPORT = ROOT / "data/diagnostics/copernicus-current-pilot.json"
DEFAULT_SUMMARY = ROOT / "data/diagnostics/copernicus-current-pilot.txt"
SOFT_DEADLINE_EPOCH_ENV = "RAVRADAR_COPERNICUS_SOFT_DEADLINE_EPOCH"
BOUNDED_PROGRESS_EXIT_CODE = 75
DATASET_UPDATING_MAX_ATTEMPTS = 2
DATASET_UPDATING_BACKOFF_SECONDS = 5.0
OPERATIONAL_REFRESH_MAX_SHARDS = max(
    0,
    int(os.getenv("COPERNICUS_OPERATIONAL_REFRESH_MAX_SHARDS", "4")),
)
OPERATIONAL_REFRESH_MIN_REMAINING_SECONDS = 45.0
OPERATIONAL_SHARD_START_MIN_REMAINING_SECONDS = 45.0
QUARANTINE_MAX_FILES_PER_PATH = 2
QUARANTINE_MAX_BYTES_PER_PATH = 1024 * 1024 * 1024
RECOVERED_DONOR_BANKS: dict[Path, str] = {}
# Process-local proof that one exact donor-bank object and its disposable
# projection completed the full bank -> shadow -> source-stage transaction.
# This is never persisted and cannot authorize source admission; it only avoids
# rebuilding and rewriting an already identical generation later in this run.
NORMALIZED_DONOR_GENERATIONS: dict[tuple[Path, Path], dict[str, Any]] = {}


class CopernicusOperationalBudgetReached(RuntimeError):
    """Signal that validated progress was saved before the wrapper deadline."""


class CopernicusDatasetUpdatingDeferred(RuntimeError):
    """A retryable upstream update, never evidence of an empty data response."""


class PersistedSourceStageProgress(NamedTuple):
    shadow: dict[str, Any]
    record_refs: list[dict[str, Any]]
    missing_pairs: list[dict[str, Any]]
    excluded_refs: list[dict[str, Any]]


def donor_snapshot_binding(
    bank_sha256: str,
    targets: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "kind": "copernicus-donor-generation",
        "bankSha256": bank_sha256,
        "targetRegistrySha256": target_fingerprint(targets),
    }


def shadow_snapshot_binding(
    target_identities: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    return {
        "kind": "copernicus-shadow-checkpoint",
        "targetRegistrySha256": target_fingerprint(
            list(target_identities.values())
        ),
    }


def source_stage_snapshot_binding(
    *,
    bank_sha256: str,
    shadow_sha256: str,
    registry: dict[str, Any],
    target_identities: dict[str, dict[str, Any]],
    attempts: list[dict[str, Any]],
) -> dict[str, Any]:
    return {
        "kind": "copernicus-source-stage-progress",
        "bankSha256": bank_sha256,
        "shadowSha256": shadow_sha256,
        "registrySha256": canonical_sha256(registry),
        "targetRegistrySha256": target_fingerprint(
            list(target_identities.values())
        ),
        "attemptsSha256": canonical_sha256(attempts),
    }


COPERNICUS_SHARD_DATA_ERRORS = (
    ImportError,
    IndexError,
    KeyError,
    OSError,
    OverflowError,
    RuntimeError,
    TypeError,
    ValueError,
)


def quarantine_invalid_private_file(path: Path, label: str, *, preserve_source: bool = False) -> None:
    """Retain bounded invalid evidence; never overwrite a different generation."""
    if not path.exists() or path.stat().st_size <= 0:
        return
    if path.is_symlink() or not path.is_file():
        raise RuntimeError("Copernicus quarantine source is not a regular private file")
    digest = file_sha256(path).removeprefix("sha256:")
    quarantine = path.with_name(f"{path.name}.invalid-{digest}")
    retained = list(path.parent.glob(path.name + ".invalid-*"))
    if any(row.is_symlink() or not row.is_file() for row in retained):
        raise RuntimeError("Copernicus quarantine contains a nonregular entry")
    retained_bytes = sum(row.stat().st_size for row in retained)
    if len(retained) > QUARANTINE_MAX_FILES_PER_PATH or retained_bytes > QUARANTINE_MAX_BYTES_PER_PATH:
        raise RuntimeError("Copernicus quarantine budget is full; original bytes retained")
    if quarantine.exists():
        if quarantine.stat().st_size != path.stat().st_size or file_sha256(quarantine) != "sha256:" + digest:
            raise RuntimeError("Copernicus quarantine identity collision; original bytes retained")
        # An identical archived copy already exists; do not replace it.
        if not preserve_source:
            path.unlink()
    else:
        if (len(retained) >= QUARANTINE_MAX_FILES_PER_PATH
            or retained_bytes + path.stat().st_size > QUARANTINE_MAX_BYTES_PER_PATH):
            raise RuntimeError("Copernicus quarantine budget is full; original bytes retained")
        # Exclusive hard-link creation provides portable no-clobber semantics.
        # Both names survive if interrupted before unlink; no payload is lost.
        os.link(path, quarantine)
        if not preserve_source:
            path.unlink()
    print(
        f"Quarantined invalid private Copernicus {label}; "
        f"contentSha256Prefix={digest[:12]}.",
        flush=True,
    )


def mark_donor_bank_written() -> None:
    """Expose only a completed atomic bank commit, before projection writes."""
    output = os.getenv("GITHUB_OUTPUT")
    if output:
        with Path(output).open("a", encoding="utf-8") as handle:
            handle.write("donor_bank_written=true\n")


def prepare_recovered_donor_replacement(path: Path) -> Path:
    """Preserve damaged original bytes before one atomic replacement."""
    identity = path.resolve()
    original_sha = RECOVERED_DONOR_BANKS.get(identity)
    if original_sha is not None and path.exists():
        if file_sha256(path) != original_sha:
            raise RuntimeError("Recovered Copernicus donor input changed before commit")
        # Keep the authoritative bank pathname until the ONE atomic pointer
        # swap. A crash must not make startup revive a maskless legacy file.
        quarantine_invalid_private_file(path, "recoverable donor bank", preserve_source=True)
    return identity


def commit_donor_bank(path: Path, bank: dict[str, Any], *, targets: list[dict[str, Any]]) -> None:
    """Preserve damaged original bytes before promoting a recovered generation."""
    identity = prepare_recovered_donor_replacement(path)
    atomic_write_copernicus_donor_bank(path, bank, targets=targets)
    RECOVERED_DONOR_BANKS.pop(identity, None)
    mark_donor_bank_written()


def commit_prepared_donor_generation(
    prepared: PreparedJsonSnapshot,
    *,
    verified: VerifiedPreparedJsonSnapshot,
) -> dict[str, Any]:
    path = prepared.destination
    identity = prepare_recovered_donor_replacement(path)
    if verified.snapshot is not prepared:
        raise RuntimeError("Verified Copernicus donor identity changed")
    bank = _commit_verified_json_snapshot(verified)
    RECOVERED_DONOR_BANKS.pop(identity, None)
    mark_donor_bank_written()
    return bank


PRODUCTS = [dict(row) for row in PINNED_PRODUCTS]
ADVISORY_HISTORY_MAX_SHARDS_PER_PRODUCT = max(
    1,
    int(os.getenv("COPERNICUS_ADVISORY_HISTORY_MAX_SHARDS_PER_PRODUCT", "1")),
)
ADVISORY_HISTORY_MAX_SECONDS = max(
    30,
    int(os.getenv("COPERNICUS_ADVISORY_HISTORY_MAX_SECONDS", "180")),
)
REQUEST_SEGMENT_SPLIT_MINIMUM_MISSING_HOURS = 24
REQUEST_SEGMENT_MAX_ENVELOPE_HOURS = 24
# Every completed segment is first fsync'ed as a small immutable receipt.  The
# full bank -> shadow -> source-stage transaction remains mandatory, but is
# amortized across this bounded number of already durable receipts.
SEGMENTS_PER_DONOR_CONSOLIDATION = 6


def arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--targets", type=Path, default=DEFAULT_TARGETS)
    parser.add_argument("--authoritative-targets", type=Path, default=DEFAULT_AUTHORITATIVE_TARGETS)
    parser.add_argument("--shadow", type=Path, default=DEFAULT_SHADOW)
    parser.add_argument("--source-stage", type=Path, default=DEFAULT_SOURCE_STAGE)
    parser.add_argument("--donor-bank", type=Path)
    parser.add_argument("--segment-journal", type=Path)
    parser.add_argument("--acquisition-plan", type=Path)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--summary", type=Path, default=DEFAULT_SUMMARY)
    parser.add_argument("--at", help="Locked productionReferenceAt; must match the target registry")
    parser.add_argument("--fixture-directory", type=Path, help="Use local NetCDF fixtures")
    parser.add_argument("--acquisition-at", help="Deterministic actual acquisition clock for tests")
    parser.add_argument(
        "--refresh-only",
        action="store_true",
        help="Refresh still-selectable records for the next run without delaying closure",
    )
    parser.add_argument(
        "--checkpoint-only",
        action="store_true",
        help=(
            "Replay durable segment receipts and atomically refresh the reusable "
            "source stage without provider or network work"
        ),
    )
    parser.add_argument(
        "--reuse-baseline-on-checkpoint",
        action="store_true",
        help=(
            "During wrapper-owned timeout recovery, retain an already exact "
            "bank/shadow/source-stage baseline and leave validated segment "
            "receipts for the next ordinary consolidation"
        ),
    )
    parsed = parser.parse_args()
    if parsed.refresh_only and parsed.checkpoint_only:
        parser.error("--refresh-only and --checkpoint-only are mutually exclusive")
    if parsed.reuse_baseline_on_checkpoint and not parsed.checkpoint_only:
        parser.error("--reuse-baseline-on-checkpoint requires --checkpoint-only")
    if parsed.donor_bank is None:
        parsed.donor_bank = (DEFAULT_DONOR_BANK if parsed.shadow == DEFAULT_SHADOW else
                             parsed.shadow.with_name("copernicus-current-donor-bank.json"))
    if parsed.segment_journal is None:
        parsed.segment_journal = default_segment_journal_path(parsed.donor_bank)
    if parsed.acquisition_plan is None:
        parsed.acquisition_plan = (Path(".cache/weather-current-acquisition-plan.json")
                                   if parsed.shadow == DEFAULT_SHADOW else
                                   parsed.shadow.with_name("weather-current-acquisition-plan.json"))
    return parsed


def parse_time(value: Any, label: str) -> datetime:
    parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError(f"{label} must include a timezone")
    return parsed.astimezone(timezone.utc)


def selected_reference(value: str | None, registry: dict[str, Any]) -> datetime:
    registry_reference = parse_time(registry["productionReferenceAt"], "registry production reference")
    requested = registry_reference if value is None else parse_time(value, "requested production reference")
    if requested != registry_reference:
        raise RuntimeError("Copernicus production reference cannot be rebound after the DMI-gap matrix was built")
    return registry_reference


def acquisition_witness_reference(reference: datetime, acquisition_at: datetime) -> datetime:
    """Give a late positive witness its real acquisition hour, never a new H0."""
    if (acquisition_at - reference).total_seconds() > FUTURE_ACQUISITION_FRESHNESS_HOURS * 3600:
        return acquisition_at.replace(minute=0, second=0, microsecond=0)
    return reference


def source_stage_projection_time(reference: datetime, updated_at: datetime) -> datetime:
    """Late IN_PROGRESS is an H0 projection, as in normal stage rebase.

    This is not an acquisition/write timestamp. Shadow/donor updatedAt and all
    immutable acquisition/witness times remain the actual observed times. The
    unchanged H0 journal filter must remove expired negative evidence first.
    """
    return reference if acquisition_witness_reference(reference, updated_at) != reference else updated_at


def within_witness_window(valid_time: str, witness_reference: datetime) -> bool:
    hours = (parse_time(valid_time, "witness request valid time") - witness_reference).total_seconds() / 3600
    return 0 <= hours <= 117


def spatial_shards(targets: list[dict[str, Any]], product: dict[str, Any]) -> list[dict[str, Any]]:
    """Create fixed-cell, bounded and ordering-independent request shards."""
    buckets: dict[tuple[int, int], list[dict[str, Any]]] = {}
    for target in targets:
        longitude, latitude = map(float, target["waterPoint"])
        x = math.floor((longitude - float(product["minimumLongitude"])) / SPATIAL_SHARD_LONGITUDE_DEGREES)
        y = math.floor((latitude - float(product["minimumLatitude"])) / SPATIAL_SHARD_LATITUDE_DEGREES)
        buckets.setdefault((x, y), []).append(target)
    shards: list[dict[str, Any]] = []
    for bucket in sorted(buckets):
        rows = sorted(buckets[bucket], key=lambda row: str(row["partId"]))
        for offset in range(0, len(rows), SPATIAL_SHARD_MAX_TARGETS):
            chunk = rows[offset:offset + SPATIAL_SHARD_MAX_TARGETS]
            shards.append({
                "shardId": f"{product['source']}:{bucket[0]}:{bucket[1]}:{offset // SPATIAL_SHARD_MAX_TARGETS}",
                "targets": chunk,
            })
    return shards


def operational_shard_work_order(
    *,
    targets: list[dict[str, Any]],
    acquisition_at: datetime,
) -> list[dict[str, Any]]:
    """Rotate each product queue, then interleave products deterministically.

    The order deliberately does not use stored provider-attempt or acquisition
    records. Those are admission/provenance evidence with different retention rules and
    must not double as a durable scheduler cursor.  A time-slot/attempt-derived
    rotation uses each queue's actual length. Consecutive four-hour normal
    runs move one shard forward; indexing by UTC hour would move four shards
    and could permanently skip some in an even-sized queue.
    Fixed product round-robin keeps Baltic from hiding AMM15 behind its longer
    queue. Shard membership and original shard indices never change.
    """
    queues: list[list[dict[str, Any]]] = []
    for product_rank, product in enumerate(PRODUCTS):
        source_targets = [row for row in targets if eligible_target(row, product)]
        product_rows = [
            {
                "product": product,
                "productRank": product_rank,
                "shardIndex": shard_index,
                "shard": shard,
            }
            for shard_index, shard in enumerate(
                spatial_shards(source_targets, product)
            )
        ]
        if product_rows:
            offset = operational_rotation_slot(
                acquisition_at, shard_count=len(product_rows),
            )
            product_rows = product_rows[offset:] + product_rows[:offset]
        queues.append(product_rows)

    interleaved: list[dict[str, Any]] = []
    for ordinal in range(max((len(queue) for queue in queues), default=0)):
        for queue in queues:
            if ordinal < len(queue):
                interleaved.append(queue[ordinal])
    return interleaved


def operational_rotation_slot(acquisition_at: datetime, *, shard_count: int) -> int:
    """Return a queue-length-aware offset shared by normal and oneoff.

    Consecutive UTC four-hour slots advance one place for any queue length.
    The minute is deliberately excluded: variable DMI duration can move the
    Copernicus start into another quarter and must not reintroduce aliasing.
    Attempt ordinals move retries at one locked reference without a durable
    scheduler cursor.
    """
    if (not isinstance(acquisition_at, datetime)
            or acquisition_at.utcoffset() is None):
        raise ValueError("Copernicus scheduler acquisition time is invalid")
    if isinstance(shard_count, bool) or not isinstance(shard_count, int) or shard_count < 1:
        raise ValueError("Copernicus scheduler shard count is invalid")
    outer_attempt = int(os.getenv("RAVRADAR_COPERNICUS_ATTEMPT_ORDINAL", "0"))
    github_attempt = int(os.getenv("GITHUB_RUN_ATTEMPT", "1"))
    if not 0 <= outer_attempt <= 2 or not 1 <= github_attempt <= 100:
        raise ValueError("Copernicus scheduler attempt metadata is invalid")
    utc_acquisition = acquisition_at.astimezone(timezone.utc)
    return (
        int(utc_acquisition.timestamp() // (4 * 3600))
        + outer_attempt
        + github_attempt - 1
    ) % shard_count


def operational_source_required_pairs(
    *,
    remaining: set[tuple[str, str]],
    downstream_covered: set[tuple[str, str]],
    product: dict[str, Any],
    attempted_pairs_by_source: dict[str, set[tuple[str, str]]],
    target_by_id: dict[str, dict[str, Any]],
    baltic_product: dict[str, Any],
) -> set[tuple[str, str]]:
    """Return only real union holes currently admissible for one source.

    Historical attempts deliberately do not enter this function.  Only an
    exact attempt at the current production reference can suppress the same
    source request or satisfy AMM15's pair-level Baltic prerequisite.
    """
    source = product["source"]
    required = (
        remaining
        - downstream_covered
        - attempted_pairs_by_source[source]
    )
    if source != "copernicus-nws-amm15":
        return required
    return {
        pair
        for pair in required
        if not eligible_target(target_by_id[pair[0]], baltic_product)
        or pair in attempted_pairs_by_source["copernicus-baltic-nemo"]
    }


def operational_request_segments(
    pairs: set[tuple[str, str]],
) -> list[list[dict[str, str]]]:
    """Bound each provider call while preserving every exact requested pair.

    A large empty interval or a 24-hour request envelope starts a new segment.
    This changes no source admission, validity rule or part/time pair; it lets
    an ordinary run durably checkpoint work before a slow 118-hour subset can
    consume its entire bounded provider budget.
    """
    rows_by_time: dict[datetime, list[dict[str, str]]] = {}
    for part_id, valid_time in pairs:
        parsed = parse_time(valid_time, "required pair time")
        if (
            not part_id
            or parsed.minute != 0
            or parsed.second != 0
            or parsed.microsecond != 0
        ):
            raise RuntimeError("Copernicus request segment pair is invalid")
        rows_by_time.setdefault(parsed, []).append({
            "partId": part_id,
            "validTime": valid_time,
        })
    segments: list[list[dict[str, str]]] = []
    previous_time: datetime | None = None
    segment_start: datetime | None = None
    for valid_time in sorted(rows_by_time):
        missing_hours = (
            int((valid_time - previous_time).total_seconds() // 3600) - 1
            if previous_time is not None
            else 0
        )
        if previous_time is None or (
            missing_hours >= REQUEST_SEGMENT_SPLIT_MINIMUM_MISSING_HOURS
        ) or (segment_start is not None and (
            valid_time - segment_start
        ).total_seconds() >= REQUEST_SEGMENT_MAX_ENVELOPE_HOURS * 3600):
            segments.append([])
            segment_start = valid_time
        segments[-1].extend(sorted(
            rows_by_time[valid_time],
            key=lambda row: (row["validTime"], row["partId"]),
        ))
        previous_time = valid_time
    flattened = {
        (row["partId"], row["validTime"])
        for segment in segments
        for row in segment
    }
    if flattened != pairs or sum(map(len, segments)) != len(pairs):
        raise RuntimeError("Copernicus request segmentation changed exact pairs")
    return segments


def select_bounded_operational_refresh(
    candidates: list[dict[str, Any]],
    *,
    acquisition_at: datetime,
    touched_shards: set[tuple[str, str]],
) -> tuple[dict[str, Any], set[tuple[str, str]]] | None:
    """Rotate quality work by source/shard and request at most 24 hours.

    A full 118-hour quality request could spend the entire bounded slice on
    one slow subset, then repeat the same failed shard next run. The critical
    hole pass retains its own scheduler; this is only post-closure work.
    """
    available = [
        row for row in candidates
        if (row["source"], row["shard"]["shardId"]) not in touched_shards
    ]
    if not available:
        return None
    priority = min(row["priority"] for row in available)
    groups: dict[tuple[str, str], dict[str, Any]] = {}
    for row in available:
        if row["priority"] != priority:
            continue
        group_key = (row["source"], row["shard"]["shardId"])
        group = groups.setdefault(group_key, {
            "source": row["source"],
            "shard": row["shard"],
            "shardIndex": row["shardIndex"],
            "pairs": set(),
        })
        group["pairs"].add((row["partId"], row["validTime"]))
    product_queues = []
    for product in PRODUCTS:
        queue = sorted(
            (group for group in groups.values()
             if group["source"] == product["source"]),
            key=lambda group: group["shardIndex"],
        )
        if queue:
            slot = operational_rotation_slot(acquisition_at, shard_count=len(queue))
            queue = queue[slot:] + queue[:slot]
        product_queues.append(queue)
    ordered = [
        queue[index]
        for index in range(max(map(len, product_queues), default=0))
        for queue in product_queues
        if index < len(queue)
    ]
    group = ordered[0] if ordered else None
    if group is None:
        return None
    segments = operational_request_segments(group["pairs"])
    segment = segments[operational_rotation_slot(acquisition_at, shard_count=len(segments))]
    return group, {(row["partId"], row["validTime"]) for row in segment}


def operational_segment_work_key(
    product: dict[str, Any],
    shard: dict[str, Any],
    requested_pairs: list[dict[str, str]],
) -> tuple[str, str, str]:
    """Identify one exact provider segment without changing shard identity."""
    return (
        product["source"],
        shard["shardId"],
        required_pairs_sha256(requested_pairs),
    )


def available_operational_request_segments(
    *,
    product: dict[str, Any],
    shard: dict[str, Any],
    pairs: set[tuple[str, str]],
    failed_work_items: set[tuple[str, str, str]],
) -> list[tuple[list[dict[str, str]], tuple[str, str, str]]]:
    """Return exact segments not already failed during this invocation."""
    available = []
    for segment in operational_request_segments(pairs):
        segment_key = operational_segment_work_key(product, shard, segment)
        if segment_key not in failed_work_items:
            available.append((segment, segment_key))
    return available


def has_deferred_amm15_overlap(
    *,
    shard: dict[str, Any],
    remaining: set[tuple[str, str]],
    downstream_covered: set[tuple[str, str]],
    attempted_pairs_by_source: dict[str, set[tuple[str, str]]],
    target_by_id: dict[str, dict[str, Any]],
    baltic_product: dict[str, Any],
) -> bool:
    """Whether this AMM15 shard may become actionable after later Baltic work."""
    shard_part_ids = {row["partId"] for row in shard["targets"]}
    return any(
        pair[0] in shard_part_ids
        and eligible_target(target_by_id[pair[0]], baltic_product)
        and pair not in attempted_pairs_by_source["copernicus-baltic-nemo"]
        for pair in (
            remaining
            - downstream_covered
            - attempted_pairs_by_source["copernicus-nws-amm15"]
        )
    )


def request_bounds(targets: list[dict[str, Any]], product: dict[str, Any]) -> tuple[float, float, float, float]:
    if not targets:
        raise RuntimeError(f"No eligible targets for {product['source']}")
    longitudes = [row["waterPoint"][0] for row in targets]
    latitudes = [row["waterPoint"][1] for row in targets]
    bounds = (
        max(product["minimumLongitude"], min(longitudes) - 0.12),
        min(product["maximumLongitude"], max(longitudes) + 0.12),
        max(product["minimumLatitude"], min(latitudes) - 0.08),
        min(product["maximumLatitude"], max(latitudes) + 0.08),
    )
    if bounds[1] - bounds[0] > SPATIAL_SHARD_LONGITUDE_DEGREES + 0.240001:
        raise RuntimeError("Copernicus longitude shard exceeded its deterministic bound")
    if bounds[3] - bounds[2] > SPATIAL_SHARD_LATITUDE_DEGREES + 0.160001:
        raise RuntimeError("Copernicus latitude shard exceeded its deterministic bound")
    return bounds


def download_subset(
    product: dict[str, Any],
    targets: list[dict[str, Any]],
    start: datetime,
    end: datetime,
    output_directory: Path,
    shard_index: int,
) -> Path:
    import copernicusmarine
    import dask

    minimum_lon, maximum_lon, minimum_lat, maximum_lat = request_bounds(targets, product)
    subset_arguments = dict(
        dataset_id=product["datasetId"],
        dataset_version=product["datasetVersion"],
        variables=["uo", "vo"],
        minimum_longitude=minimum_lon,
        maximum_longitude=maximum_lon,
        minimum_latitude=minimum_lat,
        maximum_latitude=maximum_lat,
        start_datetime=start,
        end_datetime=end,
        coordinates_selection_method="nearest",
        output_filename=f"{product['source']}-{shard_index:03d}.nc",
        output_directory=output_directory,
        file_format="netcdf",
        service="geoseries",
        overwrite=True,
        disable_progress_bar=True,
        netcdf_compression_level=1,
        raise_if_updating=True,
    )
    for attempt in range(DATASET_UPDATING_MAX_ATTEMPTS):
        require_operational_time_budget()
        try:
            # Scope this fixed NetCDF/geoseries compute to the owned pilot
            # process instead of adopting an ambient process scheduler/pool.
            # Arguments, worker count and budgets stay unchanged; restore
            # the previous Dask configuration on success and every exception.
            with dask.config.set(scheduler="threads", pool=None):
                response = copernicusmarine.subset(**subset_arguments)
            break
        except copernicusmarine.DatasetUpdating:
            # This exception is not a RuntimeError in Toolbox 2.4.1. Convert
            # only this concrete upstream condition into the existing local
            # shard-error/checkpoint path. No COMPLETE/negative attempt exists.
            if (attempt + 1 >= DATASET_UPDATING_MAX_ATTEMPTS
                or not dataset_update_retry_time_available()):
                raise CopernicusDatasetUpdatingDeferred(
                    "Copernicus dataset is updating; the uncompleted request remains retryable"
                ) from None
            print("Copernicus dataset update: one bounded retry before deferring the shard.", flush=True)
            time.sleep(DATASET_UPDATING_BACKOFF_SECONDS)
    path = Path(response.file_path)
    if not path.exists() or path.stat().st_size <= 0:
        raise RuntimeError(f"Copernicus returned no subset for {product['source']}")
    return path


def fixture_path(directory: Path, product: dict[str, Any], shard_index: int) -> Path:
    shard = directory / f"{product['source']}-{shard_index:03d}.nc"
    path = shard if shard.exists() else directory / f"{product['source']}.nc"
    if not path.exists() or path.stat().st_size <= 0:
        raise RuntimeError(f"Missing Copernicus fixture for {product['source']} shard {shard_index}")
    return path


def acquire_shard_rows(
    *,
    product: dict[str, Any],
    shard_targets: list[dict[str, Any]],
    times_by_part: dict[str, list[datetime]],
    fixture_directory: Path | None,
    temporary: Path,
    shard_index: int,
) -> tuple[str, list[datetime], list[dict[str, Any]]]:
    """Download/read one provider shard and return its exact requested rows.

    An absent requested native hour is an honest no-record in the COMPLETE
    request attempt.  A malformed time axis or any row outside the immutable
    part/time request remains fatal.  The caller checkpoints returned siblings
    and derives the residual from the full original request.
    """
    source = product["source"]
    dataset_version = product.get("datasetVersion")
    if not isinstance(dataset_version, str) or (
        product.get("productId"), product.get("datasetId"), dataset_version
    ) != copernicus_source_contract(source, dataset_version):
        raise ValueError("Copernicus subset source product/dataset/version is not pinned")
    if fixture_directory is None and dataset_version != copernicus_source_contract(source)[2]:
        raise ValueError("Copernicus live current requests require the current dataset version")
    native_times = sorted({
        value for values in times_by_part.values() for value in values
    })
    requested_pairs = {
        (part_id, utc_iso(valid_time))
        for part_id, valid_times in times_by_part.items()
        for valid_time in valid_times
    }
    if len(requested_pairs) != sum(len(values) for values in times_by_part.values()):
        raise RuntimeError("Copernicus shard request contains duplicate part/time pairs")
    path = (
        fixture_path(fixture_directory, product, shard_index)
        if fixture_directory
        else download_subset(
            product,
            shard_targets,
            native_times[0],
            native_times[-1],
            temporary,
            shard_index,
        )
    )
    subset_sha256 = file_sha256(path)
    raw_records: list[dict[str, Any]] = []
    import xarray as xr
    with xr.open_dataset(path) as dataset:
        for field, expected in (
            ("product_id", product["productId"]),
            ("dataset_id", product["datasetId"]),
            ("dataset_version", dataset_version),
        ):
            if field in dataset.attrs and dataset.attrs[field] != expected:
                raise RuntimeError("Copernicus subset identity differs from its pinned request")
        model_references = extract_subset_model_references(dataset, subset_sha256)
        # Validate the complete provider structure before an absent requested
        # hour can be interpreted as an honest no-record.  Persist only native
        # times actually observed inside this immutable request envelope.
        observed_native_times = [
            parse_time(value, "observed Copernicus native time")
            for value in validated_native_times(dataset)
        ]
        observed_native_times = [
            value for value in observed_native_times
            if native_times[0] <= value <= native_times[-1]
        ]
        for target in shard_targets:
            raw_records.extend(nearest_shared_uv_times(
                dataset,
                target,
                source=product["source"],
                product_id=product["productId"],
                dataset_id=product["datasetId"],
                dataset_version=dataset_version,
                expected_times=times_by_part[target["partId"]],
            ))
        for row in raw_records:
            if row["validTime"] in model_references:
                row["modelReference"] = model_references[row["validTime"]]
    returned_pairs: set[tuple[str, str]] = set()
    for row in raw_records:
        pair = (str(row.get("partId") or ""), str(row.get("validTime") or ""))
        if pair not in requested_pairs:
            raise RuntimeError("Copernicus shard returned a row outside its exact part/time request")
        if pair in returned_pairs:
            raise RuntimeError("Copernicus shard returned a duplicate part/time row")
        returned_pairs.add(pair)
    return (
        subset_sha256,
        observed_native_times,
        sorted(raw_records, key=lambda row: (row["validTime"], row["partId"])),
    )


def no_credentials_in_report(report: dict[str, Any]) -> None:
    serialized = json.dumps(report, ensure_ascii=False).lower()
    for value in (
        os.getenv("COPERNICUSMARINE_SERVICE_USERNAME", ""),
        os.getenv("COPERNICUSMARINE_SERVICE_PASSWORD", ""),
    ):
        if value and value.lower() in serialized:
            raise RuntimeError("Credential material reached the safe Copernicus report")
    if any(token in serialized for token in ("password", "service_username", "service_password", "samplingpoint", "gridpoint", "umps", "vmps")):
        raise RuntimeError("Private field name reached the safe Copernicus report")


def atomic_write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    try:
        with temporary.open("w", encoding="utf-8", newline="\n") as handle:
            handle.write(text)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temporary, path)
    finally:
        if temporary.exists():
            temporary.unlink()


def require_operational_time_budget(
    *, minimum_remaining_seconds: float = 0.0,
) -> None:
    """Stop only between shards while enough wrapper time remains to save state."""
    raw = os.getenv(SOFT_DEADLINE_EPOCH_ENV)
    if not raw:
        return
    try:
        deadline = float(raw)
    except ValueError as error:
        raise RuntimeError("Copernicus soft deadline is malformed") from error
    if not math.isfinite(deadline) or deadline <= 0:
        raise RuntimeError("Copernicus soft deadline is invalid")
    if minimum_remaining_seconds < 0 or not math.isfinite(minimum_remaining_seconds):
        raise RuntimeError("Copernicus minimum remaining time is invalid")
    if time.time() + minimum_remaining_seconds >= deadline:
        raise CopernicusOperationalBudgetReached(
            "Copernicus bounded work stopped safely at a shard boundary; "
            "validated progress is available for the next run"
        )


def dataset_update_retry_time_available() -> bool:
    """Keep the existing 45-second request headroom before a single short wait."""
    raw = os.getenv(SOFT_DEADLINE_EPOCH_ENV)
    if not raw:
        return True  # Direct invocations still have the fixed two-call bound.
    try:
        deadline = float(raw)
    except ValueError:
        raise RuntimeError("Copernicus soft deadline is malformed") from None
    if not math.isfinite(deadline) or deadline <= 0:
        raise RuntimeError("Copernicus soft deadline is invalid")
    return time.time() + DATASET_UPDATING_BACKOFF_SECONDS + OPERATIONAL_REFRESH_MIN_REMAINING_SECONDS < deadline


def refresh_time_available(*, fixture_directory: Path | None) -> bool:
    """Return whether optional refresh has bounded time after critical work."""
    if fixture_directory is not None:
        return True
    raw = os.getenv(SOFT_DEADLINE_EPOCH_ENV)
    if not raw:
        return False
    try:
        deadline = float(raw)
    except ValueError as error:
        raise RuntimeError("Copernicus soft deadline is malformed") from error
    if not math.isfinite(deadline) or deadline <= 0:
        raise RuntimeError("Copernicus soft deadline is invalid")
    return time.time() + OPERATIONAL_REFRESH_MIN_REMAINING_SECONDS < deadline


def reusable_validated_donor_generation(
    *,
    shadow_path: Path,
    donor_bank_path: Path,
    registry: dict[str, Any],
    target_identities: dict[str, dict[str, Any]],
    donor_state: dict[str, Any] | None,
) -> PreparedJsonSnapshot | None:
    if donor_state is None:
        return None
    donor_identity = donor_bank_path.resolve()
    if donor_identity in RECOVERED_DONOR_BANKS:
        return None
    generation = NORMALIZED_DONOR_GENERATIONS.get(
        (donor_identity, shadow_path.resolve())
    )
    try:
        donor_stat = donor_bank_path.stat()
    except OSError:
        return None
    prepared = generation.get("bankSnapshot") if generation else None
    if (
        generation is None
        or not isinstance(prepared, PreparedJsonSnapshot)
        or prepared.destination.resolve() != donor_identity
        or generation["state"] is not donor_state
        or generation["bankSha256"] != donor_state.get("bankSha256")
        or generation["productionReferenceAt"]
        != registry.get("productionReferenceAt")
        or donor_stat.st_size <= 0
        or donor_stat.st_size != generation["donorFileSize"]
        or donor_stat.st_mtime_ns != generation["donorFileMtimeNs"]
        or file_sha256(donor_bank_path) != prepared.payloadSha256
    ):
        return None
    try:
        validated_document = _verify_prepared_json_document(
            prepared,
            binding=donor_snapshot_binding(
                donor_state["bankSha256"],
                list(target_identities.values()),
            ),
        )
    except (KeyError, RuntimeError, TypeError, ValueError):
        return None
    if validated_document != donor_state:
        return None
    return prepared


def reusable_normalized_donor_projection(
    *,
    shadow_path: Path,
    donor_bank_path: Path,
    registry: dict[str, Any],
    target_identities: dict[str, dict[str, Any]],
    acquisitions: list[dict[str, Any]],
    records: list[dict[str, Any]],
    updated_at: datetime,
    shadow_changed: bool,
    donor_state: dict[str, Any] | None,
    validated_generation: PreparedJsonSnapshot | None = None,
) -> dict[str, Any] | None:
    """Reuse only an unchanged, fully committed in-process generation.

    A new zero-row Baltic attempt can still admit an older AMM15 row.  The
    shortcut is therefore unavailable while any AMM15 row lacks its immutable
    positive certificate.  All other uncertainty falls back to the complete
    donor build/validation/atomic-write path.
    """
    if donor_state is None or shadow_changed:
        return None
    if validated_generation is None:
        validated_generation = reusable_validated_donor_generation(
            shadow_path=shadow_path,
            donor_bank_path=donor_bank_path,
            registry=registry,
            target_identities=target_identities,
            donor_state=donor_state,
        )
    if validated_generation is None:
        return None
    generation = NORMALIZED_DONOR_GENERATIONS[
        (donor_bank_path.resolve(), shadow_path.resolve())
    ]
    if generation.get("bankSnapshot") is not validated_generation:
        return None
    if donor_state.get("shadow", {}).get("updatedAt") != utc_iso(updated_at):
        return None

    bank_shadow = donor_state["shadow"]
    acquisition_by_id = {
        row["acquisitionId"]: row for row in bank_shadow["acquisitions"]
    }
    admitted_record_ids = {
        row["recordId"] for row in donor_state["positiveAdmissions"]
    }
    if any(
        acquisition_by_id[row["acquisitionId"]]["source"]
        == "copernicus-nws-amm15"
        and row["recordId"] not in admitted_record_ids
        for row in bank_shadow["records"]
    ):
        return None
    if not shadow_path.exists() or shadow_path.stat().st_size <= 0:
        return None
    try:
        projection = validate_shadow(
            json.loads(shadow_path.read_text(encoding="utf-8")),
            target_identities,
            require_collection=False,
        )
    except (KeyError, OSError, TypeError, UnicodeError, ValueError, json.JSONDecodeError):
        return None
    bank_acquisitions = {
        row["acquisitionId"]: row for row in bank_shadow["acquisitions"]
    }
    bank_records = {row["recordId"]: row for row in bank_shadow["records"]}
    if file_sha256(shadow_path) != generation["shadowSha256"]:
        return None
    if (
        len({row.get("acquisitionId") for row in acquisitions}) != len(acquisitions)
        or any(bank_acquisitions.get(row.get("acquisitionId")) != row for row in acquisitions)
        or len({row.get("recordId") for row in records}) != len(records)
        or any(bank_records.get(row.get("recordId")) != row for row in records)
    ):
        return None
    return projection


def persist_source_stage_progress(
    *,
    shadow_path: Path,
    source_stage_path: Path,
    registry: dict[str, Any],
    target_identities: dict[str, dict[str, Any]],
    acquisitions: list[dict[str, Any]],
    records: list[dict[str, Any]],
    attempts: list[dict[str, Any]],
    updated_at: datetime,
    shadow_changed: bool,
    donor_bank_path: Path | None = None,
    donor_state: dict[str, Any] | None = None,
    validated_donor_candidate: dict[str, Any] | None = None,
) -> PersistedSourceStageProgress:
    """Commit values plus positive proof before disposable shadow/journal files."""
    projection_time = source_stage_projection_time(
        parse_time(registry["productionReferenceAt"], "Registry reference"), updated_at
    )
    targets = list(target_identities.values())
    positive = stage_positive_evidence(donor_state or {})
    normalized_bank: dict[str, Any] | None = None
    shadow: dict[str, Any] | None = None
    prepared_donor: PreparedJsonSnapshot | None = None
    prepared_shadow: PreparedJsonSnapshot | None = None
    prepared_stage: PreparedJsonSnapshot | None = None
    retained_generation: PreparedJsonSnapshot | None = None
    try:
        if donor_bank_path is not None:
            retained_generation = reusable_validated_donor_generation(
                shadow_path=shadow_path,
                donor_bank_path=donor_bank_path,
                registry=registry,
                target_identities=target_identities,
                donor_state=donor_state,
            )
            if validated_donor_candidate is not None:
                if donor_state is None or not shadow_changed:
                    raise RuntimeError(
                        "Prepared Copernicus donor candidate lacks changed base state"
                    )
                normalized_bank = validate_copernicus_donor_bank(
                    validated_donor_candidate,
                    targets=targets,
                )
                donor_projection = _project_validated_donor_shadow(normalized_bank)
                if (
                    donor_projection["acquisitions"] != acquisitions
                    or donor_projection["records"] != records
                ):
                    raise RuntimeError(
                        "Prepared Copernicus donor candidate differs from its projection"
                    )
            else:
                donor_projection = reusable_normalized_donor_projection(
                    shadow_path=shadow_path,
                    donor_bank_path=donor_bank_path,
                    registry=registry,
                    target_identities=target_identities,
                    acquisitions=acquisitions,
                    records=records,
                    updated_at=updated_at,
                    shadow_changed=shadow_changed,
                    donor_state=donor_state,
                    validated_generation=retained_generation,
                )
                if donor_projection is not None:
                    normalized_bank = donor_state
                    shadow = donor_projection
                else:
                    donor_shadow = empty_shadow(updated_at)
                    donor_shadow["acquisitions"] = acquisitions
                    donor_shadow["records"] = records
                    bank_arguments = {
                        "targets": targets,
                        "attempts": attempts,
                        "production_reference_at": parse_time(
                            registry["productionReferenceAt"], "Bank reference"
                        ),
                        **positive,
                    }
                    if retained_generation is None or donor_state is None:
                        normalized_bank = validate_copernicus_donor_bank(
                            build_copernicus_donor_bank(
                                donor_shadow,
                                previous_bank=donor_state,
                                **bank_arguments,
                            ),
                            targets=targets,
                        )
                    else:
                        normalized_bank = _advance_validated_copernicus_donor_bank(
                            donor_shadow,
                            previous_bank=donor_state,
                            **bank_arguments,
                        )
                    donor_projection = _project_validated_donor_shadow(
                        normalized_bank
                    )
            if shadow is None:
                prepared_donor = _prepare_validated_json_snapshot(
                    donor_bank_path,
                    normalized_bank,
                    binding=donor_snapshot_binding(
                        normalized_bank["bankSha256"], targets
                    ),
                    indent=None,
                    max_bytes=BANK_MAX_BYTES,
                )
                acquisitions = donor_projection["acquisitions"]
                records = donor_projection["records"]
                # Masks/retention can change the projection without a new raw row.
                shadow_changed = True
            positive = stage_positive_evidence(normalized_bank)
            attempts[:] = journal_for_donor_projection(
                attempts,
                bank=normalized_bank,
                shadow=donor_projection,
                required_pairs=registry["operationalRequiredPairs"],
                target_identities=target_identities,
                reference=parse_time(
                    registry["productionReferenceAt"], "Registry reference"
                ),
            )

        if prepared_donor is not None:
            shadow = empty_shadow(updated_at)
            shadow["acquisitions"] = sorted(
                acquisitions, key=lambda row: row["acquisitionId"]
            )
            shadow["records"] = sorted(
                records,
                key=lambda row: (
                    row["validTime"], row["partId"], row["recordId"]
                ),
            )
            shadow = validate_shadow(
                shadow,
                target_identities,
                require_collection=False,
            )
            prepared_shadow = _prepare_validated_json_snapshot(
                shadow_path,
                shadow,
                binding=shadow_snapshot_binding(target_identities),
                indent=2,
            )
            shadow_sha256 = prepared_shadow.payloadSha256
            progress, record_refs, missing_pairs, excluded_refs = (
                _build_source_stage_progress_from_validated_shadow(
                    registry=registry,
                    shadow=shadow,
                    target_identities=target_identities,
                    shadow_sha256=shadow_sha256,
                    attempts=attempts,
                    updated_at=projection_time,
                    **positive,
                )
            )
            prepared_stage = _prepare_validated_json_snapshot(
                source_stage_path,
                progress,
                binding=source_stage_snapshot_binding(
                    bank_sha256=normalized_bank["bankSha256"],
                    shadow_sha256=shadow_sha256,
                    registry=registry,
                    target_identities=target_identities,
                    attempts=attempts,
                ),
                indent=2,
            )

            # Verify every document, exact input binding and spooled payload
            # before the first durable pointer changes. The following replaces
            # are synchronous and preserve bank -> shadow -> stage ordering.
            verified_donor = _verify_prepared_json_snapshot(
                prepared_donor,
                binding=donor_snapshot_binding(
                    normalized_bank["bankSha256"], targets
                ),
            )
            verified_shadow = _verify_prepared_json_snapshot(
                prepared_shadow,
                binding=shadow_snapshot_binding(target_identities),
            )
            verified_stage = _verify_prepared_json_snapshot(
                prepared_stage,
                binding=source_stage_snapshot_binding(
                    bank_sha256=normalized_bank["bankSha256"],
                    shadow_sha256=shadow_sha256,
                    registry=registry,
                    target_identities=target_identities,
                    attempts=attempts,
                ),
            )
            if (
                progress["selectedRecordRefsSha256"]
                != canonical_sha256(record_refs)
                or progress["missingPairsSha256"]
                != required_pairs_sha256(missing_pairs)
                or progress["excludedRecordRefsSha256"]
                != canonical_sha256(excluded_refs)
            ):
                raise RuntimeError(
                    "Prepared Copernicus source-stage selection changed"
                )
            committed_bank = commit_prepared_donor_generation(
                prepared_donor,
                verified=verified_donor,
            )
            if verified_shadow.snapshot is not prepared_shadow:
                raise RuntimeError("Verified Copernicus shadow identity changed")
            _commit_verified_json_snapshot(verified_shadow)
            if verified_stage.snapshot is not prepared_stage:
                raise RuntimeError("Verified Copernicus source-stage identity changed")
            _commit_verified_json_snapshot(verified_stage)
            if donor_state is not None:
                donor_state.clear()
                donor_state.update(committed_bank)
                normalized_bank = donor_state
            retained_generation = prepared_donor
        else:
            if shadow is None and (
                shadow_changed
                or not shadow_path.exists()
                or shadow_path.stat().st_size <= 0
            ):
                shadow = atomic_write_shadow_checkpoint(
                    shadow_path,
                    acquisitions=acquisitions,
                    records=records,
                    updated_at=updated_at,
                    target_identities=target_identities,
                )
            elif shadow is None:
                shadow = validate_shadow(
                    json.loads(shadow_path.read_text(encoding="utf-8")),
                    target_identities,
                    require_collection=False,
                )
            shadow_sha256 = file_sha256(shadow_path)
            (
                progress,
                record_refs,
                missing_pairs,
                excluded_refs,
            ) = build_source_stage_progress_values(
                registry=registry,
                shadow=shadow,
                target_identities=target_identities,
                shadow_sha256=shadow_sha256,
                attempts=attempts,
                updated_at=projection_time,
                **positive,
            )
            atomic_write_source_stage_progress(
                source_stage_path,
                progress,
                registry=registry,
                shadow=shadow,
                target_identities=target_identities,
                shadow_sha256=shadow_sha256,
            )

        if donor_bank_path is not None and normalized_bank is not None:
            donor_stat = donor_bank_path.stat()
            NORMALIZED_DONOR_GENERATIONS[
                (donor_bank_path.resolve(), shadow_path.resolve())
            ] = {
                "state": donor_state,
                "bankSha256": normalized_bank["bankSha256"],
                "donorFileSize": donor_stat.st_size,
                "donorFileMtimeNs": donor_stat.st_mtime_ns,
                "shadowSha256": shadow_sha256,
                "productionReferenceAt": registry["productionReferenceAt"],
                "bankSnapshot": retained_generation,
            }
        return PersistedSourceStageProgress(
            shadow=shadow,
            record_refs=record_refs,
            missing_pairs=missing_pairs,
            excluded_refs=excluded_refs,
        )
    finally:
        _discard_prepared_json_snapshot(prepared_donor)
        _discard_prepared_json_snapshot(prepared_shadow)
        _discard_prepared_json_snapshot(prepared_stage)


def consolidate_durable_segment_progress(
    *,
    shadow_path: Path,
    source_stage_path: Path,
    segment_journal_path: Path,
    registry: dict[str, Any],
    target_identities: dict[str, dict[str, Any]],
    attempts: list[dict[str, Any]],
    updated_at: datetime,
    donor_bank_path: Path,
    donor_state: dict[str, Any],
    validated_donor_candidate: dict[str, Any],
    bank_changed: bool,
) -> PersistedSourceStageProgress:
    """Promote all durable receipts through the unchanged strict transaction."""
    projection = _project_validated_donor_shadow(validated_donor_candidate)
    checkpoint = persist_source_stage_progress(
        shadow_path=shadow_path,
        source_stage_path=source_stage_path,
        registry=registry,
        target_identities=target_identities,
        acquisitions=projection["acquisitions"],
        records=projection["records"],
        attempts=attempts,
        updated_at=updated_at,
        shadow_changed=bank_changed,
        donor_bank_path=donor_bank_path,
        donor_state=donor_state,
        validated_donor_candidate=(
            validated_donor_candidate if bank_changed else None
        ),
    )
    remove_segment_journal(segment_journal_path)
    return checkpoint


def reusable_stage_matches_donor_projection(
    *,
    stage: dict[str, Any],
    donor_state: dict[str, Any],
    registry: dict[str, Any],
    authoritative_targets: list[dict[str, Any]],
    reference: datetime,
) -> bool:
    """Prove that a durable baseline remains exact without replaying receipts."""
    projection = projected_donor_shadow(
        donor_state,
        targets=authoritative_targets,
    )
    record_refs, missing_pairs, _ = select_source_order_admissible_records(
        registry["operationalRequiredPairs"],
        projection["acquisitions"],
        projection["records"],
        reference,
        authoritative_targets,
        stage["attempts"],
        aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
        **stage_positive_evidence(donor_state),
    )
    return (
        stage["selectedRecordRefsSha256"] == canonical_sha256(record_refs)
        and stage["missingPairsSha256"] == required_pairs_sha256(missing_pairs)
    )


def journal_for_donor_projection(
    attempts: list[dict[str, Any]], *, bank: dict[str, Any], shadow: dict[str, Any],
    required_pairs: list[dict[str, Any]], target_identities: dict[str, dict[str, Any]],
    reference: datetime,
) -> list[dict[str, Any]]:
    """Keep immutable attempts only where the selected donor generation permits.

    A damaged positive acquisition cannot suppress reacquisition merely because
    another row from its multi-pair shard still exists. Measurements may survive
    through the donor bank after their original production reference advances,
    but the short-lived attempt/exhaustion journal must obey the same freshness
    window as an ordinarily rebased source stage.
    """
    acquisition_ids = {row["acquisitionId"] for row in shadow["acquisitions"]}
    masks = {(row["partId"], row["validTime"], row["source"]): row for row in bank["sourceMasks"]}
    required = {(row["partId"], row["validTime"]) for row in required_pairs}
    retained = [
        row for row in attempts
        if source_attempt_product(row) is not None
        and any(
            (pair["partId"], pair["validTime"]) in required
            for pair in row["requestedPairs"]
        )
        and 0 <= (
            reference
            - parse_time(row["productionReferenceAt"], "Attempt reference")
        ).total_seconds() <= FUTURE_ACQUISITION_FRESHNESS_HOURS * 3600
        and abs((
            reference
            - parse_time(row["acquisitionAt"], "Attempt acquisition")
        ).total_seconds()) <= FUTURE_ACQUISITION_FRESHNESS_HOURS * 3600
        and (row["parsedRecordCount"] == 0 or row["acquisitionId"] in acquisition_ids)
        and not any(
            (mask := masks.get((pair["partId"], pair["validTime"], row["source"])))
            and parse_time(row["acquisitionAt"], "Attempt time")
                <= parse_time(mask["blockedThroughAcquisitionAt"], "Mask time")
            for pair in row["requestedPairs"]
        )
    ]
    baltic = next(row for row in PRODUCTS if row["source"] == "copernicus-baltic-nemo")
    baltic_pairs = {(pair["partId"], pair["validTime"], row["productionReferenceAt"])
                   for row in retained if row["source"] == "copernicus-baltic-nemo"
                   for pair in row["requestedPairs"]}
    return [row for row in retained if row["source"] != "copernicus-nws-amm15"
            or all((pair["partId"], pair["validTime"]) not in required
                   or not eligible_target(target_identities[pair["partId"]], baltic)
                   or (pair["partId"], pair["validTime"], row["productionReferenceAt"]) in baltic_pairs
                   for pair in row["requestedPairs"])]


def donor_candidate_projection(
    *, acquisitions: list[dict[str, Any]], records: list[dict[str, Any]],
    attempts: list[dict[str, Any]], donor_state: dict[str, Any],
    targets: list[dict[str, Any]], reference: datetime, updated_at: datetime,
) -> tuple[dict[str, Any], dict[str, Any]]:
    shadow = empty_shadow(updated_at)
    shadow.update(acquisitions=acquisitions, records=records)
    bank = build_copernicus_donor_bank(shadow, targets=targets, attempts=attempts,
        previous_bank=donor_state, production_reference_at=reference, **stage_positive_evidence(donor_state))
    return bank, projected_donor_shadow(bank, targets=targets)


def current_reference_attempt_pairs(
    attempts: list[dict[str, Any]],
    *,
    source: str,
    reference: datetime,
) -> set[tuple[str, str]]:
    """Return only pairs completed for this exact production reference.

    Rebased attempts remain immutable audit/source-order evidence, but they must
    not suppress a fresh request after the production reference advances.
    """
    reference_at = utc_iso(reference)
    return {
        (pair["partId"], pair["validTime"])
        for attempt in attempts
        if attempt["source"] == source
        and source_attempt_product(attempt) is not None
        and attempt["productionReferenceAt"] == reference_at
        for pair in attempt["requestedPairs"]
    }


def replace_stale_shard_attempt(
    attempts: list[dict[str, Any]],
    current_attempt: dict[str, Any],
) -> list[dict[str, Any]]:
    """Retire a stale wide request only after current segment union covers it.

    Completed attempts keep their original timestamps and exact pair sets.
    Original positive witnesses remain separately in the atomic donor bank.
    """
    source_rank = {
        product["source"]: index for index, product in enumerate(PRODUCTS)
    }
    candidates = [*attempts, current_attempt]
    current_pairs = {
        (pair["partId"], pair["validTime"])
        for attempt in candidates
        if attempt["source"] == current_attempt["source"]
        and attempt["shardId"] == current_attempt["shardId"]
        and attempt["productionReferenceAt"]
        == current_attempt["productionReferenceAt"]
        for pair in attempt["requestedPairs"]
    }
    retained = [
        attempt
        for attempt in candidates
        if not (
            attempt["source"] == current_attempt["source"]
            and attempt["shardId"] == current_attempt["shardId"]
            and attempt["productionReferenceAt"]
                != current_attempt["productionReferenceAt"]
            and {
                (row["partId"], row["validTime"])
                for row in attempt["requestedPairs"]
            }.issubset(current_pairs)
        )
    ]
    return sorted(
        retained,
        key=lambda row: (source_rank[row["source"]], row["shardId"],
                         row["productionReferenceAt"], row["acquisitionAt"], row["attemptId"]),
    )


def build_honest_residual_stage(
    *, registry: dict[str, Any], shadow: dict[str, Any],
    target_identities: dict[str, dict[str, Any]], shadow_sha256: str,
    attempts: list[dict[str, Any]], sealed_at: datetime,
    positive_admissions: list[dict[str, Any]], admission_attempts: list[dict[str, Any]],
) -> dict[str, Any]:
    """Deferred upgrades/unattempted real holes are IN_PROGRESS, not exhaustion."""
    reference = parse_time(registry["productionReferenceAt"], "Registry reference")
    _, missing, excluded = select_source_order_admissible_records(
        registry["operationalRequiredPairs"], shadow["acquisitions"], shadow["records"],
        reference, list(target_identities.values()), attempts,
        aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
        positive_admissions=positive_admissions, admission_attempts=admission_attempts,
    )
    attempted = {product["source"]: current_reference_attempt_pairs(
        attempts, source=product["source"], reference=reference) for product in PRODUCTS}
    all_exhausted = not excluded and all(
        any(eligible_target(target_identities[pair["partId"]], product) for product in PRODUCTS)
        and all((pair["partId"], pair["validTime"]) in attempted[product["source"]]
                for product in PRODUCTS if eligible_target(target_identities[pair["partId"]], product))
        for pair in missing
    )
    arguments = dict(registry=registry, shadow=shadow, target_identities=target_identities,
                     shadow_sha256=shadow_sha256, attempts=attempts,
                     positive_admissions=positive_admissions, admission_attempts=admission_attempts)
    if all_exhausted and acquisition_witness_reference(reference, sealed_at) == reference:
        return build_source_stage(**arguments, sealed_at=sealed_at)
    return build_source_stage_progress(
        **arguments, updated_at=source_stage_projection_time(reference, sealed_at)
    )


def fill_bounded_advisory_history(
    *,
    required_pairs: list[dict[str, Any]],
    registry_targets: list[dict[str, Any]],
    target_identities: dict[str, dict[str, Any]],
    existing: dict[str, Any],
    acquisitions: list[dict[str, Any]],
    records: list[dict[str, Any]],
    reference: datetime,
    acquisition_at: datetime,
    fixture_directory: Path | None,
    shadow_path: Path,
    continue_work: Callable[[], bool] | None = None,
) -> tuple[
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
    dict[str, Any],
]:
    """Fill past exact DMI gaps without making history a deployment gate.

    Operational target..+117 acquisition has already completed before this
    helper is called. Work is deliberately bounded and checkpointed after each
    successful shard. A failed, timed-out or unstarted shard remains missing;
    this stage never emits exhaustion evidence and never borrows another part,
    hour or regional source.
    """
    selected_refs, missing = select_required_records(
        required_pairs, acquisitions, records, reference,
    )
    initial_available = len(selected_refs)
    remaining = {(row["partId"], row["validTime"]) for row in missing}
    started = time.monotonic()
    attempted_shards = 0
    completed_shards = 0
    failed_shards = 0
    budget_reached = False
    new_acquisition_count = 0
    temporary = Path(tempfile.mkdtemp(prefix="ravradar-copernicus-history-"))
    try:
        for product in PRODUCTS:
            product_shards = 0
            source_targets = [
                row for row in registry_targets if eligible_target(row, product)
            ]
            for shard_index, shard in enumerate(spatial_shards(source_targets, product)):
                times_by_part: dict[str, list[datetime]] = {}
                for target in shard["targets"]:
                    target_times = sorted(
                        parse_time(valid_time, "advisory history pair time")
                        for part_id, valid_time in remaining
                        if part_id == target["partId"]
                    )
                    if target_times:
                        times_by_part[target["partId"]] = target_times
                if not times_by_part:
                    continue
                if (
                    product_shards >= ADVISORY_HISTORY_MAX_SHARDS_PER_PRODUCT
                    or time.monotonic() - started >= ADVISORY_HISTORY_MAX_SECONDS
                    or (continue_work is not None and not continue_work())
                ):
                    budget_reached = True
                    break
                product_shards += 1
                attempted_shards += 1
                shard_targets = [
                    row for row in shard["targets"] if row["partId"] in times_by_part
                ]
                native_times = sorted({
                    value for values in times_by_part.values() for value in values
                })
                try:
                    subset_sha256, observed_native_times, raw_records = acquire_shard_rows(
                        product=product,
                        shard_targets=shard_targets,
                        times_by_part=times_by_part,
                        fixture_directory=fixture_directory,
                        temporary=temporary,
                        shard_index=shard_index,
                    )
                    acquisition = make_acquisition(
                        source=product["source"],
                        dataset_version=product["datasetVersion"],
                        acquisition_at=acquisition_at,
                        request_start_at=native_times[0],
                        request_end_at=native_times[-1],
                        targets=shard_targets,
                        native_valid_times=observed_native_times,
                        subset_sha256=subset_sha256,
                        record_count=len(raw_records),
                        request_contract_id=REQUEST_CONTRACT_ID,
                    )
                    acquired = [
                        make_record(
                            row,
                            acquisition,
                            target_identities[row["partId"]],
                        )
                        for row in raw_records
                    ]
                except COPERNICUS_SHARD_DATA_ERRORS:
                    # Advisory history is never a deploy gate. Incomplete work
                    # remains visibly missing and is eligible for a later run;
                    # it is not converted into an exhaustion attestation.
                    failed_shards += 1
                    continue
                completed_shards += 1
                if acquired:
                    acquisitions, records = merge_cache_evidence(
                        existing,
                        acquisitions + [acquisition],
                        records + acquired,
                        reference,
                        target_identities,
                    )
                    new_acquisition_count += 1
                    selected_refs, missing = select_required_records(
                        required_pairs, acquisitions, records, reference,
                    )
                    remaining = {(row["partId"], row["validTime"]) for row in missing}
                    atomic_write_shadow_checkpoint(
                        shadow_path,
                        acquisitions=acquisitions,
                        records=records,
                        updated_at=acquisition_at,
                        target_identities=target_identities,
                    )
                if not remaining:
                    break
            if not remaining:
                break
    finally:
        shutil.rmtree(temporary, ignore_errors=True)

    selected_refs, missing = select_required_records(
        required_pairs, acquisitions, records, reference,
    )
    summary = {
        "status": "COMPLETE" if not missing else "BOUNDED_INCOMPLETE",
        "requiredPairCount": len(required_pairs),
        "initialAvailablePairCount": initial_available,
        "acquiredPairCount": len(selected_refs) - initial_available,
        "availablePairCount": len(selected_refs),
        "missingPairCount": len(missing),
        "attemptedShardCount": attempted_shards,
        "completedShardCount": completed_shards,
        "failedShardCount": failed_shards,
        "boundedWorkRemaining": bool(missing),
        "budgetReached": budget_reached,
        "exhaustionAttested": False,
        "regionalHistoryUsed": False,
        "interpolationCarryOrLoanUsed": False,
        "newAcquisitionCount": new_acquisition_count,
    }
    return acquisitions, records, selected_refs, missing, summary


def select_primary_advisory_history(
    *,
    required_pairs: list[dict[str, Any]],
    acquisitions: list[dict[str, Any]],
    records: list[dict[str, Any]],
    reference: datetime,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """Reuse advisory history without doing network work in the critical run."""
    selected_refs, missing = select_required_records(
        required_pairs, acquisitions, records, reference,
    )
    summary = {
        "status": "COMPLETE" if not missing else "BOUNDED_INCOMPLETE",
        "requiredPairCount": len(required_pairs),
        "initialAvailablePairCount": len(selected_refs),
        "acquiredPairCount": 0,
        "availablePairCount": len(selected_refs),
        "missingPairCount": len(missing),
        "attemptedShardCount": 0,
        "completedShardCount": 0,
        "failedShardCount": 0,
        "boundedWorkRemaining": bool(missing),
        "budgetReached": False,
        "exhaustionAttested": False,
        "regionalHistoryUsed": False,
        "interpolationCarryOrLoanUsed": False,
        "newAcquisitionCount": 0,
    }
    return selected_refs, missing, summary


def run_bounded_operational_refresh(
    *,
    args: argparse.Namespace,
    registry: dict[str, Any],
    reference: datetime,
    acquisition_at: datetime,
    authoritative_targets: list[dict[str, Any]],
    target_identities: dict[str, dict[str, Any]],
    existing: dict[str, Any],
    source_attempts: list[dict[str, Any]],
    donor_state: dict[str, Any],
) -> int:
    """Best-effort refresh for a separately saved next-run cache package.

    The caller runs this only after the critical DMI/Copernicus/regional/
    Open-Meteo closure has been sealed.  No mutation is persisted until every
    successful refresh shard has been reselected and a replacement reusable
    stage validates. Provider failures therefore leave the original cache
    package byte-for-byte reusable. An IN_PROGRESS post-closure stage first
    retries its exact missing pairs; older selected rows are refreshed second.
    """
    if OPERATIONAL_REFRESH_MAX_SHARDS == 0 or not refresh_time_available(
        fixture_directory=args.fixture_directory,
    ):
        print("Copernicus cache refresh skipped safely: bounded time unavailable.")
        return 0

    required_pairs = list(registry["operationalRequiredPairs"])
    target_by_id = {str(row["partId"]): row for row in authoritative_targets}
    product_by_source = {row["source"]: row for row in PRODUCTS}
    baltic = product_by_source["copernicus-baltic-nemo"]
    shards_by_source = {
        product["source"]: spatial_shards(
            [
                row for row in authoritative_targets
                if eligible_target(row, product)
            ],
            product,
        )
        for product in PRODUCTS
    }
    shard_for_part: dict[tuple[str, str], tuple[int, dict[str, Any]]] = {}
    for source, shards in shards_by_source.items():
        for shard_index, shard in enumerate(shards):
            for target in shard["targets"]:
                shard_for_part[(source, target["partId"])] = (
                    shard_index,
                    shard,
                )

    attempts = list(source_attempts)
    witness_reference = acquisition_witness_reference(reference, acquisition_at)
    original_acquisitions = list(existing.get("acquisitions") or [])
    original_records = list(existing.get("records") or [])
    new_acquisitions: list[dict[str, Any]] = []
    new_records: list[dict[str, Any]] = []
    blocked_shards: set[tuple[str, str]] = set()
    touched_shards: set[tuple[str, str]] = set()
    attempted_shard_count = 0
    completed_shard_count = 0
    failed_shard_count = 0
    temporary = Path(tempfile.mkdtemp(prefix="ravradar-copernicus-refresh-"))
    try:
        while (
            attempted_shard_count < OPERATIONAL_REFRESH_MAX_SHARDS
            and refresh_time_available(fixture_directory=args.fixture_directory)
        ):
            current_acquisitions, current_records = merge_cache_evidence(
                existing,
                new_acquisitions,
                new_records,
                reference,
                target_identities,
            )
            current_bank, current_projection = donor_candidate_projection(
                acquisitions=current_acquisitions, records=current_records, attempts=attempts,
                donor_state=donor_state, targets=authoritative_targets, reference=reference, updated_at=acquisition_at)
            current_acquisitions, current_records = current_projection["acquisitions"], current_projection["records"]
            current_refs, current_missing, _ = select_source_order_admissible_records(
                required_pairs,
                current_acquisitions,
                current_records,
                reference,
                authoritative_targets,
                attempts,
                aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
                **stage_positive_evidence(current_bank),
            )
            acquisition_by_id = {
                row["acquisitionId"]: row for row in current_acquisitions
            }
            current_attempted = {
                product["source"]: current_reference_attempt_pairs(
                    attempts,
                    source=product["source"],
                    reference=witness_reference,
                )
                for product in PRODUCTS
            }

            candidates: list[dict[str, Any]] = []
            challenge_keys = {(row["partId"], row["validTime"]) for row in (registry.get("agedDmiChallengePlan") or {}).get("challengePairs", [])}
            for pair_row in current_missing:
                pair = (pair_row["partId"], pair_row["validTime"])
                if witness_reference != reference and not within_witness_window(pair[1], witness_reference):
                    continue
                target = target_by_id[pair[0]]
                refresh_source = next(
                    (
                        product["source"]
                        for product in PRODUCTS
                        if eligible_target(target, product)
                        and pair not in current_attempted[product["source"]]
                    ),
                    None,
                )
                if refresh_source is None:
                    continue
                shard_entry = shard_for_part.get((refresh_source, pair[0]))
                if shard_entry is None:
                    raise RuntimeError(
                        "Copernicus missing refresh target has no pinned spatial shard"
                    )
                shard_index, shard = shard_entry
                if (refresh_source, shard["shardId"]) in blocked_shards:
                    continue
                candidates.append({
                    "priority": 2 if pair in challenge_keys else 0,
                    "acquisitionAt": reference,
                    "validTime": pair[1],
                    "partId": pair[0],
                    "source": refresh_source,
                    "shardIndex": shard_index,
                    "shard": shard,
                })
            for ref in current_refs:
                acquisition = acquisition_by_id[ref["acquisitionId"]]
                acquired_at = parse_time(
                    acquisition["acquisitionAt"],
                    "refresh candidate acquisition",
                )
                if acquired_at >= acquisition_at:
                    continue
                pair = (ref["partId"], ref["validTime"])
                if witness_reference != reference and not within_witness_window(pair[1], witness_reference):
                    continue
                selected_source = ref["source"]
                refresh_source: str | None = None
                if selected_source == "copernicus-baltic-nemo":
                    if pair not in current_attempted["copernicus-baltic-nemo"]:
                        refresh_source = "copernicus-baltic-nemo"
                elif selected_source == "copernicus-nws-amm15":
                    if (
                        eligible_target(target_by_id[ref["partId"]], baltic)
                        and pair not in current_attempted["copernicus-baltic-nemo"]
                    ):
                        refresh_source = "copernicus-baltic-nemo"
                    elif pair not in current_attempted["copernicus-nws-amm15"]:
                        refresh_source = "copernicus-nws-amm15"
                if refresh_source is None:
                    continue
                shard_entry = shard_for_part.get((refresh_source, ref["partId"]))
                if shard_entry is None:
                    raise RuntimeError("Copernicus refresh target has no pinned spatial shard")
                shard_index, shard = shard_entry
                if (refresh_source, shard["shardId"]) in blocked_shards:
                    continue
                candidates.append({
                    "priority": 1,
                    "acquisitionAt": acquired_at,
                    "validTime": ref["validTime"],
                    "partId": ref["partId"],
                    "source": refresh_source,
                    "shardIndex": shard_index,
                    "shard": shard,
                })
            if not candidates:
                break
            selection = select_bounded_operational_refresh(
                candidates,
                acquisition_at=acquisition_at,
                touched_shards=touched_shards,
            )
            if selection is None:
                break
            group, refresh_pairs = selection
            source = group["source"]
            shard_index = group["shardIndex"]
            shard = group["shard"]
            product = product_by_source[source]
            touched_shards.add((source, shard["shardId"]))
            if source == "copernicus-nws-amm15":
                missing_prerequisite = {
                    pair for pair in refresh_pairs
                    if eligible_target(target_by_id[pair[0]], baltic)
                    and pair not in current_attempted["copernicus-baltic-nemo"]
                }
                if missing_prerequisite:
                    blocked_shards.add((source, shard["shardId"]))
                    failed_shard_count += 1
                    continue
            times_by_part: dict[str, list[datetime]] = {}
            for target in shard["targets"]:
                times = sorted(
                    parse_time(valid_time, "refresh pair time")
                    for part_id, valid_time in refresh_pairs
                    if part_id == target["partId"]
                )
                if times:
                    times_by_part[target["partId"]] = times
            if not times_by_part:
                blocked_shards.add((source, shard["shardId"]))
                continue
            if args.fixture_directory is None and (
                not os.getenv("COPERNICUSMARINE_SERVICE_USERNAME")
                or not os.getenv("COPERNICUSMARINE_SERVICE_PASSWORD")
            ):
                raise RuntimeError(
                    "Copernicus credentials are required through environment secrets"
                )
            attempted_shard_count += 1
            shard_targets = [
                row for row in shard["targets"] if row["partId"] in times_by_part
            ]
            native_times = sorted({
                value for values in times_by_part.values() for value in values
            })
            try:
                subset_sha256, observed_native_times, raw_records = acquire_shard_rows(
                    product=product,
                    shard_targets=shard_targets,
                    times_by_part=times_by_part,
                    fixture_directory=args.fixture_directory,
                    temporary=temporary,
                    shard_index=shard_index,
                )
                request_start = native_times[0]
                request_end = native_times[-1]
                acquisition = make_acquisition(
                    source=source,
                    dataset_version=product["datasetVersion"],
                    acquisition_at=acquisition_at,
                    request_start_at=request_start,
                    request_end_at=request_end,
                    targets=shard_targets,
                    native_valid_times=observed_native_times,
                    subset_sha256=subset_sha256,
                    record_count=len(raw_records),
                    request_contract_id=REQUEST_CONTRACT_ID,
                )
                parsed_records = [
                    make_record(
                        row,
                        acquisition,
                        target_identities[row["partId"]],
                    )
                    for row in raw_records
                ]
                source_attempt = make_source_attempt(
                    production_reference_at=witness_reference,
                    acquisition_at=acquisition_at,
                    product=product,
                    shard_id=shard["shardId"],
                    target_part_ids=[row["partId"] for row in shard_targets],
                    requested_pairs=sorted(
                        [
                            {"partId": part_id, "validTime": utc_iso(valid_time)}
                            for part_id, valid_times in times_by_part.items()
                            for valid_time in valid_times
                        ],
                        key=lambda row: (row["validTime"], row["partId"]),
                    ),
                    subset_sha256=subset_sha256,
                    acquisition_id=acquisition["acquisitionId"],
                    parsed_record_count=len(parsed_records),
                    observed_native_valid_times=observed_native_times,
                )
            except COPERNICUS_SHARD_DATA_ERRORS as error:
                blocked_shards.add((source, shard["shardId"]))
                failed_shard_count += 1
                print(
                    "Copernicus refresh shard failed safely: "
                    f"source={source}, shardIndex={shard_index}, "
                    f"errorType={type(error).__name__}.",
                    file=sys.stderr,
                    flush=True,
                )
                continue
            attempts = replace_stale_shard_attempt(
                attempts,
                source_attempt,
            )
            if parsed_records:
                new_acquisitions.append(acquisition)
                new_records.extend(parsed_records)
            completed_shard_count += 1

        acquisitions, records = merge_cache_evidence(
            existing,
            new_acquisitions,
            new_records,
            reference,
            target_identities,
        )
        (
            acquisitions,
            records,
            advisory_refs,
            advisory_missing,
            advisory_history_fill,
        ) = fill_bounded_advisory_history(
            required_pairs=list(registry["advisoryHistoryRequiredPairs"]),
            registry_targets=list(registry["targets"]),
            target_identities=target_identities,
            existing=existing,
            acquisitions=acquisitions,
            records=records,
            reference=reference,
            acquisition_at=acquisition_at,
            fixture_directory=args.fixture_directory,
            shadow_path=temporary / "advisory-history-checkpoint.json",
            continue_work=lambda: refresh_time_available(
                fixture_directory=args.fixture_directory,
            ),
        )

        if (
            completed_shard_count == 0
            and advisory_history_fill["newAcquisitionCount"] == 0
        ):
            print(
                "Copernicus cache refresh retained the original reusable package: "
                f"attemptedShardCount={attempted_shard_count}, "
                f"failedShardCount={failed_shard_count}, "
                f"advisoryHistoryStatus={advisory_history_fill['status']}, "
                f"advisoryHistoryMissingPairCount={len(advisory_missing)}."
            )
            return 0
        candidate_bank, candidate_projection = donor_candidate_projection(
            acquisitions=acquisitions, records=records, attempts=attempts,
            donor_state=donor_state, targets=authoritative_targets, reference=reference, updated_at=acquisition_at)
        acquisitions, records = candidate_projection["acquisitions"], candidate_projection["records"]
        attempts = journal_for_donor_projection(attempts, bank=candidate_bank, shadow=candidate_projection,
            required_pairs=required_pairs, target_identities=target_identities,
            reference=reference)
        advisory_refs, advisory_missing, _ = select_primary_advisory_history(
            required_pairs=list(registry["advisoryHistoryRequiredPairs"]), acquisitions=acquisitions,
            records=records, reference=reference)
        advisory_history_fill.update(
            availablePairCount=len(advisory_refs), missingPairCount=len(advisory_missing),
            acquiredPairCount=max(0, len(advisory_refs) - advisory_history_fill["initialAvailablePairCount"]),
            status="COMPLETE" if not advisory_missing else "BOUNDED_INCOMPLETE")
        original_refs, original_missing, original_exclusions = (
            select_source_order_admissible_records(
            required_pairs,
            original_acquisitions,
            original_records,
            reference,
            authoritative_targets,
            source_attempts,
            aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
            **stage_positive_evidence(donor_state),
            )
        )
        record_refs, missing, exclusions = select_source_order_admissible_records(
            required_pairs,
            acquisitions,
            records,
            reference,
            authoritative_targets,
            attempts,
            aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
            **stage_positive_evidence(candidate_bank),
        )
        original_missing_keys = {
            (row["partId"], row["validTime"]) for row in original_missing
        }
        missing_keys = {(row["partId"], row["validTime"]) for row in missing}
        original_exclusion_ids = {
            row["recordId"] for row in original_exclusions
        }
        exclusion_ids = {row["recordId"] for row in exclusions}
        if (
            not missing_keys.issubset(original_missing_keys)
            or not exclusion_ids.issubset(original_exclusion_ids)
        ):
            raise RuntimeError("Copernicus refresh would degrade operational availability")
        if len(original_refs) + len(original_missing) != len(required_pairs):
            raise RuntimeError("Original Copernicus refresh partition is incomplete")

        args.shadow.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(
            prefix=".copernicus-refresh-candidate-",
            dir=args.shadow.parent,
        ) as raw_candidate_dir:
            candidate_dir = Path(raw_candidate_dir)
            candidate_shadow_path = candidate_dir / args.shadow.name
            candidate_stage_path = candidate_dir / args.source_stage.name
            if missing or witness_reference != reference:
                candidate_shadow = atomic_write_shadow_checkpoint(
                    candidate_shadow_path,
                    acquisitions=acquisitions,
                    records=records,
                    updated_at=acquisition_at,
                    target_identities=target_identities,
                )
            else:
                collection = make_coverage_collection(
                    production_reference_at=reference,
                    target_registry_sha256=registry["targetRegistrySha256"],
                    dmi_current_input_sha256=registry["dmiCurrentInputSha256"],
                    required_pairs=required_pairs,
                    record_refs=record_refs,
                    sealed_at=acquisition_at,
                    advisory_history_required_pairs=registry[
                        "advisoryHistoryRequiredPairs"
                    ],
                    advisory_history_record_refs=advisory_refs,
                )
                candidate_shadow = atomic_write_shadow(
                    candidate_shadow_path,
                    acquisitions=acquisitions,
                    records=records,
                    collection=collection,
                    updated_at=acquisition_at,
                    target_identities=target_identities,
                )
            candidate_shadow_sha256 = file_sha256(candidate_shadow_path)
            if missing or witness_reference != reference:
                candidate_stage = build_source_stage_progress(
                    registry=registry,
                    shadow=candidate_shadow,
                    target_identities=target_identities,
                    shadow_sha256=candidate_shadow_sha256,
                    attempts=attempts,
                    updated_at=source_stage_projection_time(reference, acquisition_at),
                    **stage_positive_evidence(candidate_bank),
                )
                atomic_write_source_stage_progress(
                    candidate_stage_path,
                    candidate_stage,
                    registry=registry,
                    shadow=candidate_shadow,
                    target_identities=target_identities,
                    shadow_sha256=candidate_shadow_sha256,
                )
            else:
                candidate_stage = build_source_stage(
                    registry=registry,
                    shadow=candidate_shadow,
                    target_identities=target_identities,
                    shadow_sha256=candidate_shadow_sha256,
                    attempts=attempts,
                    sealed_at=acquisition_at,
                    **stage_positive_evidence(candidate_bank),
                )
                atomic_write_source_stage(
                    candidate_stage_path,
                    candidate_stage,
                    registry=registry,
                    shadow=candidate_shadow,
                    target_identities=target_identities,
                    shadow_sha256=candidate_shadow_sha256,
                )
            commit_donor_bank(args.donor_bank, candidate_bank, targets=authoritative_targets)
            backup_shadow = candidate_dir / "original-shadow.json"
            backup_stage = candidate_dir / "original-source-stage.json"
            shutil.copy2(args.shadow, backup_shadow)
            shutil.copy2(args.source_stage, backup_stage)
            try:
                os.replace(candidate_shadow_path, args.shadow)
                os.replace(candidate_stage_path, args.source_stage)
            except Exception:
                os.replace(backup_shadow, args.shadow)
                os.replace(backup_stage, args.source_stage)
                raise
        print(
            "Copernicus cache refresh completed: "
            f"attemptedShardCount={attempted_shard_count}, "
            f"completedShardCount={completed_shard_count}, "
            f"failedShardCount={failed_shard_count}, "
            f"newRecordCount={len(new_records)}, "
            f"advisoryHistoryStatus={advisory_history_fill['status']}, "
            f"advisoryHistoryAcquiredPairCount="
            f"{advisory_history_fill['acquiredPairCount']}, "
            f"advisoryHistoryMissingPairCount={len(advisory_missing)}."
        )
        return 0
    finally:
        shutil.rmtree(temporary, ignore_errors=True)


def main() -> int:
    args = arguments()
    checkpoint_started_at = time.monotonic() if args.checkpoint_only else None
    if checkpoint_started_at is not None:
        print("Copernicus local recovery phase: load; elapsedSeconds=0.", flush=True)
    registry = validate_target_registry(json.loads(args.targets.read_text(encoding="utf-8")))
    reference = selected_reference(args.at, registry)
    acquisition_at = parse_time(args.acquisition_at, "acquisition time") if args.acquisition_at else datetime.now(timezone.utc)

    authoritative_targets = load_targets(args.authoritative_targets)
    authoritative_by_part = {row["partId"]: row for row in authoritative_targets}
    registry_targets = registry["targets"]
    if registry["targetRegistrySha256"] != target_fingerprint(authoritative_targets):
        raise RuntimeError("Copernicus target registry no longer matches the full central target registry")
    for target in registry_targets:
        authoritative = authoritative_by_part.get(target["partId"])
        if authoritative is None or target_fingerprint([target]) != target_fingerprint([authoritative]):
            raise RuntimeError("Copernicus target registry contains a changed central target identity")
    target_identities = {row["partId"]: row for row in authoritative_targets}
    operational_contract = registry["schemaVersion"] == 3
    witness_reference = acquisition_witness_reference(reference, acquisition_at) if operational_contract else reference
    late_acquisition = witness_reference != reference
    invocation_attempts: list[dict[str, Any]] = []
    if args.checkpoint_only and not operational_contract:
        raise RuntimeError("Copernicus checkpoint-only requires the operational registry")
    required_pairs = (
        registry["operationalRequiredPairs"]
        if operational_contract
        else registry["requiredPairs"]
    )
    advisory_history_required_pairs = (
        registry["advisoryHistoryRequiredPairs"] if operational_contract else []
    )

    donor_state = None
    bank_invalid = False
    reusable_baseline_available = False
    if operational_contract:
        try:
            donor_diagnostics: dict[str, Any] = {}
            donor_state = load_copernicus_donor_bank(args.donor_bank, targets=authoritative_targets,
                                                   diagnostics=donor_diagnostics)
            if donor_diagnostics.get("recovered"):
                RECOVERED_DONOR_BANKS[args.donor_bank.resolve()] = donor_diagnostics["originalFileSha256"]
        except (UnicodeError, ValueError, RuntimeError):
            # Do not revive possibly conflicting projections from a rejected
            # generation. Retain the bytes, then allow fresh CP/OM acquisition.
            bank_invalid = True
            quarantine_invalid_private_file(args.donor_bank, "donor bank", preserve_source=True)
            quarantine_invalid_private_file(args.shadow, "untrusted donor projection")
            quarantine_invalid_private_file(args.source_stage, "untrusted donor stage")
    shadow_was_present = args.shadow.exists() and args.shadow.stat().st_size > 0
    try:
        existing, shadow_salvage = load_shadow_with_salvage(args.shadow, reference, target_identities)
    except (UnicodeError, ValueError, RuntimeError):
        if not operational_contract:
            raise
        quarantine_invalid_private_file(args.shadow, "invalid donor projection")
        quarantine_invalid_private_file(args.source_stage, "invalid donor stage")
        shadow_was_present = False
        existing = empty_shadow(reference)
        shadow_salvage = {"salvaged": True}
    source_attempts: list[dict[str, Any]] = []
    reusable_stage: dict[str, Any] | None = None
    original_stage = None
    original_bank = None
    restored_segment_journal: dict[str, Any] | None = None
    if operational_contract and args.source_stage.exists() and args.source_stage.stat().st_size > 0:
        try:
            if shadow_salvage["salvaged"] or not shadow_was_present:
                raise ValueError("Original stage cannot bind a salvaged/missing projection")
            original_stage = json.loads(args.source_stage.read_text(encoding="utf-8"))
            # Migrate exact original positive proof only before the first bank.
            # Once committed, the bank owns donors; an older independently
            # restored projection is only a potential short-lived journal.
            if donor_state is None:
                original_bank = legacy_donor_bank(
                    existing, original_stage, targets=authoritative_targets,
                    shadow_sha256=file_sha256(args.shadow),
                )
            reusable_stage = validate_reusable_source_stage(
                original_stage, registry=registry, shadow=existing,
                target_identities=target_identities, shadow_sha256=file_sha256(args.shadow),
                allow_rebase=not args.refresh_only,
            )
            source_attempts = list(reusable_stage["attempts"])
        except (KeyError, UnicodeError, json.JSONDecodeError, TypeError, ValueError, RuntimeError) as error:
            if args.refresh_only:
                raise RuntimeError("Copernicus refresh-only requires the exact reusable source stage") from error
            quarantine_invalid_private_file(args.source_stage, "source stage")
    if operational_contract:
        if donor_state is None:
            if args.segment_journal.exists():
                quarantine_invalid_private_file(
                    args.segment_journal,
                    "detached segment journal",
                )
            donor_state = original_bank or legacy_donor_bank(
                existing, None, targets=authoritative_targets,
                shadow_sha256=file_sha256(args.shadow) if shadow_was_present else "0" * 64,
            )
        else:
            try:
                restored_segment_journal = load_segment_journal(
                    args.segment_journal,
                    targets=authoritative_targets,
                    expected_base_bank_sha256=donor_state["bankSha256"],
                )
            except (
                KeyError,
                OSError,
                TypeError,
                UnicodeError,
                ValueError,
                json.JSONDecodeError,
            ):
                quarantine_invalid_private_file(
                    args.segment_journal,
                    "segment journal",
                )
                restored_segment_journal = None
        if (
            args.checkpoint_only
            and args.reuse_baseline_on_checkpoint
            and reusable_stage is not None
            and reusable_stage == original_stage
            and reusable_stage_matches_donor_projection(
                stage=reusable_stage,
                donor_state=donor_state,
                registry=registry,
                authoritative_targets=authoritative_targets,
                reference=reference,
            )
        ):
            retained_receipt_count = (
                len(restored_segment_journal["entries"])
                if restored_segment_journal is not None
                else 0
            )
            print(
                "Copernicus timeout recovery retained the exact reusable "
                "baseline; durable segment receipts remain for the next "
                f"ordinary consolidation: entryCount={retained_receipt_count}.",
                flush=True,
            )
            return 0
        journal_acquisitions: list[dict[str, Any]] = []
        journal_records: list[dict[str, Any]] = []
        if restored_segment_journal is not None:
            for entry in restored_segment_journal["entries"]:
                if entry["records"]:
                    journal_acquisitions.append(entry["acquisition"])
                    journal_records.extend(entry["records"])
        # The donor bank is authoritative over an independently restored
        # projection.  Drop attempts whose positive acquisition is absent from
        # that generation before validating/merging its observed native axis.
        # Zero-row attempts remain valid negative evidence only inside the
        # same bounded four-hour rebase window as the ordinary source stage.
        authoritative_projection = projected_donor_shadow(
            donor_state,
            targets=authoritative_targets,
        )
        source_attempts = journal_for_donor_projection(
            source_attempts,
            bank=donor_state,
            shadow=authoritative_projection,
            required_pairs=required_pairs,
            target_identities=target_identities,
            reference=reference,
        )
        merged_acquisitions, merged_records = merge_cache_evidence(
            donor_state["shadow"],
            journal_acquisitions,
            journal_records,
            reference,
            target_identities,
        )
        merged_shadow = {
            **donor_state["shadow"],
            "updatedAt": utc_iso(acquisition_at),
            "acquisitions": merged_acquisitions,
            "records": merged_records,
            "collections": [],
        }
        positive = stage_positive_evidence(donor_state)
        if restored_segment_journal is not None:
            replayed_attempts = [entry["attempt"] for entry in restored_segment_journal["entries"]]
            historical_policy = historical_admission_policy_sha256()
            if donor_state["admissionPolicySha256"] == historical_policy:
                prior_attempts = (
                    original_stage["attempts"]
                    if reusable_stage is not None
                    and original_stage.get("admissionPolicySha256", historical_policy) == historical_policy
                    else []
                )
                retained_ids = {row["acquisitionId"] for row in merged_acquisitions}
                historical_attempts = {
                    row["attemptId"]: row for row in [*prior_attempts, *replayed_attempts]
                    if row["parsedRecordCount"] == 0 or row["acquisitionId"] in retained_ids
                }
                # The verified old journal may still prove an original AMM15
                # pair, but its Baltic requests cannot close a new 202611 need.
                positive = stage_positive_evidence(historical_positive_admissions_from_attempts(
                    records=merged_records, acquisitions=merged_acquisitions, targets=authoritative_targets,
                    attempts=list(historical_attempts.values()), **positive,
                ))
            else:
                # The active bank is sealed before acquisition. Keep its receipts
                # until their positive tuples are certified, even after the H0 window.
                for attempt in replayed_attempts:
                    if source_attempt_product(attempt) is not None:
                        source_attempts = replace_stale_shard_attempt(source_attempts, attempt)
        if late_acquisition:
            invocation_attempts = list(source_attempts)
        # Keep the authenticated base separate from the rebuilt candidate. The
        # strict transaction updates the base object only after all three
        # prepared documents have passed verification and durable commit.
        checkpoint_base_donor = donor_state if args.checkpoint_only else None
        if checkpoint_started_at is not None:
            print(
                "Copernicus local recovery phase: rebuild; "
                f"elapsedSeconds={time.monotonic() - checkpoint_started_at:.3f}.",
                flush=True,
            )
        donor_state = build_copernicus_donor_bank(
            merged_shadow, targets=authoritative_targets, attempts=source_attempts,
            previous_bank=donor_state, production_reference_at=reference, **positive,
        )
        if args.checkpoint_only:
            print(
                "Copernicus local recovery phase: strict-transaction; "
                f"elapsedSeconds={time.monotonic() - checkpoint_started_at:.3f}.",
                flush=True,
            )
            # Recovery needs no acquisition hint or preliminary selection. The
            # existing strict transaction validates this exact rebuilt donor,
            # checks its complete projection, and performs the normal selection
            # before committing bank -> shadow -> stage and removing receipts.
            consolidate_durable_segment_progress(
                shadow_path=args.shadow,
                source_stage_path=args.source_stage,
                segment_journal_path=args.segment_journal,
                registry=registry,
                target_identities=target_identities,
                attempts=source_attempts,
                updated_at=acquisition_at,
                donor_bank_path=args.donor_bank,
                donor_state=checkpoint_base_donor,
                validated_donor_candidate=donor_state,
                bank_changed=True,
            )
            if restored_segment_journal is not None:
                print(
                    "Replayed and consolidated durable Copernicus segment receipts: "
                    f"entryCount={len(restored_segment_journal['entries'])}.",
                    flush=True,
                )
            print(
                "Copernicus local recovery phase: committed; "
                f"elapsedSeconds={time.monotonic() - checkpoint_started_at:.3f}.",
                flush=True,
            )
            print(
                "Copernicus durable timeout recovery completed without provider "
                "or network work.",
                flush=True,
            )
            return 0
        initial_projection = projected_donor_shadow(donor_state, targets=authoritative_targets)
        existing_acquisitions, existing_records = initial_projection["acquisitions"], initial_projection["records"]
        source_attempts = journal_for_donor_projection(source_attempts, bank=donor_state,
            shadow=initial_projection, required_pairs=required_pairs,
            target_identities=target_identities, reference=reference)
    else:
        existing_acquisitions, existing_records = merge_cache_evidence(
            existing, [], [], reference, target_identities,
        )
    downstream_covered: set[tuple[str, str]] = set()
    if operational_contract and not args.refresh_only:
        from lib.weather_acquisition_plan import read_current_acquisition_plan
        try:
            if args.acquisition_plan.exists():
                downstream_covered = read_current_acquisition_plan(
                    args.acquisition_plan, production_reference_at=reference,
                    targets=authoritative_targets,
                )
        except (ValueError, OSError, TypeError, KeyError):
            # A scheduling hint can reduce quality work, never stop collection
            # or authorize a record. Fail conservative without payload logging.
            downstream_covered = set()
            print("Copernicus acquisition plan unavailable or invalid; "
                  "continuing collection with no assumed downstream coverage.", flush=True)
        if bank_invalid:
            # The pre-DMI hint may have referred to the rejected CP generation;
            # never let that scheduling hint conceal real acquisition work.
            downstream_covered = set()
    if operational_contract:
        existing_refs, initial_missing, _ = select_source_order_admissible_records(
            required_pairs,
            existing_acquisitions,
            existing_records,
            reference,
            authoritative_targets,
            source_attempts,
            aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
            **stage_positive_evidence(donor_state),
        )
    else:
        existing_refs, initial_missing = select_required_records(
            required_pairs, existing_acquisitions, existing_records, reference,
        )
    initial_missing_keys = {
        (row["partId"], row["validTime"]) for row in initial_missing
    }
    challenge_keys = {(row["partId"], row["validTime"]) for row in (registry.get("agedDmiChallengePlan") or {}).get("challengePairs", [])}
    # A downstream hole-filler is not proof of a newer model. Challenges are
    # scheduled separately after real holes, not silently suppressed by OM.
    downstream_covered -= challenge_keys
    remaining = set(initial_missing_keys)
    if args.refresh_only:
        if not operational_contract:
            raise RuntimeError("Copernicus refresh-only requires the operational registry")
        if reusable_stage is None:
            raise RuntimeError("Copernicus refresh-only requires a source-stage sidecar")
        return run_bounded_operational_refresh(
            args=args,
            registry=registry,
            reference=reference,
            acquisition_at=acquisition_at,
            authoritative_targets=authoritative_targets,
            target_identities=target_identities,
            existing={**existing, "acquisitions": existing_acquisitions,
                      "records": existing_records, "collections": []},
            source_attempts=source_attempts,
            donor_state=donor_state,
        )
    if operational_contract:
        # Persist a target/DMI/shadow-bound zero-attempt stage before credentials,
        # network or the first shard. A provider outage can therefore hand the
        # complete honest residual to Open-Meteo without claiming exhaustion.
        initial_checkpoint = persist_source_stage_progress(
            shadow_path=args.shadow,
            source_stage_path=args.source_stage,
            registry=registry,
            target_identities=target_identities,
            acquisitions=existing_acquisitions,
            records=existing_records,
            attempts=source_attempts,
            updated_at=acquisition_at,
            shadow_changed=True,
            donor_bank_path=args.donor_bank,
            donor_state=donor_state,
        )
        reusable_baseline_available = True
        if restored_segment_journal is not None:
            remove_segment_journal(args.segment_journal)
            print(
                "Replayed and consolidated durable Copernicus segment receipts: "
                f"entryCount={len(restored_segment_journal['entries'])}.",
                flush=True,
            )
        existing = initial_checkpoint.shadow
    attempted_pairs_by_source = {
        product["source"]: current_reference_attempt_pairs(
            invocation_attempts if late_acquisition else source_attempts,
            source=product["source"],
            reference=witness_reference,
        )
        for product in PRODUCTS
    }

    target_by_id = {str(row["partId"]): row for row in registry_targets}
    baltic_product = next(
        row for row in PRODUCTS if row["source"] == "copernicus-baltic-nemo"
    )
    if remaining - downstream_covered and not args.fixture_directory:
        if not os.getenv("COPERNICUSMARINE_SERVICE_USERNAME") or not os.getenv("COPERNICUSMARINE_SERVICE_PASSWORD"):
            raise RuntimeError("Copernicus credentials are required through environment secrets")

    temporary = Path(tempfile.mkdtemp(prefix="ravradar-copernicus-range-"))
    new_acquisitions: list[dict[str, Any]] = []
    new_records: list[dict[str, Any]] = []
    segment_journal: dict[str, Any] | None = None
    pending_segment_count = 0
    pending_bank_changed = False
    working_bank = donor_state
    product_report_state = {
        product["source"]: {
            "executedShardCount": 0,
            "verifiedPairCount": 0,
            "surfaceOnlyCount": 0,
        }
        for product in PRODUCTS
    }
    failed_operational_shards = 0
    failed_work_items: set[tuple[str, str, str]] = set()
    try:
        # Stable shard membership belongs to the full authoritative register,
        # not to this hour's changing subset of DMI gaps. The invocation-bound
        # order rotates bounded service across both products and all spatial
        # shards. It never changes pair admission or source evidence.
        pending_work = operational_shard_work_order(
            targets=authoritative_targets,
            acquisition_at=acquisition_at,
        )
        challenge_work = [{**work, "agedDmiChallenge": True} for work in pending_work] if challenge_keys else []
        while pending_work:
            deferred_work: list[dict[str, Any]] = []
            serviced_segment_in_pass = False
            for work in pending_work:
                product = work["product"]
                shard_index = work["shardIndex"]
                shard = work["shard"]
                # These are network priorities, NOT source admission.  Only
                # actual holes after the complete reusable provider union are
                # critical.  Historical attempts affect ordering above only.
                source_required_pairs = operational_source_required_pairs(
                    remaining=remaining,
                    downstream_covered=downstream_covered,
                    product=product,
                    attempted_pairs_by_source=attempted_pairs_by_source,
                    target_by_id=target_by_id,
                    baltic_product=baltic_product,
                )
                shard_part_ids = {
                    row["partId"] for row in shard["targets"]
                }
                critical_shard_pairs = {
                    pair for pair in source_required_pairs
                    if pair[0] in shard_part_ids
                    and ((pair in challenge_keys) == bool(work.get("agedDmiChallenge")))
                    and (not late_acquisition or within_witness_window(pair[1], witness_reference))
                }
                if not critical_shard_pairs:
                    if (
                        product["source"] == "copernicus-nws-amm15"
                        and has_deferred_amm15_overlap(
                            shard=shard,
                            remaining=remaining,
                            downstream_covered=downstream_covered,
                            attempted_pairs_by_source=attempted_pairs_by_source,
                            target_by_id=target_by_id,
                            baltic_product=baltic_product,
                        )
                    ):
                        # The matching Baltic shard can be later in the fair
                        # queue. Revisit this AMM15 shard after the pass rather
                        # than reinstating a product-wide Baltic barrier.
                        deferred_work.append(work)
                    continue
                if operational_contract:
                    available_segments = available_operational_request_segments(
                        product=product,
                        shard=shard,
                        pairs=critical_shard_pairs,
                        failed_work_items=failed_work_items,
                    )
                else:
                    # Legacy schema-2/research acquisition keeps its historical
                    # single-envelope behavior; only current schema-3 operation
                    # receives the request-performance segmentation.
                    legacy_segment = sorted(
                        [
                            {"partId": part_id, "validTime": valid_time}
                            for part_id, valid_time in critical_shard_pairs
                        ],
                        key=lambda row: (row["validTime"], row["partId"]),
                    )
                    legacy_key = operational_segment_work_key(
                        product, shard, legacy_segment
                    )
                    available_segments = (
                        [(legacy_segment, legacy_key)]
                        if legacy_key not in failed_work_items
                        else []
                    )
                if not available_segments:
                    if (
                        product["source"] == "copernicus-nws-amm15"
                        and has_deferred_amm15_overlap(
                            shard=shard,
                            remaining=remaining,
                            downstream_covered=downstream_covered,
                            attempted_pairs_by_source=attempted_pairs_by_source,
                            target_by_id=target_by_id,
                            baltic_product=baltic_product,
                        )
                    ):
                        # A failed exact AMM15 segment must not make this shard
                        # disappear before later Baltic work unlocks a distinct
                        # segment. The no-service pass guard still prevents spin.
                        deferred_work.append(work)
                    continue
                requested_pairs, work_key = available_segments[0]
                has_later_segment = len(available_segments) > 1
                times_by_part: dict[str, list[datetime]] = {}
                for pair in requested_pairs:
                    times_by_part.setdefault(pair["partId"], []).append(
                        parse_time(pair["validTime"], "required pair time")
                    )
                require_operational_time_budget(
                    minimum_remaining_seconds=(
                        OPERATIONAL_SHARD_START_MIN_REMAINING_SECONDS
                    )
                )
                serviced_segment_in_pass = True
                product_report_state[product["source"]]["executedShardCount"] += 1
                shard_targets = [row for row in shard["targets"] if row["partId"] in times_by_part]
                native_times = sorted({value for values in times_by_part.values() for value in values})
                start, end = native_times[0], native_times[-1]
                request_envelope_hour_count = int(
                    (end - start).total_seconds() // 3600
                ) + 1
                print(
                    "Copernicus provider segment started: "
                    f"source={product['source']}, shardIndex={shard_index}, "
                    f"requestedPairCount={len(requested_pairs)}, "
                    f"nativeUniqueHourCount={len(native_times)}, "
                    f"requestEnvelopeHourCount={request_envelope_hour_count}.",
                    flush=True,
                )
                acquire_started = time.monotonic()
                acquire_elapsed: float | None = None
                try:
                    subset_sha256, observed_native_times, raw_records = acquire_shard_rows(
                        product=product,
                        shard_targets=shard_targets,
                        times_by_part=times_by_part,
                        fixture_directory=args.fixture_directory,
                        temporary=temporary,
                        shard_index=shard_index,
                    )
                    acquire_elapsed = time.monotonic() - acquire_started
                    postprocess_started = time.monotonic()
                    acquisition = make_acquisition(
                        source=product["source"],
                        dataset_version=product["datasetVersion"],
                        acquisition_at=acquisition_at,
                        request_start_at=start,
                        request_end_at=end,
                        targets=shard_targets,
                        native_valid_times=observed_native_times,
                        subset_sha256=subset_sha256,
                        record_count=len(raw_records),
                        request_contract_id=REQUEST_CONTRACT_ID,
                    )
                    records = [
                        make_record(
                            row,
                            acquisition,
                            target_identities[row["partId"]],
                        )
                        for row in raw_records
                    ]
                    source_attempt = make_source_attempt(
                        production_reference_at=witness_reference,
                        acquisition_at=acquisition_at,
                        product=product,
                        shard_id=shard["shardId"],
                        target_part_ids=[row["partId"] for row in shard_targets],
                        requested_pairs=requested_pairs,
                        subset_sha256=subset_sha256,
                        acquisition_id=acquisition["acquisitionId"],
                        parsed_record_count=len(records),
                        observed_native_valid_times=observed_native_times,
                    )
                except COPERNICUS_SHARD_DATA_ERRORS as error:
                    # A provider/file/parser failure is local to this shard.
                    # Never manufacture a COMPLETE attempt; later shards and
                    # products may still produce independently valid evidence.
                    failed_operational_shards += 1
                    failed_work_items.add(work_key)
                    if has_later_segment:
                        deferred_work.append(work)
                    elif (
                        product["source"] == "copernicus-nws-amm15"
                        and has_deferred_amm15_overlap(
                            shard=shard,
                            remaining=remaining,
                            downstream_covered=downstream_covered,
                            attempted_pairs_by_source=attempted_pairs_by_source,
                            target_by_id=target_by_id,
                            baltic_product=baltic_product,
                        )
                    ):
                        deferred_work.append(work)
                    print(
                        "Copernicus shard failed safely: segment=true, "
                        f"source={product['source']}, shardIndex={shard_index}, "
                        f"requestedPairCount={len(requested_pairs)}, "
                        f"nativeUniqueHourCount={len(native_times)}, "
                        f"requestEnvelopeHourCount={request_envelope_hour_count}, "
                        "acquireHashParseSeconds="
                        f"{(acquire_elapsed if acquire_elapsed is not None else time.monotonic() - acquire_started):.3f}, "
                        f"errorType={type(error).__name__}.",
                        file=sys.stderr,
                        flush=True,
                    )
                    continue
                journal_elapsed = 0.0
                candidate_elapsed = 0.0
                full_checkpoint_elapsed = 0.0
                full_checkpoint = False
                if operational_contract:
                    journal_started = time.monotonic()
                    segment_journal = append_segment_journal(
                        args.segment_journal,
                        segment_journal,
                        base_bank_sha256=donor_state["bankSha256"],
                        production_reference_at=reference,
                        targets=authoritative_targets,
                        acquisition=acquisition,
                        records=records,
                        attempt=source_attempt,
                    )
                    journal_elapsed = time.monotonic() - journal_started
                    pending_segment_count += 1
                    pending_bank_changed = pending_bank_changed or bool(records)

                source_attempts = replace_stale_shard_attempt(
                    source_attempts,
                    source_attempt,
                )
                if late_acquisition:
                    invocation_attempts = replace_stale_shard_attempt(invocation_attempts, source_attempt)
                attempted_pairs_by_source[product["source"]].update({
                    (pair["partId"], pair["validTime"])
                    for pair in source_attempt["requestedPairs"]
                })
                if records:
                    new_acquisitions.append(acquisition)
                    new_records.extend(records)
                if operational_contract:
                    candidate_started = time.monotonic()
                    donor_delta = empty_shadow(acquisition_at)
                    if records:
                        donor_delta["acquisitions"] = [acquisition]
                        donor_delta["records"] = records
                    working_bank = _advance_validated_copernicus_donor_bank(
                        donor_delta,
                        targets=authoritative_targets,
                        attempts=invocation_attempts if late_acquisition else source_attempts,
                        previous_bank=working_bank,
                        production_reference_at=reference,
                        **stage_positive_evidence(working_bank),
                    )
                    working_projection = _project_validated_donor_shadow(
                        working_bank
                    )
                    source_attempts = journal_for_donor_projection(
                        source_attempts,
                        bank=working_bank,
                        shadow=working_projection,
                        required_pairs=required_pairs,
                        target_identities=target_identities,
                        reference=reference,
                    )
                    _, checkpoint_missing, _ = select_source_order_admissible_records(
                        required_pairs,
                        working_projection["acquisitions"],
                        working_projection["records"],
                        reference,
                        authoritative_targets,
                        source_attempts,
                        aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
                        **stage_positive_evidence(working_bank),
                    )
                    candidate_elapsed = time.monotonic() - candidate_started
                    if (
                        pending_segment_count >= SEGMENTS_PER_DONOR_CONSOLIDATION
                        or not checkpoint_missing
                    ):
                        full_checkpoint_started = time.monotonic()
                        checkpoint = consolidate_durable_segment_progress(
                            shadow_path=args.shadow,
                            source_stage_path=args.source_stage,
                            segment_journal_path=args.segment_journal,
                            registry=registry,
                            target_identities=target_identities,
                            attempts=source_attempts,
                            updated_at=acquisition_at,
                            donor_bank_path=args.donor_bank,
                            donor_state=donor_state,
                            validated_donor_candidate=working_bank,
                            bank_changed=pending_bank_changed,
                        )
                        checkpoint_missing = checkpoint.missing_pairs
                        working_bank = donor_state
                        segment_journal = None
                        pending_segment_count = 0
                        pending_bank_changed = False
                        full_checkpoint = True
                        full_checkpoint_elapsed = (
                            time.monotonic() - full_checkpoint_started
                        )
                else:
                    checkpoint_acquisitions, checkpoint_records = merge_cache_evidence(
                        existing,
                        new_acquisitions,
                        new_records,
                        reference,
                        target_identities,
                    )
                    _, checkpoint_missing = select_required_records(
                        required_pairs, checkpoint_acquisitions, checkpoint_records, reference)
                    if records:
                        atomic_write_shadow_checkpoint(args.shadow, acquisitions=checkpoint_acquisitions,
                            records=checkpoint_records, updated_at=acquisition_at, target_identities=target_identities)
                remaining = {
                    (row["partId"], row["validTime"])
                    for row in checkpoint_missing
                }
                postprocess_elapsed = time.monotonic() - postprocess_started
                print(
                    "Copernicus shard checkpoint: "
                    f"verifiedOperationalPairs={len(required_pairs) - len(remaining)}, "
                    f"remainingOperationalPairs={len(remaining)}, "
                    f"completedSourceAttempts={len(source_attempts)}, "
                    f"requestedPairCount={len(requested_pairs)}, "
                    f"nativeUniqueHourCount={len(native_times)}, "
                    f"requestEnvelopeHourCount={request_envelope_hour_count}, "
                    f"acquireHashParseSeconds={acquire_elapsed:.3f}, "
                    f"durableJournalSeconds={journal_elapsed:.3f}, "
                    f"candidateAdmissionSeconds={candidate_elapsed:.3f}, "
                    f"fullCheckpointSeconds={full_checkpoint_elapsed:.3f}, "
                    f"fullCheckpoint={'true' if full_checkpoint else 'false'}, "
                    f"pendingDurableSegmentCount={pending_segment_count}, "
                    f"admissionMergeCheckpointSeconds={postprocess_elapsed:.3f}."
                )
                require_operational_time_budget()
                product_report_state[product["source"]]["verifiedPairCount"] += len(records)
                product_report_state[product["source"]]["surfaceOnlyCount"] += sum(
                    row["layerQuality"] == "surface-only" for row in records
                )
                if has_later_segment or (
                    product["source"] == "copernicus-nws-amm15"
                    and has_deferred_amm15_overlap(
                        shard=shard,
                        remaining=remaining,
                        downstream_covered=downstream_covered,
                        attempted_pairs_by_source=attempted_pairs_by_source,
                        target_by_id=target_by_id,
                        baltic_product=baltic_product,
                    )
                ):
                    deferred_work.append(work)
            if not deferred_work or not serviced_segment_in_pass:
                if challenge_work:
                    pending_work, challenge_work = challenge_work, []
                    continue
                break
            pending_work = deferred_work
        if operational_contract and pending_segment_count:
            final_consolidation_started = time.monotonic()
            checkpoint = consolidate_durable_segment_progress(
                shadow_path=args.shadow,
                source_stage_path=args.source_stage,
                segment_journal_path=args.segment_journal,
                registry=registry,
                target_identities=target_identities,
                attempts=source_attempts,
                updated_at=acquisition_at,
                donor_bank_path=args.donor_bank,
                donor_state=donor_state,
                validated_donor_candidate=working_bank,
                bank_changed=pending_bank_changed,
            )
            remaining = {
                (row["partId"], row["validTime"])
                for row in checkpoint.missing_pairs
            }
            print(
                "Copernicus final durable segment consolidation: "
                f"segmentCount={pending_segment_count}, "
                "remainingOperationalPairs="
                f"{len(remaining)}, fullCheckpointSeconds="
                f"{time.monotonic() - final_consolidation_started:.3f}.",
                flush=True,
            )
            working_bank = donor_state
            segment_journal = None
            pending_segment_count = 0
            pending_bank_changed = False
        product_reports = [{
                "source": product["source"],
                "productId": product["productId"],
                "datasetId": product["datasetId"],
                "datasetVersion": product["datasetVersion"],
                "spatialShardPolicyId": SPATIAL_SHARD_POLICY_ID,
                **product_report_state[product["source"]],
            } for product in PRODUCTS]
    except CopernicusOperationalBudgetReached:
        if operational_contract and pending_segment_count:
            if reusable_baseline_available:
                print(
                    "Copernicus soft boundary retained the exact reusable "
                    "baseline; durable segment receipts remain for the next "
                    f"ordinary consolidation: entryCount={pending_segment_count}.",
                    flush=True,
                )
            else:
                checkpoint = consolidate_durable_segment_progress(
                    shadow_path=args.shadow,
                    source_stage_path=args.source_stage,
                    segment_journal_path=args.segment_journal,
                    registry=registry,
                    target_identities=target_identities,
                    attempts=source_attempts,
                    updated_at=acquisition_at,
                    donor_bank_path=args.donor_bank,
                    donor_state=donor_state,
                    validated_donor_candidate=working_bank,
                    bank_changed=pending_bank_changed,
                )
                remaining = {
                    (row["partId"], row["validTime"])
                    for row in checkpoint.missing_pairs
                }
                print(
                    "Copernicus soft-boundary durable segment consolidation: "
                    f"segmentCount={pending_segment_count}, "
                    f"remainingOperationalPairs={len(remaining)}.",
                    flush=True,
                )
        raise
    finally:
        shutil.rmtree(temporary, ignore_errors=True)

    if operational_contract:
        completed_projection = projected_donor_shadow(donor_state, targets=authoritative_targets)
        acquisitions, records = completed_projection["acquisitions"], completed_projection["records"]
        record_refs, missing, _ = select_source_order_admissible_records(
            required_pairs,
            acquisitions,
            records,
            reference,
            authoritative_targets,
            source_attempts,
            aged_dmi_challenge_plan=registry.get("agedDmiChallengePlan"),
            **stage_positive_evidence(donor_state),
        )
    else:
        acquisitions, records = merge_cache_evidence(
            existing, new_acquisitions, new_records, reference, target_identities)
        record_refs, missing = select_required_records(
            required_pairs, acquisitions, records, reference,
        )
    if failed_operational_shards:
        if operational_contract:
            persist_source_stage_progress(
                shadow_path=args.shadow,
                source_stage_path=args.source_stage,
                registry=registry,
                target_identities=target_identities,
                acquisitions=acquisitions,
                records=records,
                attempts=source_attempts,
                updated_at=acquisition_at,
                shadow_changed=bool(new_records),
                donor_bank_path=args.donor_bank,
                donor_state=donor_state,
            )
            print(
                "Copernicus operational shards remain retryable: "
                f"failedShardCount={failed_operational_shards}.",
                file=sys.stderr,
                flush=True,
            )
            raise CopernicusOperationalBudgetReached(
                "One or more Copernicus shards failed after valid progress was saved"
            )
        raise RuntimeError(
            "One or more Copernicus shards failed; validated shard checkpoints were preserved"
        )
    if missing or late_acquisition:
        if operational_contract:
            # Operational residual is handed to the next provider immediately.
            # Advisory -48h history is never allowed to delay regional/OM
            # closure and may be maintained only after that critical chain.
            (
                advisory_history_record_refs,
                advisory_history_missing,
                advisory_history_fill,
            ) = select_primary_advisory_history(
                required_pairs=advisory_history_required_pairs,
                acquisitions=acquisitions,
                records=records,
                reference=reference,
            )
            checkpoint = atomic_write_shadow_checkpoint(
                args.shadow,
                acquisitions=acquisitions,
                records=records,
                updated_at=acquisition_at,
                target_identities=target_identities,
            )
            checkpoint_sha256 = file_sha256(args.shadow)
            source_stage = build_honest_residual_stage(
                registry=registry,
                shadow=checkpoint,
                target_identities=target_identities,
                shadow_sha256=checkpoint_sha256,
                attempts=source_attempts,
                sealed_at=acquisition_at,
                **stage_positive_evidence(donor_state),
            )
            write_stage = (atomic_write_source_stage if source_stage["status"] == SOURCE_STAGE_STATUS
                           else atomic_write_source_stage_progress)
            write_stage(
                args.source_stage,
                source_stage,
                registry=registry,
                shadow=checkpoint,
                target_identities=target_identities,
                shadow_sha256=checkpoint_sha256,
            )
            safe_stage = safe_source_stage_summary(source_stage)
            report = {
                "schemaVersion": 1,
                **safe_stage,
                "advisoryHistoryFill": advisory_history_fill,
            }
            no_credentials_in_report(report)
            atomic_write_text(
                args.report,
                json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
            )
            lines = [
                "RavRadar privat Copernicus-kildeled",
                f"Produktionsreference: {registry['productionReferenceAt']}",
                f"Valgte Copernicus-par: {safe_stage['selectedRecordRefCount']}/{safe_stage['requiredPairCount']}",
                f"Rester efter Copernicus: {safe_stage['missingPairCount']}",
                "Afgrænset historikopfyldning: "
                f"{advisory_history_fill['status']} · "
                f"nye par {advisory_history_fill['acquiredPairCount']} · "
                f"rester {advisory_history_fill['missingPairCount']}",
                f"Kildeled: {source_stage['status']}",
                "Historiksyntese/interpolation/hold: nej",
            ]
            atomic_write_text(args.summary, "\n".join(lines) + "\n")
            print("\n".join(lines))
            return 0
        raise RuntimeError(
            "Copernicus operational acquisition is incomplete for "
            f"{len(missing)}/{len(required_pairs)} exact DMI-gap pairs in target..+117"
        )
    if operational_contract:
        (
            advisory_history_record_refs,
            advisory_history_missing,
            advisory_history_fill,
        ) = select_primary_advisory_history(
            required_pairs=advisory_history_required_pairs,
            acquisitions=acquisitions,
            records=records,
            reference=reference,
        )
    else:
        advisory_history_record_refs, advisory_history_missing = select_required_records(
            advisory_history_required_pairs, acquisitions, records, reference,
        )
        advisory_history_fill = {
            "status": "NOT_APPLICABLE",
            "requiredPairCount": 0,
            "initialAvailablePairCount": 0,
            "acquiredPairCount": 0,
            "availablePairCount": 0,
            "missingPairCount": 0,
            "attemptedShardCount": 0,
            "completedShardCount": 0,
            "failedShardCount": 0,
            "boundedWorkRemaining": False,
            "budgetReached": False,
            "exhaustionAttested": False,
            "regionalHistoryUsed": False,
            "interpolationCarryOrLoanUsed": False,
            "newAcquisitionCount": 0,
        }
    collection = make_coverage_collection(
        production_reference_at=reference,
        target_registry_sha256=registry["targetRegistrySha256"],
        dmi_current_input_sha256=registry["dmiCurrentInputSha256"],
        required_pairs=required_pairs,
        record_refs=record_refs,
        sealed_at=acquisition_at,
        advisory_history_required_pairs=(
            advisory_history_required_pairs if operational_contract else None
        ),
        advisory_history_record_refs=(
            advisory_history_record_refs if operational_contract else None
        ),
    )
    shadow = atomic_write_shadow(
        args.shadow,
        acquisitions=acquisitions,
        records=records,
        collection=collection,
        updated_at=acquisition_at,
        target_identities=target_identities,
    )
    if operational_contract:
        source_stage = build_source_stage(
            registry=registry,
            shadow=shadow,
            target_identities=target_identities,
            shadow_sha256=file_sha256(args.shadow),
            attempts=source_attempts,
            sealed_at=acquisition_at,
            **stage_positive_evidence(donor_state),
        )
        atomic_write_source_stage(
            args.source_stage,
            source_stage,
            registry=registry,
            shadow=shadow,
            target_identities=target_identities,
            shadow_sha256=file_sha256(args.shadow),
        )

    source_by_acquisition = {row["acquisitionId"]: row["source"] for row in acquisitions}
    selected_by_source = {source: 0 for source in source_by_acquisition.values()}
    selected_refs = [*record_refs, *advisory_history_record_refs]
    for ref in selected_refs:
        source = source_by_acquisition[ref["acquisitionId"]]
        selected_by_source[source] = selected_by_source.get(source, 0) + 1
    existing_ids = {row["recordId"] for row in existing_records}
    reused_history_count = sum(ref["recordId"] in existing_ids for ref in advisory_history_record_refs)
    if not operational_contract:
        reused_history_count = sum(
            ref["recordId"] in existing_ids and parse_time(ref["validTime"], "ref time") < reference
            for ref in record_refs
        )
    report = {
        "schemaVersion": 2,
        "generatedAt": utc_iso(acquisition_at),
        "productionReferenceAt": utc_iso(reference),
        "rangeStartAt": registry["rangeStartAt"],
        "rangeEndAt": registry["rangeEndAt"],
        "source": "authenticated-copernicus-marine-toolbox" if not args.fixture_directory else "local-fixture",
        "toolboxVersion": importlib.metadata.version("copernicusmarine"),
        "requestContractId": REQUEST_CONTRACT_ID,
        "selectionPolicyId": SELECTION_POLICY_ID,
        "spatialShardPolicyId": SPATIAL_SHARD_POLICY_ID,
        "componentPair": COMPONENT_PAIR,
        "interpolation": False,
        "scoreImpact": False,
        "publicRuntime": False,
        "credentialsIncluded": False,
        "rawVectorsIncluded": False,
        "targetCount": registry["targetCount"],
        "requiredPairCount": len(required_pairs),
        "verifiedPairCount": len(record_refs),
        "missingPairCount": 0,
        "operationalSealComplete": True,
        "advisoryHistoryRequiredPairCount": len(advisory_history_required_pairs),
        "advisoryHistoryAvailablePairCount": len(advisory_history_record_refs),
        "advisoryHistoryMissingPairCount": len(advisory_history_missing),
        "advisoryHistoryComplete": len(advisory_history_missing) == 0,
        "historySyntheticPairCount": 0,
        "reusedHistoricalPairCount": reused_history_count,
        "newAcquisitionCount": (
            len(new_acquisitions) + advisory_history_fill["newAcquisitionCount"]
        ),
        "advisoryHistoryFill": advisory_history_fill,
        "selectedPairsBySource": dict(sorted(selected_by_source.items())),
        "cacheRecordCount": len(records),
        "cacheAcquisitionCount": len(acquisitions),
        "completeCoverageCollectionCount": len(shadow["collections"]),
        "shadowEvidence": safe_shadow_summary(shadow),
        "products": product_reports,
    }
    no_credentials_in_report(report)
    atomic_write_text(args.report, json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False) + "\n")
    lines = [
        "RavRadar privat Copernicus-strømrange",
        f"Produktionsreference: {report['productionReferenceAt']}",
        f"Eksakte operationelle DMI-gappar: {report['verifiedPairCount']}/{report['requiredPairCount']}",
        "Målt rådgivende historik: "
        f"{report['advisoryHistoryAvailablePairCount']}/"
        f"{report['advisoryHistoryRequiredPairCount']}",
        f"Genbrugte målte historiske par: {report['reusedHistoricalPairCount']}",
        "Afgrænset historikopfyldning: "
        f"{report['advisoryHistoryFill']['status']} · "
        f"nye par {report['advisoryHistoryFill']['acquiredPairCount']} · "
        f"rester {report['advisoryHistoryFill']['missingPairCount']}",
        f"Nye komplette acquisitions: {report['newAcquisitionCount']}",
        "Coverage-seal: OPERATIONAL_COMPLETE" if operational_contract else "Coverage-seal: COMPLETE",
        "Historiksyntese/interpolation/hold: nej",
    ]
    atomic_write_text(args.summary, "\n".join(lines) + "\n")
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except CopernicusOperationalBudgetReached:
        print(
            "Copernicus bounded progress was saved at a shard boundary.",
            file=sys.stderr,
        )
        raise SystemExit(BOUNDED_PROGRESS_EXIT_CODE)
    except Exception as error:
        print(f"Copernicus pilot failed: {error}", file=sys.stderr)
        raise SystemExit(1)
