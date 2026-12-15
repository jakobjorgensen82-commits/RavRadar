#!/usr/bin/env python3
"""Read one authenticated original into the saved-input audit's empty scratch."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import sys
import time

CAPTURE_RELATIVE = ".cache/accepted-current-original-capture.json"
MAX_CAPTURE_BYTES = 32 * 1024 * 1024
MAX_SECONDS = 120
KNOWN_REFUSALS = {
    "DMI_EXACT_ORIGINAL_METADATA_UNAVAILABLE", "DMI_EXACT_ORIGINAL_REVISION_MISMATCH",
    "DMI_EXACT_ORIGINAL_CONTENT_MISMATCH", "DMI_EXACT_ORIGINAL_LENGTH_MISMATCH",
    "DMI_EXACT_ORIGINAL_TRANSPORT_FAILED", "DMI_EXACT_ORIGINAL_URL_REJECTED",
}
FAILED = "CURRENT_ORIGINAL_OFFICIAL_RESTORE_REFUSED"
VERIFIED = "CURRENT_ORIGINAL_OFFICIAL_RESTORE_VERIFIED"


def load_archived_script(root, filename, name):
    scripts = root / "scripts"
    script = scripts / filename
    if scripts.is_symlink() or script.is_symlink() or not script.is_file():
        raise ValueError(FAILED)
    spec = importlib.util.spec_from_file_location(name, script)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


def restore(root, digest):
    # The producer's fixed-path owned reader supplies byte and symlink checks.
    sys.path.insert(0, str(root / "scripts"))
    producer = load_archived_script(root, "update-dmi-bulk.py", "accepted_current_producer")
    if producer.ROOT != root or producer.RAW_DIR != root / ".cache/dmi-grib":
        raise ValueError(FAILED)
    raw = producer._legacy_current_fixed_bytes(CAPTURE_RELATIVE, maximum=4096)
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(FAILED)
    capture = producer._exact_capture(json.loads(raw, object_pairs_hook=producer._exact_unique_fields))
    if capture["contentLengthBytes"] > MAX_CAPTURE_BYTES:
        raise ValueError(FAILED)
    producer.RAW_DIR.mkdir(mode=0o700, exist_ok=False)
    with producer.raw_cache_manifest_path().open('x', encoding='utf-8') as manifest:
        json.dump({'schemaVersion': producer.RAW_CACHE_MANIFEST_SCHEMA_VERSION, 'assets': {}}, manifest)
    deadline = min(producer.WORK_DEADLINE, time.monotonic() + 90)
    # Strictly require the exact official item, revision and canonical href.
    item = producer.resolve_exact_original_item(capture, work_deadline=deadline)
    identity = producer.supervised_asset_identity(capture["collection"], capture["modelRun"], {
        "valid": capture["validTime"], "id": capture["itemId"], "href": item["href"],
        "size": capture["assetSizeBytes"], "itemCreatedAt": capture["itemCreatedAt"],
        "itemUpdatedAt": capture["itemUpdatedAt"],
    })
    budget = {"bytes": 0}
    with producer.supervised_asset_operation(identity):
        _, reused = producer.download_asset(
            item["href"], capture["assetSizeBytes"], budget,
            collection=capture["collection"], model_run=capture["modelRun"],
            valid_time=capture["validTime"], item_id=capture["itemId"],
            item_created_at=capture["itemCreatedAt"], item_updated_at=capture["itemUpdatedAt"],
            work_deadline=deadline, expected_capture=capture,
        )
    if reused or budget["bytes"] != capture["contentLengthBytes"]:
        raise ValueError(FAILED)


def supervise(root, digest):
    supervisor = load_archived_script(root, "run-dmi-bulk-supervised.py", "accepted_current_supervisor")
    status = []

    def collect(line):
        code = line.strip()
        if code in {VERIFIED, FAILED} | KNOWN_REFUSALS:
            status.append(code)
            if len(status) > 1:
                raise ValueError(FAILED)

    result = supervisor.run_supervised(
        [sys.executable, "-I", "-B", "-u", str(Path(__file__).resolve()), str(root), digest, "--worker"],
        dict(os.environ), watchdog_seconds=90, total_deadline=time.monotonic() + MAX_SECONDS, log=collect,
    )
    if result.watchdog_timed_out or len(status) != 1 or result.returncode != (0 if status[0] == VERIFIED else 2):
        raise ValueError(FAILED)
    # The existing supervisor has proved the whole child group and outputs closed.
    print(json.dumps({"physicalGroupClosed": True, "code": status[0]}), flush=True)


def main(argv):
    if (sys.platform != "linux" or os.getenv("RUNNER_ENVIRONMENT") != "github-hosted"
            or len(argv) not in (2, 3) or len(argv) == 3 and argv[2] != "--worker"
            or not re.fullmatch(r"[a-f0-9]{64}", argv[1])):
        raise ValueError(FAILED)
    root = Path(argv[0])
    runner_temp = Path(os.environ["RUNNER_TEMP"]).resolve(strict=True)
    if root != runner_temp / "ravradar-saved-input-predecessor" or root.resolve(strict=True) != root:
        raise ValueError(FAILED)
    if len(argv) == 2:
        supervise(root, argv[1])
    else:
        restore(root, argv[1])
        print(VERIFIED, flush=True)


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except Exception as error:
        # Never pass the underlying diagnostic, item identity, URL or traceback to GitHub.
        code = str(error)
        print(code if code in KNOWN_REFUSALS else FAILED, flush=True)
        sys.exit(2)
