#!/usr/bin/env python3
import json
import os
import pathlib
import tempfile
from datetime import datetime, timezone
from unittest.mock import patch

from lib.coastal_point_staging import (
    load_private_document,
    save_private_document,
    stage_asset_complete,
    staged_targets,
    stage_source_positions,
    terminal_stage_binding,
    terminal_stage_progress,
    verify_terminal_stage_progress,
)


active = {
    "zones": {
        "DK-TEST": [{
            "partId": "part-1",
            "waterPoint": [10.0, 56.0],
            "landPoint": [10.01, 56.0],
            "onshoreDirectionDeg": 90,
        }, {
            "partId": "part-2",
            "waterPoint": [10.2, 56.1],
            "landPoint": [10.21, 56.1],
            "onshoreDirectionDeg": 90,
        }],
    },
}
candidate = {
    "partId": "part-1",
    "waterPoint": [10.001, 56.0],
    "landPoint": [10.01, 56.0],
    "onshoreDirectionDeg": 90,
}
reviews = {
    "zones": {
        "DK-TEST": {
            "status": "verified",
            "stagedChange": {
                "revision": "candidate-0000000001",
                "status": "awaiting-validation",
                "partOverrides": {
                    "part-1": candidate,
                    "part-2": active["zones"]["DK-TEST"][1],
                },
            },
        },
    },
}
targets = staged_targets(reviews, active, {"DK-TEST": "east"})
assert len(targets) == 1
assert targets[0]["partId"] == "part-1"
assert targets[0]["privateStage"] is True

with tempfile.TemporaryDirectory(prefix="ravradar-point-stage-") as directory:
    file = pathlib.Path(directory) / "dmi.json"
    document = load_private_document(file, targets)
    stage_id = targets[0]["id"]
    assert document["zones"][stage_id]["samplingPoint"] == candidate["waterPoint"]
    valid = "2026-08-28T12:00:00.000Z"
    document["zones"][stage_id]["hourly"][valid] = {
        "time": valid,
        "current-u": 0.1,
        "current-v": 0.2,
        "sea-mean-deviation": 0.1,
    }
    assert stage_asset_complete(document, targets, "dkss_idw", valid)
    assert not stage_asset_complete(document, targets, "wam_dw", valid)
    save_private_document(file, document)
    saved = json.loads(file.read_text("utf-8"))
    assert saved["candidates"][stage_id]["waterPoint"] == candidate["waterPoint"]

changed_revision = json.loads(json.dumps(reviews))
changed_revision["zones"]["DK-TEST"]["stagedChange"]["revision"] = "candidate-0000000002"
new_targets = staged_targets(changed_revision, active, {"DK-TEST": "east"})
loaded = load_private_document(file, new_targets)
assert list(loaded["zones"]) == [new_targets[0]["id"]]
assert loaded["zones"][new_targets[0]["id"]]["hourly"] == {}
with tempfile.TemporaryDirectory(prefix="ravradar-point-stage-terminal-") as directory:
    root = pathlib.Path(directory)
    reference = datetime(2026, 8, 28, 12, tzinfo=timezone.utc)
    private_file = root / ".cache/coastal-point-staging/dmi.json"
    metadata = root / ".cache/admin-config-sync.json"
    direction = root / "data/admin/direction-reviews.json"
    registry = root / "data/live/coastal-parts-v2.json"

    def write_json(file, value):
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps(value), encoding="utf-8")

    write_json(direction, reviews)
    write_json(registry, active)
    with patch.dict(os.environ, GITHUB_RUN_ID="427", GITHUB_RUN_ATTEMPT="1", GITHUB_SHA="a" * 40):
        assert terminal_stage_binding(root, reference) is None
        write_json(metadata, {
            "schemaVersion": 1,
            "documents": {"direction-reviews": {"version": 12, "updatedAt": "2026-08-28T10:00:00Z"}},
        })
        binding = terminal_stage_binding(root, reference)
        assert binding is not None

        current = load_private_document(private_file, targets)
        initial = stage_source_positions(current)
        current["generatedAt"] = "2026-08-28T12:00:00Z"
        save_private_document(private_file, current)
        assert terminal_stage_progress(private_file, initial, current, binding) is None

        row = {"time": valid, "sources": {"waterLevel": {"nativeRun": "fixture"}}}
        current["zones"][stage_id]["hourly"][valid] = row
        save_private_document(private_file, current)
        assert terminal_stage_progress(private_file, initial, current, binding) is None
        row["sea-mean-deviation"] = 0.2
        save_private_document(private_file, current)
        digest = terminal_stage_progress(private_file, initial, current, binding)
        assert digest is not None and verify_terminal_stage_progress(root, reference, digest)
        assert terminal_stage_progress(private_file, stage_source_positions(current), current, binding) is None
        assert terminal_stage_progress(private_file, {**initial, "other-stage": set()}, current, binding) is None
        assert not verify_terminal_stage_progress(root, reference.replace(hour=13), digest)
        with patch.dict(os.environ, GITHUB_RUN_ATTEMPT="2"):
            assert not verify_terminal_stage_progress(root, reference, digest)
        with patch.dict(os.environ, GITHUB_SHA="b" * 40):
            assert not verify_terminal_stage_progress(root, reference, digest)

        promotion = private_file.parent / "pending-promotion.json"
        write_json(promotion, {})
        assert not verify_terminal_stage_progress(root, reference, digest)
        promotion.unlink()
        write_json(direction, changed_revision)
        assert not verify_terminal_stage_progress(root, reference, digest)
        write_json(direction, reviews)
        row["sources"]["waterLevel"]["nativeRun"] = "tampered"
        save_private_document(private_file, current)
        assert not verify_terminal_stage_progress(root, reference, digest)

print("Private staged coastal-point DMI isolation and terminal progress: OK")
