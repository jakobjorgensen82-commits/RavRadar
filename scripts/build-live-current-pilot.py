#!/usr/bin/env python3
"""Build the fail-closed online current history for the controlled live pilot.

Credentials never enter the document.  Geometry-bound Copernicus and approved
regional-proxy U/V records may be published below ``data/live`` and are consumed
by the weather build only when the versioned control is in ``controlled-live``
mode.  The script never changes the source caches and never prints vector values.
"""
from __future__ import annotations

import sys
import argparse
import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from lib.copernicus_current import (
    DMI_VERIFIER_CONTRACT_ID,
    OPERATIONAL_SEAL_CONTRACT_ID,
    RECORD_PROJECTION_CONTRACT_ID,
    MODEL_REFERENCE_PROJECTION_CONTRACT_ID,
    SELECTION_POLICY_ID,
    canonical_sha256,
    copernicus_source_contract,
    file_sha256,
    live_record_projection_sha256,
    validate_shadow,
)
from lib.copernicus_target_identity import target_fingerprint, targets_from_registry
from lib.current_operational_closure import (
    CONTRACT_ID as CLOSURE_CONTRACT_ID,
    COPERNICUS_AMM15,
    COPERNICUS_ADVISORY_PAST_MODEL_FIELD,
    COPERNICUS_BALTIC,
    MISSING,
    OPEN_METEO_COMBINED_CURRENT,
    REGIONAL_DMI_DERIVED_HOLD,
    REGIONAL_DMI_NATIVE,
    safe_current_operational_closure,
    validate_current_operational_closure,
)
from lib.dmi_native_provenance import (
    canonical_verified_part_current_attestation,
    complete_native_source_for_hour,
    current_attestation_authorization_from_operational_ledger,
)
from lib.dmi_bulk_storage import read_dmi_bulk_document
from lib.regional_current_operational import (
    VECTOR_COMMITMENT_CONTRACT_ID, regional_vector_commitment_decimal,
)
from lib.open_meteo_current_fallback import (
    LIVE_RECORD_PROJECTION_CONTRACT_ID as OPEN_METEO_RECORD_PROJECTION_CONTRACT_ID,
    REQUEST_CONTRACT_ID as OPEN_METEO_REQUEST_CONTRACT_ID,
    SELECTION_POLICY_ID as OPEN_METEO_SELECTION_POLICY_ID,
    SOURCE as OPEN_METEO_SOURCE,
    MODEL as OPEN_METEO_MODEL,
    PHYSICAL_SCOPE as OPEN_METEO_PHYSICAL_SCOPE,
    SCORE_INPUT_POLICY_ID as OPEN_METEO_SCORE_INPUT_POLICY_ID,
    live_record_projection_sha256 as open_meteo_live_record_projection_sha256,
    record_ref_sha256 as open_meteo_record_ref_sha256,
    validate_document as validate_open_meteo_document,
)


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TARGETS = ROOT / "data/live/coastal-parts-v2.json"
DEFAULT_DMI = ROOT / "data/live/dmi-bulk-cache.json"
DEFAULT_REGISTRY = ROOT / ".cache/copernicus-current-targets.json"
DEFAULT_COPERNICUS = ROOT / ".cache/copernicus-current-shadow.json"
DEFAULT_SOURCE_STAGE = ROOT / ".cache/copernicus-current-source-stage.json"
DEFAULT_CLOSURE = ROOT / ".cache/current-operational-closure.json"
DEFAULT_REGIONAL = ROOT / ".cache/current-field-shadow.json"
DEFAULT_OPEN_METEO = ROOT / ".cache/open-meteo-current-fallback.json"
DEFAULT_POLICY = ROOT / "data/current-regional-proxy-policy.json"
DEFAULT_CONTROL = ROOT / "data/current-live-pilot-control.json"
DEFAULT_OUTPUT = ROOT / "data/live/current-pilot-history.json"
DEFAULT_REPORT = ROOT / "data/diagnostics/live-current-pilot.json"
RETENTION_HOURS = 168
COPERNICUS_MAX_KM = 5.0
REGIONAL_MAX_KM = 15.0
COPERNICUS_SOURCES = ("copernicus-baltic-nemo", "copernicus-nws-amm15")
REGIONAL_PREFIX = "REGIONAL_PROXY::"
REGIONAL_REFERENCE_CONTRACT_ID = "regional-dmi-private-native-cadence-reference-v1"


def arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--targets", type=Path, default=DEFAULT_TARGETS)
    parser.add_argument("--dmi", type=Path, default=DEFAULT_DMI)
    parser.add_argument("--registry", type=Path, default=DEFAULT_REGISTRY)
    parser.add_argument("--copernicus", type=Path, default=DEFAULT_COPERNICUS)
    parser.add_argument("--source-stage", type=Path, default=DEFAULT_SOURCE_STAGE)
    parser.add_argument("--closure", type=Path, default=DEFAULT_CLOSURE)
    parser.add_argument("--regional", type=Path, default=DEFAULT_REGIONAL)
    parser.add_argument("--open-meteo", type=Path, default=DEFAULT_OPEN_METEO)
    parser.add_argument("--policy", type=Path, default=DEFAULT_POLICY)
    parser.add_argument("--control", type=Path, default=DEFAULT_CONTROL)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    parser.add_argument(
        "--at",
        default=os.getenv("RAVRADAR_PRODUCTION_TARGET_HOUR"),
        help="UTC build time; defaults to the workflow-approved production hour or now",
    )
    return parser.parse_args()


def read_json(path: Path, *, optional: bool = False) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text("utf-8"))
    except FileNotFoundError:
        if optional:
            return {}
        raise RuntimeError(f"Required live-pilot input is missing: {path.name}") from None
    except Exception as error:
        raise RuntimeError(f"Invalid live-pilot JSON in {path.name}: {error}") from None
    if not isinstance(value, dict):
        raise RuntimeError(f"Live-pilot input must be an object: {path.name}")
    return value


def parse_time(value: Any) -> datetime:
    parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("timestamp has no timezone")
    return parsed.astimezone(timezone.utc)


def utc_iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def finite(value: Any) -> float | None:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    number = float(value)
    return number if math.isfinite(number) else None


def valid_point(value: Any) -> list[float] | None:
    if not isinstance(value, (list, tuple)) or len(value) != 2:
        return None
    first, second = finite(value[0]), finite(value[1])
    return [first, second] if first is not None and second is not None else None


def canonical_point(value: Any) -> list[float] | None:
    point = valid_point(value)
    return [round(point[0], 7), round(point[1], 7)] if point else None


def same_point(first: Any, second: Any) -> bool:
    return canonical_point(first) == canonical_point(second) and canonical_point(first) is not None


def haversine_km(first: list[float], second: list[float]) -> float:
    lon1, lat1 = map(math.radians, first)
    lon2, lat2 = map(math.radians, second)
    dlon, dlat = lon2 - lon1, lat2 - lat1
    value = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 6371.0088 * 2 * math.atan2(math.sqrt(value), math.sqrt(max(0.0, 1 - value)))


def regional_closure_sample(
    anchor: dict[str, Any],
    *,
    source_valid_time: Any,
    source_model_run: Any,
    source_asset_sha256: Any,
) -> dict[str, Any]:
    """Resolve the exact sample already admitted by the validated closure.

    The closure validator immediately before this adapter has already checked
    native cadence, forecast horizon, retained/durable source authorization,
    target binding and the vector commitment.  Reapplying the old 12-hour
    capture-time heuristic here made a valid retained regional value pass the
    closure and then fail the public-history adapter.  Match the immutable
    closure identity instead, while retaining the independent vector check
    below.
    """
    try:
        expected_valid_time = utc_iso(parse_time(source_valid_time))
        expected_model_run = utc_iso(parse_time(source_model_run))
    except Exception:
        raise RuntimeError("REGIONAL_CLOSURE_ASSIGNMENT_INVALID") from None
    raw_samples = anchor.get("samples")
    if not isinstance(raw_samples, list):
        raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
    matches: list[dict[str, Any]] = []
    for sample in raw_samples:
        if (
            not isinstance(sample, dict)
            or sample.get("collection") != "dkss_lf"
            or sample.get("sourceAssetSha256") != source_asset_sha256
        ):
            continue
        try:
            sample_valid_time = utc_iso(parse_time(sample.get("validTime")))
            sample_model_run = utc_iso(parse_time(sample.get("modelRun")))
        except Exception:
            continue
        if (
            sample_valid_time == expected_valid_time
            and sample_model_run == expected_model_run
        ):
            matches.append(sample)
    if len(matches) != 1:
        raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
    return matches[0]


def valid_dmi_parts(document: dict[str, Any], targets: dict[str, dict[str, Any]]) -> tuple[set[str], dict[str, set[str]]]:
    covered: set[str] = set()
    times: dict[str, set[str]] = {}
    for part_id, target in targets.items():
        entity_id = f"PART::{part_id}"
        zone = (document.get("zones") or {}).get(entity_id) or {}
        sampling = target["waterPoint"]
        if not same_point(zone.get("samplingPoint"), sampling):
            continue
        entity = {
            "parentZoneId": target["parentZoneId"],
            "entityType": "coastal-part",
            "samplingContext": "coastal-part-water-point",
            "samplingPoint": sampling,
        }
        for key, row in (zone.get("hourly") or {}).items():
            source = ((row or {}).get("sources") or {}).get("current") or {}
            try:
                valid_time = utc_iso(parse_time((row or {}).get("time") or key))
            except Exception:
                continue
            if (
                finite((row or {}).get("current-u")) is None
                or finite((row or {}).get("current-v")) is None
                or not complete_native_source_for_hour(source, "current", entity_id, entity, valid_time)
            ):
                continue
            covered.add(part_id)
            times.setdefault(part_id, set()).add(valid_time)
    return covered, times


def runtime_times_by_part(
    document: dict[str, Any],
    targets: dict[str, dict[str, Any]],
    reference: datetime,
) -> dict[str, set[str]]:
    times: dict[str, set[str]] = {}
    for part_id, target in targets.items():
        zone = (document.get("zones") or {}).get(f"PART::{part_id}") or {}
        if not same_point(zone.get("samplingPoint"), target["waterPoint"]):
            continue
        for row in (zone.get("hourly") or {}).values():
            try:
                parsed = parse_time((row or {}).get("time"))
            except Exception:
                continue
            if parsed >= reference:
                times.setdefault(part_id, set()).add(utc_iso(parsed))
    return times


def copernicus_model_reference_fields(record: dict, acquisition: dict) -> dict:
    proof = record.get("modelReference")
    if proof is None:
        return {}
    return {"recordProjectionContractId": MODEL_REFERENCE_PROJECTION_CONTRACT_ID,
            "modelRun": proof["modelRun"], "modelReference": proof,
            "subsetSha256": acquisition["subsetSha256"]}


def copernicus_entries(
    document: dict[str, Any],
    targets: dict[str, dict[str, Any]],
    assignments: list[dict[str, Any]],
    closure_proof: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, Any] | None, list[dict[str, Any]]]:
    try:
        cache = validate_shadow(document, targets, require_collection=False)
    except (TypeError, ValueError):
        raise RuntimeError("COPERNICUS_CLOSURE_CACHE_INVALID") from None
    reference_text = closure_proof["productionReferenceAt"]
    collections = [
        row for row in cache["collections"]
        if row.get("status") in {"COMPLETE", "OPERATIONAL_COMPLETE"}
        and row.get("productionReferenceAt") == reference_text
    ]
    range_seal = None
    collection = None
    if len(collections) == 1:
        collection = collections[0]
        operational_contract = collection.get("status") == "OPERATIONAL_COMPLETE"
        seal_fields = ((
            "collectionId", "status", "sealContractId", "productionReferenceAt",
            "operationalRangeStartAt", "operationalRangeEndAt", "operationalHourCount",
            "advisoryHistoryStartAt", "advisoryHistoryEndAt", "advisoryHistoryHourCount",
            "targetRegistrySha256", "dmiCurrentInputSha256", "dmiVerifierContractId",
            "operationalRequiredPairsSha256", "operationalRequiredPairCount",
            "operationalRecordRefsSha256", "advisoryHistoryRequiredPairsSha256",
            "advisoryHistoryRequiredPairCount", "advisoryHistoryRecordRefsSha256",
            "advisoryHistoryAvailablePairCount", "advisoryHistoryMissingPairCount",
            "advisoryHistoryComplete", "selectionPolicyId", "sealedAt",
        ) if operational_contract else (
            "collectionId", "status", "productionReferenceAt", "rangeStartAt", "rangeEndAt",
            "coldBridgeHours", "publicHourCount", "targetRegistrySha256", "dmiCurrentInputSha256",
            "dmiVerifierContractId", "requiredPairsSha256", "requiredPairCount", "selectionPolicyId",
            "recordRefsSha256", "sealedAt",
        ))
        range_seal = {field: collection[field] for field in seal_fields}
    acquisition_by_id = {row["acquisitionId"]: row for row in cache["acquisitions"]}
    record_by_id = {row["recordId"]: row for row in cache["records"]}
    selected: list[dict[str, Any]] = []
    for assignment in assignments:
        row = record_by_id.get(assignment.get("recordId"))
        acquisition = acquisition_by_id.get(assignment.get("acquisitionId"))
        if (
            not isinstance(row, dict)
            or not isinstance(acquisition, dict)
            or row.get("acquisitionId") != assignment.get("acquisitionId")
            or row.get("partId") != assignment.get("partId")
            or row.get("validTime") != assignment.get("validTime")
            or acquisition.get("source") != assignment.get("source")
            or assignment.get("classification") not in {COPERNICUS_BALTIC, COPERNICUS_AMM15}
        ):
            raise RuntimeError("COPERNICUS_CLOSURE_RECORD_INVALID")
        part_id = row["partId"]
        target = targets.get(part_id)
        if target is None:
            raise RuntimeError("COPERNICUS_CLOSURE_RECORD_INVALID")
        source = acquisition["source"]
        product_id, dataset_id, dataset_version = copernicus_source_contract(
            source, acquisition["datasetVersion"],
        )
        grid = canonical_point(row["gridPoint"])
        distance = float(row["distanceKm"])
        depth = float(row["verticalLayerM"])
        entry = {
            "recordProjectionContractId": RECORD_PROJECTION_CONTRACT_ID,
            **copernicus_model_reference_fields(row, acquisition),
            **({"agedDmiReplacement": assignment["agedDmiReplacement"]} if "agedDmiReplacement" in assignment else {}),
            "recordId": row["recordId"],
            "acquisitionId": acquisition["acquisitionId"],
            "collectionId": closure_proof["closureId"],
            "productionReferenceAt": reference_text,
            "partId": part_id,
            "parentZoneId": target["parentZoneId"],
            "targetIdentityFingerprint": target_fingerprint([target]),
            "validTime": row["validTime"],
            "capturedAt": acquisition["acquisitionAt"],
            "acquisitionAt": acquisition["acquisitionAt"],
            "acquisitionStatus": acquisition["status"],
            "requestContractId": acquisition["requestContractId"],
            "selectionPolicyId": SELECTION_POLICY_ID,
            "samplingPoint": canonical_point(target["waterPoint"]),
            "provider": "copernicus",
            "sourceClass": "supplemental-local-current",
            "source": source,
            "productId": product_id,
            "datasetId": dataset_id,
            "datasetVersion": dataset_version,
            "gridPoint": grid,
            "distanceKm": round(distance, 5),
            "verticalLayer": f"depth:{depth:g}",
            "verticalLayerM": depth,
            "verticalLayerRankM": depth,
            "layerQuality": row["layerQuality"],
            "sharedLayerCount": row["sharedLayerCount"],
            "componentPair": "same-time-cell-layer",
            "interpolation": False,
            "vectorSemanticsVersion": 4,
            "uMps": round(float(row["uMps"]), 5),
            "vMps": round(float(row["vMps"]), 5),
            "closureContractId": CLOSURE_CONTRACT_ID,
            "closureId": closure_proof["closureId"],
            "closureAssignmentSha256": assignment["assignmentSha256"],
            "classification": assignment["classification"],
            "recordRefSha256": assignment["recordRefSha256"],
        }
        entry["recordProjectionSha256"] = live_record_projection_sha256(entry)
        selected.append(entry)
    advisory: list[dict[str, Any]] = []
    for assignment in closure_proof.get("advisoryHistoryAssignments") or []:
            row = record_by_id.get(assignment.get("recordId"))
            acquisition = acquisition_by_id.get(assignment.get("acquisitionId"))
            if (
                not isinstance(row, dict)
                or not isinstance(acquisition, dict)
                or row.get("partId") != assignment.get("partId")
                or row.get("validTime") != assignment.get("validTime")
                or row.get("acquisitionId") != assignment.get("acquisitionId")
                or acquisition.get("source") != assignment.get("source")
                or assignment.get("classification")
                    != COPERNICUS_ADVISORY_PAST_MODEL_FIELD
            ):
                raise RuntimeError("COPERNICUS_ADVISORY_RECORD_INVALID")
            target = targets.get(row["partId"])
            if target is None:
                raise RuntimeError("COPERNICUS_ADVISORY_RECORD_INVALID")
            source = acquisition["source"]
            product_id, dataset_id, dataset_version = copernicus_source_contract(
                source, acquisition["datasetVersion"],
            )
            depth = float(row["verticalLayerM"])
            entry = {
                "recordProjectionContractId": RECORD_PROJECTION_CONTRACT_ID,
                **copernicus_model_reference_fields(row, acquisition),
                "recordId": row["recordId"],
                "acquisitionId": acquisition["acquisitionId"],
                "collectionId": closure_proof["closureId"],
                "productionReferenceAt": reference_text,
                "partId": row["partId"],
                "parentZoneId": target["parentZoneId"],
                "targetIdentityFingerprint": target_fingerprint([target]),
                "validTime": row["validTime"],
                "capturedAt": acquisition["acquisitionAt"],
                "acquisitionAt": acquisition["acquisitionAt"],
                "acquisitionStatus": acquisition["status"],
                "requestContractId": acquisition["requestContractId"],
                "selectionPolicyId": SELECTION_POLICY_ID,
                "samplingPoint": canonical_point(target["waterPoint"]),
                "provider": "copernicus",
                "sourceClass": "supplemental-local-current",
                "source": source,
                "productId": product_id,
                "datasetId": dataset_id,
                "datasetVersion": dataset_version,
                "gridPoint": canonical_point(row["gridPoint"]),
                "distanceKm": round(float(row["distanceKm"]), 5),
                "verticalLayer": f"depth:{depth:g}",
                "verticalLayerM": depth,
                "verticalLayerRankM": depth,
                "layerQuality": row["layerQuality"],
                "sharedLayerCount": row["sharedLayerCount"],
                "componentPair": "same-time-cell-layer",
                "interpolation": False,
                "vectorSemanticsVersion": 4,
                "uMps": round(float(row["uMps"]), 5),
                "vMps": round(float(row["vMps"]), 5),
                "closureContractId": CLOSURE_CONTRACT_ID,
                "closureId": closure_proof["closureId"],
                "closureAssignmentSha256": assignment["assignmentSha256"],
                "classification": COPERNICUS_ADVISORY_PAST_MODEL_FIELD,
                "recordRefSha256": assignment["recordRefSha256"],
            }
            entry["recordProjectionSha256"] = live_record_projection_sha256(entry)
            advisory.append(entry)
    advisory.sort(key=lambda row: (row["validTime"], row["partId"]))
    return selected, range_seal, advisory


def regional_original_carrier(sample, target, source_asset_sha256, context):
    """Preserve a NEW positively bound original; never qualify or upgrade legacy.

The ordinary main validates its full operational closure before either entry
projection. The read-only mode independently validates the same original.
"""
    from copy import deepcopy
    from lib import dmi_native_provenance as native
    from lib import regional_source_proofs as proofs
    source = (sample.get("layers", {}).get("bottom") or {}).get("nativeSource")
    if source is None:
        return {}
    if context is None:
        raise ValueError("REGIONAL_NEW_NATIVE_SOURCE_NOT_POSITIVELY_BOUND")
    state, asset = proofs.regional_sample_authorization(context,
        part_id=target["partId"], sample=sample)
    bottom = sample["layers"]["bottom"]
    identity = {"parentZoneId": target["parentZoneId"], "entityType": "private-research",
        "samplingContext": "private-research-water-point", "samplingPoint": target["waterPoint"]}
    if (state != "valid" or asset != native.canonical_current_source_asset(source)
        or native.current_source_asset_sha256(source) != source_asset_sha256
        or not native.native_source_common_for_hour(source, "current",
            "REGIONAL_PROXY::" + target["partId"], identity, sample["validTime"])
        or native.inspect_native_grid_sampling(source)["status"] != "coherent"
        or source.get("gridPoint") != sample.get("gridPoint")
        or source.get("distanceKm") != sample.get("distanceKm")
        or source.get("modelRun") != sample.get("modelRun")
        or source.get("verticalLayer") != bottom.get("verticalLayer")
        or source.get("verticalLayerRankM") != bottom.get("verticalLayerRankM")
        or source.get("vectorSelection") != native.CURRENT_VECTOR_SELECTION
        or source.get("vectorSemanticsVersion") != native.CURRENT_VECTOR_SEMANTICS_VERSION):
        raise ValueError("REGIONAL_NEW_NATIVE_SOURCE_NOT_POSITIVELY_BOUND")
    return {"regionalNativeSource": deepcopy(source), proofs.SAMPLE_REF: sample[proofs.SAMPLE_REF]}


def regional_entries(
    document: dict[str, Any],
    targets: dict[str, dict[str, Any]],
    assignments: list[dict[str, Any]],
    closure_proof: dict[str, Any],
    *, regional_proof_context=None,
) -> list[dict[str, Any]]:
    if document.get("scoreImpact") is not False or document.get("publicRuntime") is not False:
        raise RuntimeError("REGIONAL_CLOSURE_CACHE_INVALID")
    anchors = document.get("anchors")
    if not isinstance(anchors, dict):
        raise RuntimeError("REGIONAL_CLOSURE_CACHE_INVALID")
    selected: list[dict[str, Any]] = []
    for assignment in assignments:
        classification = assignment.get("classification")
        if classification not in {REGIONAL_DMI_NATIVE, REGIONAL_DMI_DERIVED_HOLD}:
            raise RuntimeError("REGIONAL_CLOSURE_ASSIGNMENT_INVALID")
        part_id = assignment.get("partId")
        target = targets.get(part_id)
        anchor = anchors.get(f"{REGIONAL_PREFIX}{part_id}")
        if target is None or not isinstance(anchor, dict):
            raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
        sample = regional_closure_sample(
            anchor,
            source_valid_time=assignment.get("sourceValidTime"),
            source_model_run=assignment.get("sourceModelRun"),
            source_asset_sha256=assignment.get("sourceAssetSha256"),
        )
        grid = canonical_point(sample.get("gridPoint"))
        distance = finite(sample.get("distanceKm"))
        bottom = ((sample.get("layers") or {}).get("bottom") or {})
        u_value, v_value = finite(bottom.get("uMps")), finite(bottom.get("vMps"))
        layer_rank = finite(bottom.get("verticalLayerRankM"))
        captured_at = utc_iso(parse_time(sample.get("capturedAt")))
        if (
            grid is None
            or distance is None
            or u_value is None
            or v_value is None
            or not isinstance(bottom.get("verticalLayer"), str)
            or not bottom.get("verticalLayer")
            or layer_rank is None
        ):
            raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
        vector_commitment = canonical_sha256({
            "schemaVersion": 1,
            "contractId": VECTOR_COMMITMENT_CONTRACT_ID,
            "partId": part_id,
            "collection": "dkss_lf",
            "modelRun": assignment["sourceModelRun"],
            "validTime": assignment["sourceValidTime"],
            "sourceAssetSha256": assignment["sourceAssetSha256"],
            "verticalLayer": bottom["verticalLayer"],
            "verticalLayerRankM": regional_vector_commitment_decimal(layer_rank, 3),
            "uMps": regional_vector_commitment_decimal(u_value, 5),
            "vMps": regional_vector_commitment_decimal(v_value, 5),
        })
        if vector_commitment != assignment.get("vectorCommitmentSha256"):
            raise RuntimeError("REGIONAL_CLOSURE_VECTOR_INVALID")
        entry = {
            "partId": part_id,
            "parentZoneId": target["parentZoneId"],
            "targetIdentityFingerprint": target_fingerprint([target]),
            "validTime": assignment["validTime"],
            "sourceValidTime": assignment["sourceValidTime"],
            "capturedAt": captured_at,
            "productionReferenceAt": closure_proof["productionReferenceAt"],
            "provider": "dmi",
            "sourceClass": "owner-approved-regional-proxy",
            "source": "dmi-dkss-lf-regional-proxy",
            "collection": "dkss_lf",
            "modelRun": assignment["sourceModelRun"],
            "closureContractId": CLOSURE_CONTRACT_ID,
            "closureId": closure_proof["closureId"],
            "closureAssignmentSha256": assignment["assignmentSha256"],
            "classification": classification,
            "sourceAssetSha256": assignment["sourceAssetSha256"],
            "sourceProofSha256": assignment["sourceProofSha256"],
            "vectorCommitmentSha256": assignment["vectorCommitmentSha256"],
        }
        if classification == REGIONAL_DMI_DERIVED_HOLD:
            entry.update({
                "holdAgeHours": assignment["holdAgeHours"],
                "stateOnly": True,
                "currentVectorAvailable": False,
                "arrowAvailable": False,
            })
        else:
            entry.update({
                **regional_original_carrier(sample, target, assignment["sourceAssetSha256"], regional_proof_context),
                "samplingPoint": canonical_point(target["waterPoint"]),
                "gridPoint": grid,
                "distanceKm": distance,
                "verticalLayer": bottom["verticalLayer"],
                "verticalLayerRankM": layer_rank,
                "layerQuality": "regional-proxy-bottom-layer",
                "componentPair": "same-time-cell-layer",
                "interpolation": False,
                "vectorSemanticsVersion": 4,
                "uMps": u_value,
                "vMps": v_value,
            })
        selected.append(entry)
    return selected


def regional_reference_entries(
    document: dict[str, Any],
    targets: dict[str, dict[str, Any]],
    assignments: list[dict[str, Any]],
    closure_proof: dict[str, Any],
    *, regional_proof_context=None,
) -> list[dict[str, Any]]:
    """Build exact private source samples for holds crossing the H0 boundary.

    These are not additional operational assignments.  Each reference is
    instead bound to one or more already closure-verified hold assignments and
    exists only so a cold RavScore replay can see the real regional sample that
    the H0/H1/H2 state-only hold preserves.
    """
    try:
        reference_at = utc_iso(parse_time(closure_proof["productionReferenceAt"]))
    except (KeyError, TypeError, ValueError):
        raise RuntimeError("REGIONAL_CLOSURE_ASSIGNMENT_INVALID") from None
    grouped: dict[tuple[str, str, str, str, str, str], list[dict[str, Any]]] = {}
    for assignment in assignments:
        if (
            assignment.get("classification") != REGIONAL_DMI_DERIVED_HOLD
            or not isinstance(assignment.get("sourceValidTime"), str)
            or assignment["sourceValidTime"] >= reference_at
        ):
            continue
        key = (
            str(assignment.get("partId")),
            assignment["sourceValidTime"],
            str(assignment.get("sourceModelRun")),
            str(assignment.get("sourceAssetSha256")),
            str(assignment.get("sourceProofSha256")),
            str(assignment.get("vectorCommitmentSha256")),
        )
        grouped.setdefault(key, []).append(assignment)

    if not grouped:
        return []
    if document.get("scoreImpact") is not False or document.get("publicRuntime") is not False:
        raise RuntimeError("REGIONAL_CLOSURE_CACHE_INVALID")
    anchors = document.get("anchors")
    if not isinstance(anchors, dict):
        raise RuntimeError("REGIONAL_CLOSURE_CACHE_INVALID")

    references: list[dict[str, Any]] = []
    for (
        part_id, source_valid_time, source_model_run, source_asset_sha256,
        source_proof_sha256, vector_commitment_sha256,
    ), holds in grouped.items():
        target = targets.get(part_id)
        anchor = anchors.get(f"{REGIONAL_PREFIX}{part_id}")
        if target is None or not isinstance(anchor, dict):
            raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
        sample = regional_closure_sample(
            anchor,
            source_valid_time=source_valid_time,
            source_model_run=source_model_run,
            source_asset_sha256=source_asset_sha256,
        )
        grid = canonical_point(sample.get("gridPoint"))
        distance = finite(sample.get("distanceKm"))
        bottom = ((sample.get("layers") or {}).get("bottom") or {})
        u_value, v_value = finite(bottom.get("uMps")), finite(bottom.get("vMps"))
        layer_rank = finite(bottom.get("verticalLayerRankM"))
        captured_at = utc_iso(parse_time(sample.get("capturedAt")))
        if (
            grid is None
            or distance is None
            or u_value is None
            or v_value is None
            or not isinstance(bottom.get("verticalLayer"), str)
            or not bottom.get("verticalLayer")
            or layer_rank is None
        ):
            raise RuntimeError("REGIONAL_CLOSURE_SAMPLE_INVALID")
        computed_commitment = canonical_sha256({
            "schemaVersion": 1,
            "contractId": VECTOR_COMMITMENT_CONTRACT_ID,
            "partId": part_id,
            "collection": "dkss_lf",
            "modelRun": source_model_run,
            "validTime": source_valid_time,
            "sourceAssetSha256": source_asset_sha256,
            "verticalLayer": bottom["verticalLayer"],
            "verticalLayerRankM": regional_vector_commitment_decimal(layer_rank, 3),
            "uMps": regional_vector_commitment_decimal(u_value, 5),
            "vMps": regional_vector_commitment_decimal(v_value, 5),
        })
        if computed_commitment != vector_commitment_sha256:
            raise RuntimeError("REGIONAL_CLOSURE_VECTOR_INVALID")
        authorized_holds = sorted({
            str(hold.get("assignmentSha256")) for hold in holds
            if isinstance(hold.get("assignmentSha256"), str)
        })
        if len(authorized_holds) != len(holds):
            raise RuntimeError("REGIONAL_CLOSURE_ASSIGNMENT_INVALID")
        references.append({
            "referenceContractId": REGIONAL_REFERENCE_CONTRACT_ID,
            "classification": REGIONAL_DMI_NATIVE,
            "partId": part_id,
            "parentZoneId": target["parentZoneId"],
            "targetIdentityFingerprint": target_fingerprint([target]),
            "validTime": source_valid_time,
            "sourceValidTime": source_valid_time,
            "capturedAt": captured_at,
            "productionReferenceAt": closure_proof["productionReferenceAt"],
            "provider": "dmi",
            "sourceClass": "owner-approved-regional-proxy",
            "source": "dmi-dkss-lf-regional-proxy",
            "collection": "dkss_lf",
            "modelRun": source_model_run,
            "closureContractId": CLOSURE_CONTRACT_ID,
            "closureId": closure_proof["closureId"],
            "sourceAssetSha256": source_asset_sha256,
            "sourceProofSha256": source_proof_sha256,
            "vectorCommitmentSha256": vector_commitment_sha256,
            "authorizedHoldAssignmentSha256s": authorized_holds,
            **regional_original_carrier(sample, target, source_asset_sha256, regional_proof_context),
            "samplingPoint": canonical_point(target["waterPoint"]),
            "gridPoint": grid,
            "distanceKm": distance,
            "verticalLayer": bottom["verticalLayer"],
            "verticalLayerRankM": layer_rank,
            "layerQuality": "regional-proxy-bottom-layer",
            "componentPair": "same-time-cell-layer",
            "interpolation": False,
            "vectorSemanticsVersion": 4,
            "uMps": round(u_value, 5),
            "vMps": round(v_value, 5),
        })
    return sorted(references, key=lambda row: (row["validTime"], row["partId"]))


def open_meteo_entries(
    document: dict[str, Any],
    targets_list: list[dict[str, Any]],
    targets: dict[str, dict[str, Any]],
    assignments: list[dict[str, Any]],
    closure_proof: dict[str, Any],
) -> list[dict[str, Any]]:
    try:
        missing_assignments = [
            row for row in closure_proof["assignments"]
            if row["classification"] == MISSING
        ]
        required_pairs = sorted(
            [
                {"partId": row["partId"], "validTime": row["validTime"]}
                for row in [*assignments, *missing_assignments]
            ],
            key=lambda row: (row["validTime"], row["partId"]),
        )
        validated = validate_open_meteo_document(
            document,
            targets=targets_list,
            required_pairs=required_pairs,
            production_reference_at=closure_proof["productionReferenceAt"],
            copernicus_source_stage_status=closure_proof["copernicusSourceStageStatus"],
            copernicus_source_stage_sha256=closure_proof["copernicusSourceStageSha256"],
            copernicus_bounded_progress_accepted=closure_proof["copernicusBoundedProgressAccepted"],
            regional_evidence_sha256=closure_proof["regionalEvidenceSha256"],
            require_complete=False,
        )
    except (KeyError, TypeError, ValueError):
        raise RuntimeError("OPEN_METEO_CLOSURE_CACHE_INVALID") from None
    if (
        canonical_sha256(validated) != closure_proof["openMeteoDocumentSha256"]
        or validated["recordRefsSha256"]
            != closure_proof["openMeteoRecordRefsSha256"]
        or validated["requiredPairCount"] != len(required_pairs)
        or validated["requiredPairCount"]
            != closure_proof["openMeteoRequiredPairCount"]
        or validated["recordCount"] != len(assignments)
        or validated["recordCount"] != closure_proof["openMeteoPairCount"]
        or validated["missingPairCount"] != len(missing_assignments)
        or validated["missingPairCount"] != closure_proof["missingPairCount"]
    ):
        raise RuntimeError("OPEN_METEO_CLOSURE_CACHE_INVALID")
    records = {row["recordId"]: row for row in validated["records"]}
    selected: list[dict[str, Any]] = []
    for assignment in assignments:
        row = records.get(assignment.get("recordId"))
        target = targets.get(assignment.get("partId"))
        ref = {
            "partId": assignment.get("partId"),
            "validTime": assignment.get("validTime"),
            "recordId": assignment.get("recordId"),
            "source": assignment.get("source"),
        }
        if (
            not isinstance(row, dict)
            or target is None
            or assignment.get("classification") != OPEN_METEO_COMBINED_CURRENT
            or row.get("partId") != assignment.get("partId")
            or row.get("validTime") != assignment.get("validTime")
            or row.get("acquiredAt") != assignment.get("acquiredAt")
            or assignment.get("recordRefSha256") != open_meteo_record_ref_sha256(ref)
        ):
            raise RuntimeError("OPEN_METEO_CLOSURE_RECORD_INVALID")
        entry = {
            "recordProjectionContractId": OPEN_METEO_RECORD_PROJECTION_CONTRACT_ID,
            "recordId": row["recordId"],
            "collectionId": closure_proof["closureId"],
            "productionReferenceAt": closure_proof["productionReferenceAt"],
            "partId": row["partId"],
            "parentZoneId": target["parentZoneId"],
            "targetIdentityFingerprint": target_fingerprint([target]),
            "validTime": row["validTime"],
            "capturedAt": row["acquiredAt"],
            "acquisitionAt": row["acquiredAt"],
            "acquiredAt": row["acquiredAt"],
            "requestContractId": OPEN_METEO_REQUEST_CONTRACT_ID,
            "selectionPolicyId": OPEN_METEO_SELECTION_POLICY_ID,
            "samplingPoint": canonical_point(row["samplingPoint"]),
            "provider": "open-meteo",
            "sourceClass": "external-combined-surface-current",
            "source": OPEN_METEO_SOURCE,
            "model": OPEN_METEO_MODEL,
            "physicalScope": OPEN_METEO_PHYSICAL_SCOPE,
            "scoreInputPolicyId": OPEN_METEO_SCORE_INPUT_POLICY_ID,
            "calibrationEligible": False,
            "gridPoint": canonical_point(row["gridPoint"]),
            "distanceKm": round(float(row["distanceKm"]), 5),
            "verticalLayer": "surface",
            "layerQuality": "combined-surface-current",
            "componentPair": "derived-speed-toward-direction-same-hour",
            "interpolation": False,
            "vectorSemanticsVersion": 4,
            "uMps": round(float(row["uMps"]), 5),
            "vMps": round(float(row["vMps"]), 5),
            "closureContractId": CLOSURE_CONTRACT_ID,
            "closureId": closure_proof["closureId"],
            "closureAssignmentSha256": assignment["assignmentSha256"],
            "classification": OPEN_METEO_COMBINED_CURRENT,
            "recordRefSha256": assignment["recordRefSha256"],
        }
        entry["recordProjectionSha256"] = open_meteo_live_record_projection_sha256(entry)
        selected.append(entry)
    return selected


def write_json(path: Path, value: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", "utf-8")
    temporary.replace(path)


def main() -> int:
    args = arguments()
    now = parse_time(args.at) if args.at else datetime.now(timezone.utc)
    if args.at and now != now.replace(minute=0, second=0, microsecond=0):
        raise RuntimeError("Live-pilot production reference must be an exact UTC hour")
    control = read_json(args.control)
    mode = str(control.get("mode") or "")
    control_schema = control.get("schemaVersion")
    if isinstance(control_schema, bool) or control_schema != 1 or mode not in ("controlled-live", "dmi-only-rollback"):
        raise RuntimeError("Live-pilot control must select controlled-live or dmi-only-rollback")
    if control.get("credentialsPublic") is not False or control.get("currentDataPublic") is not True:
        raise RuntimeError("Live-pilot publication contract is invalid")
    enabled = mode == "controlled-live"
    targets_list = targets_from_registry(args.targets)
    targets = {row["partId"]: row for row in targets_list}
    fingerprint = target_fingerprint(targets_list)
    try:
        dmi = read_dmi_bulk_document(args.dmi)
    except (OSError, ValueError) as error:
        raise RuntimeError(
            f"Invalid live-pilot JSON in {args.dmi.name}: {error}"
        ) from None
    dmi_current_input_sha256 = file_sha256(args.dmi)
    _dmi_parts, dmi_times = valid_dmi_parts(dmi, targets)
    coverage_reference = now.replace(minute=0, second=0, microsecond=0)
    coverage_reference_iso = utc_iso(coverage_reference)
    closure_proof = None
    closure_safe = None
    copernicus: list[dict[str, Any]] = []
    advisory: list[dict[str, Any]] = []
    regional: list[dict[str, Any]] = []
    regional_references: list[dict[str, Any]] = []
    open_meteo: list[dict[str, Any]] = []
    copernicus_range_seal = None
    if enabled:
        registry = read_json(args.registry)
        copernicus_cache = read_json(args.copernicus)
        source_stage = read_json(args.source_stage, optional=True)
        regional_cache = read_json(args.regional)
        open_meteo_cache = read_json(args.open_meteo)
        policy = read_json(args.policy)
        candidate_closure = read_json(args.closure)
        ledger = ((dmi.get("diagnostics") or {}).get("currentOperationalLedger"))
        if not isinstance(ledger, dict):
            raise RuntimeError("DMI_LEDGER_MISSING")
        try:
            allowed_assets, allowed_retained_pair_sources = (
                current_attestation_authorization_from_operational_ledger(ledger)
            )
            attestation = canonical_verified_part_current_attestation(
                dmi,
                targets_list,
                coverage_reference_iso,
                registry.get("operationalRangeEndAt"),
                allowed_assets,
                allowed_retained_pair_sources,
            )
        except (TypeError, ValueError):
            raise RuntimeError("DMI_ATTESTATION_INVALID") from None
        closure_proof = validate_current_operational_closure(
            candidate_closure,
            targets=targets_list,
            dmi_ledger=ledger,
            dmi_attestation=attestation,
            dmi_current_input_sha256=dmi_current_input_sha256,
            dmi_document=dmi,
            copernicus_registry=registry,
            copernicus_shadow=copernicus_cache,
            copernicus_shadow_sha256=file_sha256(args.copernicus),
            copernicus_source_stage=source_stage or None,
            regional_shadow=regional_cache,
            regional_policy=policy,
            open_meteo_fallback=open_meteo_cache,
            locked_reference=coverage_reference_iso,
        )
        closure_safe = safe_current_operational_closure(closure_proof)
        cop_assignments = [
            row for row in closure_proof["assignments"]
            if row["classification"] in {COPERNICUS_BALTIC, COPERNICUS_AMM15}
        ]
        regional_assignments = [
            row for row in closure_proof["assignments"]
            if row["classification"] in {REGIONAL_DMI_NATIVE, REGIONAL_DMI_DERIVED_HOLD}
        ]
        open_meteo_assignments = [
            row for row in closure_proof["assignments"]
            if row["classification"] == OPEN_METEO_COMBINED_CURRENT
        ]
        copernicus, copernicus_range_seal, advisory = copernicus_entries(
            copernicus_cache, targets, cop_assignments, closure_proof,
        )
        from lib.regional_current_operational import _policy_and_target_binding
        from lib.regional_source_proofs import create_regional_proof_context
        regional_original_context = None
        if regional_assignments:
            _regional_parts, regional_policy_sha, regional_target_sha = _policy_and_target_binding(policy, targets_list)
            regional_original_context = create_regional_proof_context(regional_cache,
                target_ids=sorted(targets), target_registry_sha256=regional_target_sha,
                policy_sha256=regional_policy_sha)
        regional = regional_entries(
            regional_cache, targets, regional_assignments, closure_proof,
            regional_proof_context=regional_original_context,
        )
        regional_references = regional_reference_entries(
            regional_cache, targets, regional_assignments, closure_proof,
            regional_proof_context=regional_original_context,
        )
        open_meteo = open_meteo_entries(
            open_meteo_cache, targets_list, targets, open_meteo_assignments, closure_proof,
        )
    entries = sorted(
        [*copernicus, *regional, *open_meteo],
        key=lambda row: (row["validTime"], row["partId"]),
    )
    if enabled and (
        len(entries) != closure_proof["supplementalAssignmentCount"]
        or canonical_sha256([row["closureAssignmentSha256"] for row in entries])
            != closure_proof["supplementalAssignmentsSha256"]
        or len(advisory) != closure_proof["advisoryHistoryAssignmentCount"]
        or canonical_sha256([
            row["closureAssignmentSha256"] for row in advisory
        ]) != closure_proof["advisoryHistoryAssignmentsSha256"]
    ):
        raise RuntimeError("CLOSURE_ADAPTER_CARDINALITY_INVALID")

    reference_assignments = [
        row for row in (closure_proof or {}).get("assignments", [])
        if row["validTime"] == coverage_reference_iso
    ]
    score_ready_dmi_parts = {
        part_id for part_id, times in dmi_times.items()
        if coverage_reference_iso in times
    }
    selected_by_source = {
        "dmi-local": len(score_ready_dmi_parts) if not enabled else sum(
            row["classification"] == "DMI_VERIFIED" for row in reference_assignments
        ),
        "copernicus-local": sum(
            row["classification"] in {COPERNICUS_BALTIC, COPERNICUS_AMM15}
            for row in reference_assignments
        ),
        "dmi-regional-proxy": sum(
            row["classification"] in {REGIONAL_DMI_NATIVE, REGIONAL_DMI_DERIVED_HOLD}
            for row in reference_assignments
        ),
        "open-meteo-combined-current": sum(
            row["classification"] == OPEN_METEO_COMBINED_CURRENT
            for row in reference_assignments
        ),
    }
    verified_part_count = sum(selected_by_source.values())
    held_at_reference = sum(
        row["classification"] == REGIONAL_DMI_DERIVED_HOLD
        for row in reference_assignments
    )

    raw_projection = {
        "schemaVersion": 1,
        "generatedAt": utc_iso(now),
        "mode": mode,
        "enabled": enabled,
        "controlledLivePilot": True,
        "credentialsIncluded": False,
        "historyPublic": True,
        "retentionHours": RETENTION_HOURS,
        "vectorSemanticsVersion": 4,
        "targetFingerprint": fingerprint,
        "expectedPartCount": len(targets),
        "sourceOrder": ["dmi-local", "copernicus-baltic-nemo", "copernicus-nws-amm15", "dmi-dkss-lf-regional-proxy", "open-meteo-meteofrance-currents"],
        "operationalClosure": closure_safe,
        "copernicusRangeSeal": copernicus_range_seal,
        "entries": entries,
        "advisoryEntries": advisory,
        "regionalReferenceEntries": regional_references,
    }
    safe_report = {
        "schemaVersion": 1,
        "generatedAt": utc_iso(now),
        "mode": mode,
        "enabled": enabled,
        "controlledLivePilot": True,
        "rawVectorsIncluded": False,
        "currentHistoryPublic": True,
        "retentionHours": RETENTION_HOURS,
        "credentialsIncluded": False,
        "targetFingerprint": fingerprint,
        "expectedPartCount": len(targets),
        "coverageReferenceAt": utc_iso(coverage_reference),
        "verifiedPartCount": verified_part_count,
        "exactVerifiedPartCount": verified_part_count - held_at_reference,
        "nativeCadenceHeldPartCount": held_at_reference,
        "nativeCadenceMaximumAgeHours": max(
            (row.get("holdAgeHours", 0) for row in reference_assignments), default=0,
        ),
        "missingPartCount": len(targets) - verified_part_count,
        "partsBySelectedSource": selected_by_source,
        "retainedHistoryPartCount": len({row["partId"] for row in entries}),
        "historyPartsBySelectedSource": selected_by_source,
        "supplementalRecordCount": len(entries),
        "copernicusRecordCount": len(copernicus),
        "copernicusAdvisoryRecordCount": len(advisory),
        "copernicusCompleteRangeSealPresent": copernicus_range_seal is not None,
        "regionalProxyRecordCount": len(regional),
        "regionalPrivateReferenceCount": len(regional_references),
        "openMeteoRecordCount": len(open_meteo),
        "operationalClosure": closure_safe,
        "sourceOrder": raw_projection["sourceOrder"],
        "coverageRequirement": len(targets),
        "coverageRequirementMet": verified_part_count == len(targets),
        "rollbackBehavior": control.get("rollbackBehavior"),
    }
    write_json(args.output, raw_projection)
    write_json(args.report, safe_report)
    print(
        f"Kontrolleret live-strømhistorik ({mode}): "
        f"{verified_part_count}/{len(targets)} scoreklare dele; "
        f"DMI {selected_by_source['dmi-local']}, "
        f"Copernicus {selected_by_source['copernicus-local']}, "
        f"regionalproxy {selected_by_source['dmi-regional-proxy']} "
        f"og Open-Meteo {selected_by_source['open-meteo-combined-current']} "
        f"({held_at_reference} med closure-bundet native-cadence-fastholdelse)."
    )
    return 0


"""Verify one captured private regional scope using the original validators."""
def verify_regional_read_scope():
    import hashlib
    import struct
    import sys
    from lib import regional_current_operational as regional
    from lib import regional_source_proofs as proofs
    from lib import dmi_native_provenance as native
    from lib.current_operational_closure import _regional_assignments

    # Existing private inventory envelopes. These are byte envelopes, not a
    # claim that the parent/child Python object graphs fit national RAM.
    limits = (768 << 20, 256 << 20, 768 << 20, 768 << 20)
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError("READ_SCOPE_DUPLICATE_KEY")
            result[key] = value
        return result
    def exact_read(length):
        chunks, remaining = [], length
        while remaining:
            chunk = sys.stdin.buffer.read(min(remaining, 1 << 20))
            if not chunk:
                raise ValueError("READ_SCOPE_TRUNCATED")
            chunks.append(chunk)
            remaining -= len(chunk)
        return b"".join(chunks)
    documents, digests = [], []
    for maximum in limits:
        length = struct.unpack(">Q", exact_read(8))[0]
        if length < 2 or length > maximum:
            raise ValueError("READ_SCOPE_FRAME_SIZE")
        raw = exact_read(length)
        digests.append(hashlib.sha256(raw).hexdigest())
        documents.append(json.loads(raw.decode("utf-8"), object_pairs_hook=unique,
            parse_constant=lambda _: (_ for _ in ()).throw(ValueError("READ_SCOPE_NUMBER"))))
        del raw
    if sys.stdin.buffer.read(1):
        raise ValueError("READ_SCOPE_TRAILING_BYTES")
    live, shadow, policy, registry = documents
    if (not isinstance(live, dict) or live.get("schemaVersion") != 1
        or live.get("controlledLivePilot") is not True or not isinstance(live.get("entries"), list)
        or not isinstance(registry, dict) or not isinstance(registry.get("zones"), dict)):
        raise ValueError("READ_SCOPE_FRAME_ORDER")
    # Same central target projection as targets_from_registry, but over exact
    # captured bytes rather than a second path read after the scope was bound.
    targets = []
    for parent, rows in registry["zones"].items():
        for part in rows if isinstance(rows, list) else [rows]:
            point = part["waterPoint"]
            targets.append({"partId": str(part.get("partId") or ""),
                "parentZoneId": str(part.get("sourceZoneId") or parent),
                "waterPoint": [float(point[0]), float(point[1])]})
    if len(targets) != int(registry.get("partCount") or len(targets)):
        raise ValueError("READ_SCOPE_TARGET_COUNT")
    target_fingerprint(targets)  # duplicate ID, nonfinite point, empty identity
    entries = live.get("entries", [])
    references = live.get("regionalReferenceEntries", [])
    result = {"schemaVersion": 1, "inputSha256": digests, "associations": [],
        "denied": [], "validationCounts": {"scopes": 1, "sources": 0}}
    # An invalid optional regional scope must not erase unrelated live entries.
    selected = [("entries", i, row) for i, row in enumerate(entries)
        if row.get("source") == "dmi-dkss-lf-regional-proxy"]
    selected += [("regionalReferenceEntries", i, row) for i, row in enumerate(references)]
    try:
        bound, policy_sha, target_sha = regional._policy_and_target_binding(policy, targets)
        regional._validate_shadow_header(shadow)
        context = proofs.create_regional_proof_context(shadow,
            target_ids=sorted(row["partId"] for row in targets),
            target_registry_sha256=target_sha, policy_sha256=policy_sha)
        gaps = [{"partId": row["partId"], "validTime": row["validTime"]}
            for _, _, row in selected if row.get("partId") in bound]
        gaps = list({(g["partId"], g["validTime"]): g for g in gaps}.values())
        samples, _ = regional._samples_by_part(shadow, gaps, bound, policy_sha,
            target_sha, {}, {}, frozenset(), context)
        pairs = regional._classify_pairs(gaps, samples)
        assignments = _regional_assignments({"pairRefs": pairs})
        by_pair = {(a["partId"], a["validTime"]): a for a in assignments}
        target_map = {row["partId"]: row for row in targets}
        closure = live["operationalClosure"]
        expected_native = regional_entries(shadow, target_map,
            [a for a in assignments if a["validTime"] >= closure["productionReferenceAt"]], closure,
            regional_proof_context=context)
        expected_refs = regional_reference_entries(shadow, target_map, assignments, closure,
            regional_proof_context=context)
        expected = {"entries": {(e["partId"], e["validTime"]): e for e in expected_native},
            "regionalReferenceEntries": {(e["partId"], e["validTime"]): e for e in expected_refs}}
        for field, index, entry in selected:
            try:
                part_id, time = entry["partId"], entry["validTime"]
                projected = expected[field][(part_id, time)]
                if {k: v for k, v in entry.items() if k not in
                    ("regionalNativeSource", proofs.SAMPLE_REF)} != {k: v for k, v in projected.items()
                        if k not in ("regionalNativeSource", proofs.SAMPLE_REF)}:
                    raise ValueError("READ_SCOPE_ENTRY_PROJECTION")
                anchor = shadow["anchors"]["REGIONAL_PROXY::" + part_id]
                sample = regional_closure_sample(anchor,
                    source_valid_time=entry["sourceValidTime"],
                    source_model_run=entry["modelRun"],
                    source_asset_sha256=entry["sourceAssetSha256"])
                status, asset = proofs.regional_sample_authorization(context,
                    part_id=part_id, sample=sample)
                if status != "valid":
                    raise ValueError("READ_SCOPE_ORIGINAL")
                bottom, target = sample["layers"]["bottom"], target_map[part_id]
                source = bottom.get("nativeSource")
                identity = {"parentZoneId": target["parentZoneId"],
                    "entityType": "private-research", "samplingContext": "private-research-water-point",
                    "samplingPoint": target["waterPoint"]}
                # Share the original common native predicate. Direct PART
                # <=5km remains unchanged; the regional physical range is
                # checked by the full regional sample validator, not waived.
                if (not native.native_source_common_for_hour(source, "current",
                        "REGIONAL_PROXY::" + part_id, identity, sample["validTime"])
                    or native.inspect_native_grid_sampling(source)["status"] != "coherent"
                    or native.canonical_current_source_asset(source) != asset
                    or source["gridPoint"] != sample["gridPoint"]
                    or source["distanceKm"] != sample["distanceKm"]
                    or source["verticalLayer"] != bottom["verticalLayer"]
                    or source["verticalLayerRankM"] != bottom["verticalLayerRankM"]
                    or source.get("vectorSelection") != native.CURRENT_VECTOR_SELECTION
                    or source.get("vectorSemanticsVersion") != native.CURRENT_VECTOR_SEMANTICS_VERSION):
                    raise ValueError("READ_SCOPE_NATIVE_SOURCE")
                if entry["classification"] != "REGIONAL_DMI_DERIVED_HOLD":
                    if (entry.get("regionalNativeSource") != source
                        or entry.get(proofs.SAMPLE_REF) != sample[proofs.SAMPLE_REF]):
                        raise ValueError("READ_SCOPE_ORIGINAL_ASSOCIATION")
                elif any(k in entry for k in ("regionalNativeSource", proofs.SAMPLE_REF)):
                    raise ValueError("READ_SCOPE_HOLD_VECTOR")
                result["associations"].append([field, index, sample[proofs.SAMPLE_REF]])
            except (KeyError, ValueError, TypeError, RuntimeError):
                result["denied"].append([field, index, "REGIONAL_ORIGINAL_UNQUALIFIED"])
        result["validationCounts"]["sources"] = len(context["validatedSources"])
    except (KeyError, ValueError, TypeError, RuntimeError):
        result["associations"] = []
        result["denied"] = [[field, index, "REGIONAL_SCOPE_UNAVAILABLE"] for field, index, _ in selected]
    # Exact finite output shape; identities are private, never public logs.
    print(json.dumps(result, separators=(",", ":"), allow_nan=False))
    return 0

if __name__ == "__main__" and "--verify-regional-read-scope" in sys.argv:
    if sys.argv[1:] != ["--verify-regional-read-scope"]:
        raise SystemExit(2)
    try:
        raise SystemExit(verify_regional_read_scope())
    except (ValueError, TypeError, KeyError, RuntimeError):
        raise SystemExit(3)

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Live current pilot projection failed: {error}", file=os.sys.stderr)
        raise SystemExit(1)
