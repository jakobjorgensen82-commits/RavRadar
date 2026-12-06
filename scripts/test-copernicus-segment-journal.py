#!/usr/bin/env python3
"""Focused durability and tamper tests for Copernicus segment receipts."""
from __future__ import annotations

import copy
import json
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from lib.copernicus_current import canonical_sha256, empty_shadow, make_acquisition, make_record
from lib.copernicus_current_donor_bank import (
    _control_payload,
    build_copernicus_donor_bank,
    validate_copernicus_donor_bank,
)
from lib.copernicus_current_segment_journal import (
    append_segment_journal,
    load_segment_journal,
    remove_segment_journal,
)
from lib.copernicus_current_source_stage import (
    PINNED_PRODUCTS,
    historical_admission_policy_sha256,
    make_source_attempt,
    pinned_product_for_version,
    spatial_shards,
)


REFERENCE = datetime(2026, 12, 6, 1, tzinfo=timezone.utc)
ACQUIRED_AT = datetime(2026, 12, 6, 1, 5, tzinfo=timezone.utc)
TARGET = {
    "partId": "fixture-segment-journal-part",
    "parentZoneId": "fixture-zone",
    "name": "Fixture",
    "waterPoint": [10.2, 56.2],
}
PRODUCT = PINNED_PRODUCTS[0]
HISTORICAL_PRODUCT = pinned_product_for_version(PRODUCT["source"], "202411")
assert HISTORICAL_PRODUCT is not None
PAIR = {
    "partId": TARGET["partId"],
    "validTime": REFERENCE.isoformat().replace("+00:00", "Z"),
}
BASE_BANK_SHA256 = canonical_sha256({"fixture": "base-bank"})


def fixture(*, positive: bool, product: dict = PRODUCT) -> tuple[dict, list[dict], dict]:
    acquisition = make_acquisition(
        source=product["source"],
        dataset_version=product["datasetVersion"],
        acquisition_at=ACQUIRED_AT,
        request_start_at=REFERENCE,
        request_end_at=REFERENCE,
        targets=[TARGET],
        native_valid_times=[REFERENCE],
        subset_sha256=canonical_sha256({"fixture": "positive" if positive else "zero"}),
        record_count=1 if positive else 0,
    )
    records = []
    if positive:
        records = [make_record({
            "partId": TARGET["partId"],
            "parentZoneId": TARGET["parentZoneId"],
            "validTime": REFERENCE,
            "samplingPoint": TARGET["waterPoint"],
            "gridPoint": TARGET["waterPoint"],
            "distanceKm": 0.0,
            "verticalLayerM": 5.0,
            "layerQuality": "full-water-column",
            "sharedLayerCount": 2,
            "uMps": 0.1,
            "vMps": 0.2,
        }, acquisition, TARGET)]
    attempt = make_source_attempt(
        production_reference_at=REFERENCE,
        acquisition_at=ACQUIRED_AT,
        product=product,
        shard_id=spatial_shards([TARGET], product)[0]["shardId"],
        target_part_ids=[TARGET["partId"]],
        requested_pairs=[PAIR],
        subset_sha256=acquisition["subsetSha256"],
        acquisition_id=acquisition["acquisitionId"],
        parsed_record_count=len(records),
        observed_native_valid_times=acquisition["nativeValidTimes"],
    )
    return acquisition, records, attempt


with tempfile.TemporaryDirectory(prefix="ravradar-cp-segment-journal-") as raw:
    path = Path(raw) / "journal.json"
    journal = None
    for positive, product in ((True, HISTORICAL_PRODUCT), (False, PRODUCT)):
        acquisition, records, attempt = fixture(positive=positive, product=product)
        journal = append_segment_journal(
            path,
            journal,
            base_bank_sha256=BASE_BANK_SHA256,
            production_reference_at=REFERENCE,
            targets=[TARGET],
            acquisition=acquisition,
            records=records,
            attempt=attempt,
        )
    loaded = load_segment_journal(
        path,
        targets=[TARGET],
        expected_base_bank_sha256=BASE_BANK_SHA256,
    )
    assert loaded == journal
    assert len(loaded["entries"]) == 2
    assert {row["attempt"]["datasetVersion"] for row in loaded["entries"]} == {"202411", "202611"}

    original = next(row for row in loaded["entries"] if row["records"])
    original_shadow = {
        **empty_shadow(ACQUIRED_AT),
        "acquisitions": [original["acquisition"]],
        "records": original["records"],
    }
    bank = build_copernicus_donor_bank(original_shadow, targets=[TARGET], attempts=[])
    legacy_bank = {**bank, "admissionPolicySha256": historical_admission_policy_sha256()}
    legacy_bank["controlSha256"] = canonical_sha256(_control_payload(legacy_bank))
    legacy_bank["bankSha256"] = canonical_sha256({
        key: value for key, value in legacy_bank.items() if key != "bankSha256"
    })
    assert validate_copernicus_donor_bank(legacy_bank, targets=[TARGET]) == legacy_bank
    upgraded_bank = build_copernicus_donor_bank(
        original_shadow, targets=[TARGET], attempts=[], previous_bank=legacy_bank,
    )
    assert upgraded_bank["admissionPolicySha256"] != legacy_bank["admissionPolicySha256"]
    assert upgraded_bank["shadow"]["acquisitions"] == original_shadow["acquisitions"]
    assert upgraded_bank["shadow"]["records"] == original_shadow["records"]

    try:
        load_segment_journal(
            path,
            targets=[TARGET],
            expected_base_bank_sha256=canonical_sha256({"fixture": "other"}),
        )
    except ValueError as error:
        assert "BASE_INVALID" in str(error)
    else:
        raise AssertionError("A journal from another donor base must fail closed")

    tampered = copy.deepcopy(loaded)
    original = next(row for row in tampered["entries"] if row["records"])
    original["records"][0]["uMps"] = 9.9
    path.write_text(json.dumps(tampered), encoding="utf-8")
    try:
        load_segment_journal(
            path,
            targets=[TARGET],
            expected_base_bank_sha256=BASE_BANK_SHA256,
        )
    except ValueError:
        pass
    else:
        raise AssertionError("A changed receipt payload must fail closed")

    # Restore one valid receipt and remove it only after the caller's full
    # transaction has succeeded.
    acquisition, records, attempt = fixture(positive=True)
    append_segment_journal(
        path,
        None,
        base_bank_sha256=BASE_BANK_SHA256,
        production_reference_at=REFERENCE,
        targets=[TARGET],
        acquisition=acquisition,
        records=records,
        attempt=attempt,
    )
    remove_segment_journal(path)
    assert not path.exists()

print("Copernicus durable segment journal validation and tamper tests passed.")
