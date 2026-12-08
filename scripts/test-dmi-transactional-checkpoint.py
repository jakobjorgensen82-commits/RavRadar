#!/usr/bin/env python3
"""Focused contracts for transactional DMI assets and light checkpoints.

All fixtures are synthetic.  The module is imported with an ecCodes stub; the
test performs no network calls and contains no production coordinates or raw
vector values.
"""
from __future__ import annotations

import copy
import importlib.util
import json
import sys
import tempfile
import types
import unittest
from contextlib import nullcontext
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import Mock, patch


ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

eccodes = types.ModuleType("eccodes")
eccodes.__version__ = "test-api"
eccodes.bindings_version = "test-binding"
eccodes.CODES_GRIB_NEAREST_SAME_GRID = 1
eccodes.OutOfAreaError = type("OutOfAreaError", (Exception,), {})
for name in (
    "codes_get",
    "codes_get_array",
    "codes_get_elements",
    "codes_grib_find_nearest",
    "codes_grib_nearest_delete",
    "codes_grib_nearest_find",
    "codes_grib_nearest_new",
    "codes_grib_new_from_file",
    "codes_release",
):
    setattr(eccodes, name, lambda *args, **kwargs: None)
sys.modules["eccodes"] = eccodes

spec = importlib.util.spec_from_file_location(
    "ravradar_dmi_transactional_checkpoint_test",
    SCRIPTS / "update-dmi-bulk.py",
)
assert spec and spec.loader
producer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(producer)
import lib.dmi_native_provenance as native_provenance


COLLECTION = "dkss_idw"
MODEL_RUN = "2026-01-01T00:00:00Z"
FIRST_TIME = "2026-01-01T01:00:00Z"
SECOND_TIME = "2026-01-01T02:00:00Z"
PUBLIC_ID = "PUBLIC::SYNTHETIC"
PRIVATE_ID = "PRIVATE::SYNTHETIC"
RESEARCH_ID = "RESEARCH::SYNTHETIC"


def synthetic_grib(test: unittest.TestCase) -> Path:
    directory = test.enterContext(tempfile.TemporaryDirectory())
    path = Path(directory) / "synthetic.grib"
    path.write_bytes(b"synthetic GRIB payload")
    return path


def zones() -> list[dict]:
    return [
        {"id": PUBLIC_ID},
        {"id": PRIVATE_ID, "privateStage": True},
        {
            "id": RESEARCH_ID,
            "researchCurrent": True,
            "requiredCollection": COLLECTION,
        },
    ]


def durable_documents() -> tuple[dict, dict, dict, dict, dict]:
    result = {
        "generatedAt": MODEL_RUN,
        "zones": {
            PUBLIC_ID: {
                "hourly": {
                    FIRST_TIME: {"time": FIRST_TIME, "sample": "before"},
                    SECOND_TIME: {"time": SECOND_TIME, "sample": "stable"},
                },
                "gridPoints": {"sample": {"identity": "before"}},
                "collections": {"sample": COLLECTION},
                "marineSelection": {"collection": COLLECTION},
            },
        },
    }
    private = {
        "generatedAt": MODEL_RUN,
        "zones": {
            PRIVATE_ID: {
                "hourly": {
                    FIRST_TIME: {"time": FIRST_TIME, "sample": "before-private"},
                },
                "gridPoints": {"sample": {"identity": "before-private"}},
                "collections": {"sample": COLLECTION},
            },
        },
    }
    diagnostics = {"nested": {"events": ["before"]}, "messagesSeen": 1}
    shadow = {
        "anchors": {RESEARCH_ID: {"events": ["before"]}},
        "coverageAudits": {RESEARCH_ID: {"count": 1}},
        "unrelated": {"stable": True},
    }
    outcomes = {"stable": "before"}
    return result, private, diagnostics, shadow, outcomes


def mutate_stages(
    _path,
    _collection,
    _model_run,
    valid_time,
    _zones,
    staged_result,
    diagnostics,
    staged_shadow,
    staged_private,
    staged_outcomes,
    *,
    _owned_read,
    allowed_parameters=None,
):
    del allowed_parameters, _owned_read
    public = staged_result["zones"][PUBLIC_ID]
    public["hourly"][valid_time]["sample"] = "mutated"
    public["gridPoints"]["sample"]["identity"] = "mutated"
    public["collections"]["sample"] = "mutated"
    public["marineSelection"]["collection"] = "mutated"
    private = staged_private["zones"][PRIVATE_ID]
    private["hourly"][valid_time]["sample"] = "mutated-private"
    private["gridPoints"]["sample"]["identity"] = "mutated-private"
    diagnostics["nested"]["events"].append("mutated")
    diagnostics["new"] = "mutated"
    staged_shadow["anchors"][RESEARCH_ID]["events"].append("mutated")
    staged_shadow["coverageAudits"][RESEARCH_ID]["count"] = 2
    staged_outcomes["complete"] = True
    return {"synthetic-field"}, {PUBLIC_ID}, False, 4, 5


class TransactionalAssetTests(unittest.TestCase):
    def test_native_temperature_read_distinguishes_missing_cell_and_admitted_row(self):
        collection = "dkss_nsbs"
        admitted, missing, distant, also_missing = producer.WATER_TEMPERATURE_READ_PARTS
        part_zones = [
            {"id": part_id, "coastalPart": True, "coastType": "east"}
            for part_id in (admitted, missing, distant, also_missing)
        ]
        point = {"distanceKm": 2.0, "value": 4.0}
        candidates = {admitted: point, distant: {**point, "distanceKm": 100.0}}
        reader = Mock(capture={})
        for layer, allow_temperature in (("surface", True), ("depthBelowSea", True), ("surface", False)):
            with self.subTest(layer=layer, allow_temperature=allow_temperature):
                asset_time = "2026-01-02T00:00:00Z"
                output = {"generatedAt": MODEL_RUN, "zones": {}}
                diagnostics = {}
                with (
                    patch.object(producer, "_grib_read_scope", return_value=nullcontext(reader)),
                    patch.object(producer, "codes_grib_new_from_file", side_effect=[object(), None]),
                    patch.object(producer, "_record_grib_field_inventory", return_value={}),
                    patch.object(producer, "classify_parameter", return_value="water-temperature"),
                    patch.object(producer, "safe_get", side_effect=lambda _gid, key: {"typeOfLevel": layer, "level": 0}[key]),
                    patch.object(producer, "nearest_valid_batch", return_value=candidates),
                    patch.object(producer, "native_component_source", return_value={"verticalLayer": "surface:0"}),
                    patch.object(producer, "prefer_marine_component_hour_candidate", return_value=True),
                    patch.object(producer, "should_stop_work", return_value=False),
                ):
                    producer.process_grib(
                        Path("synthetic.grib"), collection, MODEL_RUN, asset_time,
                        part_zones, output, diagnostics,
                        allowed_parameters=None if allow_temperature else {"current-u"},
                        locked_operational_reference=MODEL_RUN, _owned_read=reader,
                    )
                report = diagnostics["nativeWaterTemperatureRead"][collection]
                self.assertEqual(report["time"], asset_time)
                self.assertEqual(report["temperatureRequested"], allow_temperature)
                seen = allow_temperature and layer == "surface"
                self.assertEqual(report["surfaceFieldSeen"], seen)
                self.assertEqual(report["parts"], {
                    admitted: {"routed": seen, "validCell": seen, "distanceAccepted": seen, "rowWritten": seen},
                    missing: {"routed": seen, "validCell": False, "distanceAccepted": False, "rowWritten": False},
                    distant: {"routed": seen, "validCell": seen, "distanceAccepted": False, "rowWritten": False},
                    also_missing: {"routed": seen, "validCell": False, "distanceAccepted": False, "rowWritten": False},
                })
                self.assertEqual("gridComparison" in report, seen)

    def test_limfjord_surface_temperature_reads_native_cell_with_legacy_cache_present(self):
        gid = 42
        collection = "dkss_lf"
        zone = {"id": PUBLIC_ID, "coastType": "limfjord", "lat": 55.025, "lon": 8.025}
        signature = ("a" * 32, "regular_ll", 5, 5, 25, 55.0, 8.0, 55.1, 8.1, 0.025, 0.03)
        legacy = (collection, signature, PUBLIC_ID, producer.LIMFJORD_GRID_CANDIDATE_TARGET)
        field_headers = {"edition": 1, "scanningMode": 64}
        scalar_headers = {"typeOfLevel": "surface", "level": 0, "missingValue": 9999.0}

        def values(_gid, indices, context):
            self.assertEqual(context, "scalar")
            return [7.25 if index == 6 else scalar_headers["missingValue"] for index in indices]

        with (
            patch.dict(producer.GRID_INDEX_CACHE, {legacy: []}, clear=True),
            patch.object(producer, "grid_cache_signature", return_value=signature),
            patch.object(producer, "classify_parameter", return_value="water-temperature"),
            patch.object(producer, "codes_get", side_effect=lambda _gid, key: field_headers[key]),
            patch.object(producer, "safe_get", side_effect=lambda _gid, key: scalar_headers[key]),
            patch.object(producer, "batched_element_values", side_effect=values),
        ):
            result = producer.nearest_valid_batch(gid, collection, [zone])
            self.assertEqual(result[PUBLIC_ID]["value"], 7.25)
            self.assertEqual(result[PUBLIC_ID]["index"], 6)
            self.assertAlmostEqual(result[PUBLIC_ID]["latitude"], zone["lat"])
            self.assertEqual(producer.GRID_INDEX_CACHE[legacy], [])
            self.assertIn((producer.DKSS_LF_TEMPERATURE_INTERPRETATION, *legacy), producer.GRID_INDEX_CACHE)

            scalar_headers.update(typeOfLevel="depthBelowSea", level=1)
            self.assertEqual(producer.nearest_valid_batch(gid, collection, [zone]), {})

    def test_invalid_limfjord_temperature_grid_preserves_other_fields(self):
        temperature_gid, water_gid = object(), object()
        parameters = {temperature_gid: "water-temperature", water_gid: "sea-mean-deviation"}
        headers = {"typeOfLevel": "surface", "level": 0}
        zone = {"id": PUBLIC_ID, "coastalPart": True, "coastType": "limfjord"}
        reader = Mock(capture={})
        output = {"generatedAt": MODEL_RUN, "zones": {}}
        diagnostics = {}
        invalid_temperature = producer.DmiGridLookupError("synthetic grid", "DKSS_HEADER_GEOMETRY_INVALID")
        water_points = {PUBLIC_ID: {"distanceKm": 1.0, "value": 0.25}}
        with (
            patch.object(producer, "_grib_read_scope", return_value=nullcontext(reader)),
            patch.object(producer, "codes_grib_new_from_file", side_effect=[temperature_gid, water_gid, None]),
            patch.object(producer, "_record_grib_field_inventory", return_value={}),
            patch.object(producer, "classify_parameter", side_effect=lambda gid, _collection: parameters[gid]),
            patch.object(producer, "safe_get", side_effect=lambda _gid, key: headers.get(key)),
            patch.object(producer, "nearest_valid_batch", side_effect=[invalid_temperature, water_points]),
            patch.object(producer, "native_component_source", return_value={}),
            patch.object(producer, "prefer_marine_component_hour_candidate", return_value=True),
            patch.object(producer, "should_stop_work", return_value=False),
        ):
            producer.process_grib(
                Path("synthetic.grib"), "dkss_lf", MODEL_RUN, FIRST_TIME, [zone], output,
                diagnostics, _owned_read=reader,
            )
        self.assertEqual(diagnostics["rejectedLfTemperatureGridMessages"], 1)
        hour = output["zones"][PUBLIC_ID]["hourly"][FIRST_TIME]
        self.assertNotIn("water-temperature", hour)
        self.assertEqual(hour["sea-mean-deviation"], 0.25)

    def test_temperature_grid_comparison_uses_only_existing_scalar_batch_values(self):
        missing_part, control_part = producer.WATER_TEMPERATURE_READ_PARTS[:2]
        zones = [{"id": part_id, "coastType": "limfjord"} for part_id in (missing_part, control_part)]
        collection = "dkss_nsbs"
        gid = 42
        signature = tuple(range(11))
        message = producer._GridMessageContext(gid, collection, signature, None, None)
        geometry = {"synthetic": True}

        def candidate(index, distance):
            return {"index": index, "distanceKm": distance, "latitude": 7.0, "longitude": 8.0}

        legacy = {missing_part: [candidate(0, 5)], control_part: [candidate(1, 4)]}
        header = [candidate(1, 5), candidate(2, 6), candidate(3, 25)]

        def nearest(context, zone, *, index_cache=None):
            if context.geometry is None:
                self.assertIsNone(index_cache)
                return legacy[zone["id"]]
            self.assertIs(context.geometry, geometry)
            self.assertEqual(context.interpretation, "dmi-dkss-grib1-header-endpoints-v1")
            self.assertIsNotNone(index_cache)
            self.assertIsNot(index_cache, producer.GRID_INDEX_CACHE)
            self.assertEqual(zone["id"], missing_part)
            return header

        comparison = {"parts": {missing_part: {}}}
        with (
            patch.object(producer, "_grid_message_context", return_value=message),
            patch.object(producer, "grid_cache_signature", return_value=signature),
            patch.object(producer, "grid_definition_sha256_from_signature", return_value="a" * 64),
            patch.object(producer, "_warm_marine_grid_cache_for_message"),
            patch.object(producer, "warm_atmospheric_grid_cache"),
            patch.object(producer, "safe_get", return_value=9999.0),
            patch.object(producer, "_nearest_candidates_for_message", side_effect=nearest),
            patch.object(producer, "_dkss_regular_grib1_geometry", return_value=geometry) as header_geometry,
            patch.object(producer, "batched_element_values", return_value=[9999.0, 4.0]) as read_values,
        ):
            result = producer.nearest_valid_batch(gid, collection, zones, temperature_comparison=comparison)
            read_values.assert_called_once_with(gid, [0, 1], "scalar")
            header_geometry.assert_called_once_with(gid, collection, signature)

            partial = {"parts": {missing_part: {"legacy": {"candidateCount": 1}}}}
            read_values.reset_mock()
            with patch.object(producer, "_compare_water_temperature_grid", side_effect=ValueError("synthetic diagnostic failure")):
                after_failure = producer.nearest_valid_batch(gid, collection, zones, temperature_comparison=partial)
            self.assertEqual(after_failure, result)
            self.assertEqual(partial, {"status": "failed"})
            read_values.assert_called_once_with(gid, [0, 1], "scalar")

            with patch.object(
                producer, "_compare_water_temperature_grid", side_effect=producer.GribReadUnproven("lease broken"),
            ), self.assertRaises(producer.GribReadUnproven):
                producer.nearest_valid_batch(gid, collection, zones, temperature_comparison={"parts": {}})

        self.assertEqual(set(result), {control_part})
        self.assertEqual(result[control_part]["value"], 4.0)
        self.assertEqual(comparison, {
            "headerGeometry": "verified",
            "parts": {
                missing_part: {
                    "legacy": {"candidateCount": 1, "withinDistance": 1,
                               "validWithinDistance": 0, "unreadWithinDistance": 0},
                    "header": {"candidateCount": 3, "withinDistance": 2,
                               "validWithinDistance": 1, "unreadWithinDistance": 1},
                },
            },
        })

    def test_retained_current_winner_closes_real_main_stage_without_mutation(self) -> None:
        """Actual main AST/proof/selection boundary; not a Linux decoder test."""
        import ast
        source = (SCRIPTS / "update-dmi-bulk.py").read_text(encoding="utf-8")
        main = next(n for n in ast.parse(source).body
                    if isinstance(n, ast.FunctionDef) and n.name == "main")
        validators = [n for n in ast.walk(main) if isinstance(n, ast.FunctionDef)
                      and n.name == "validate_operational_current_stage"]
        self.assertEqual(len(validators), 1)
        # Use the unchanged real caller's complete/processedSteps statements,
        # not a reimplemented boolean or an invented parser success function.
        blocks = [n for n in ast.walk(main) if isinstance(getattr(n, "body", None), list)
                  and any(isinstance(s, ast.Assign) and any(
                      isinstance(t, ast.Name) and t.id == "step_complete"
                      for t in s.targets) for s in n.body)]
        self.assertEqual(len(blocks), 1)
        body = blocks[0].body
        index = next(i for i, n in enumerate(body) if isinstance(n, ast.Assign)
                     and any(isinstance(t, ast.Name) and t.id == "step_complete"
                             for t in n.targets))
        self.assertIsInstance(body[index + 3], ast.If)
        self.assertIsInstance(body[index + 4], ast.If)
        self.assertIsInstance(body[index + 4].body[0], ast.Assign)
        stage_code = compile(ast.fix_missing_locations(ast.Module(
            body=[copy.deepcopy(validators[0])], type_ignores=[])), producer.__file__, "exec")
        complete_code = compile(ast.fix_missing_locations(ast.Module(
            body=copy.deepcopy(body[index:index + 4])
                + [copy.deepcopy(body[index + 4].body[0])], type_ignores=[])), producer.__file__, "exec")
        zone = {"id": "PART::TEST", "parentZoneId": "ZONE-TEST", "coastalPart": True,
                "coastType": "limfjord", "lon": 2.0, "lat": 1.0}
        target = {"partId": "TEST", "parentZoneId": "ZONE-TEST", "name": "Test",
                  "waterPoint": [2.0, 1.0]}
        # Same finite header/coordinate construction as the existing normal
        # native-provenance retained-closer-winner fixture. No provider data.
        definition = ("regular_ll", 32, 2, 64, 1., 1.93, 1.01, 2.24, .01, .01)
        section = producer.hashlib.md5(json.dumps(definition, separators=(",", ":")).encode()).hexdigest()
        signature = (section, *definition)
        geometry = producer.dkss_grib1_header_geometry(signature, 64)
        selected = producer.dkss_header_grid_point(geometry, 7)
        candidate = {"value": .1, "index": selected["index"],
            "latitude": selected["lat"], "longitude": selected["lon"],
            "distanceKm": producer.haversine_km(1., 2., selected["lat"], selected["lon"]),
            "gridDefinitionSha256": producer.grid_definition_sha256_from_signature(definition),
            "_gridIndexIdentity": producer.grid_index_identity_sha256_from_cache(signature),
            "_gridCoordinateInterpretation": "dmi-dkss-grib1-header-endpoints-v1"}
        capture = {"itemId": "synthetic-original", "assetIdentitySha256": "b" * 64,
            "assetSizeBytes": 1024, "acquiredAt": MODEL_RUN, "contentLengthBytes": 1024,
            "contentSha256": "d" * 64, "itemCreatedAt": MODEL_RUN}
        selected_source = producer.native_component_source("dkss_idw", MODEL_RUN, FIRST_TIME,
            component="current", zone=zone, grid_candidate=candidate, capture=capture,
            grid_tuple={"current-u": {**candidate, "value": .4}, "current-v": {**candidate, "value": -.3}},
            spatial_selection="nearest-shared-grid-cell-no-spatial-interpolation",
            verticalLayer="depthBelowSea:1", verticalLayerRankM=1.,
            vectorSelection=producer.CURRENT_VECTOR_SELECTION,
            vectorSemanticsVersion=producer.CURRENT_VECTOR_SEMANTICS_VERSION)
        self.assertIsNotNone(selected_source)
        original = {"diagnostics": {"assetsProcessedThisInvocation": 0}, "zones": {zone["id"]: {**producer.sampling_identity(zone),
            "hourly": {FIRST_TIME: {"time": FIRST_TIME, "current-u": .4, "current-v": -.3,
                "sources": {"current": selected_source}}}, "gridPoints": {}, "collections": {}}}}
        old_asset = producer.canonical_current_source_asset(selected_source)
        source_key = json.dumps(old_asset, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        trusted = {("TEST", FIRST_TIME, source_key)}
        self.assertEqual(producer.current_pair_sampling_evidence(original, trusted), trusted)
        new_asset = producer.canonical_current_source_asset({**capture, "collection": "dkss_lf",
            "modelRun": MODEL_RUN, "validTime": FIRST_TIME})
        self.assertIsNotNone(new_asset)
        self.assertFalse(producer.prefer_current_hour_candidate(original["zones"][zone["id"]],
            FIRST_TIME, "dkss_lf", MODEL_RUN,
            {"distanceKm": 1., "pointKey": (1., 2.009), "layerRank": 1.}, capture, True))
        outcomes = {"complete": True, "targetPartIds": ["TEST"], "spatialUnavailablePartIds": []}
        outcome = (set(producer.REQUIRED_TARGETS["marine"]), set(), False, 3, 3)
        processing = producer.current_marine_processing_signature("synthetic-registry")
        registry = producer.target_fingerprint([target])

        def context():
            ns = dict(vars(producer), collection="dkss_lf", step_source_asset=copy.deepcopy(new_asset),
                current_target_ids=["TEST"], current_target_registry_sha256=registry,
                processing_signature=processing, coastal_part_targets=[target], asset={"valid": FIRST_TIME},
                result=copy.deepcopy(original), actual_current_pair_source_keys=set(trusted),
                validated_current_stage={})
            exec(stage_code, ns)
            return ns

        ns = context()
        before = copy.deepcopy((original, ns["result"], trusted, outcomes, outcome))
        self.assertTrue(ns["validate_operational_current_stage"](copy.deepcopy(original), None, outcome, outcomes),
                        ns["validated_current_stage"].get("rejectionCode"))
        proof = ns["validated_current_stage"]["partOutcomeProof"]
        ns.update(step_recognized=sorted(outcome[0]), required_for_family=set(outcome[0]), touched=set(),
            bootstrap_operational_wam=False, wave_step_complete=False, wave_asset_admitted=False,
            step_part_outcome_proof=proof, interrupted=False, previously_processed=set(),
            run_info={"assetsProcessed": 0, "processedSteps": {}}, step_wave_target_proof=None)
        exec(complete_code, ns)
        self.assertTrue(ns["step_complete"])
        self.assertEqual(ns["run_info"]["processedValidTimes"], [FIRST_TIME])
        step = ns["run_info"]["processedSteps"][FIRST_TIME]
        self.assertEqual(step["zonesTouched"], 0)
        self.assertTrue(step["complete"])
        self.assertTrue(producer.current_grid_sampling_outcome_matches(step["currentGridSamplingOutcome"], proof))
        self.assertEqual(producer.qualified_current_processed_valid_times({FIRST_TIME: step},
            current_target_ids=["TEST"], required_valid_times={FIRST_TIME},
            qualified_pair_source_keys=trusted, qualified_covered_pair_keys={("TEST", FIRST_TIME)}), {FIRST_TIME})
        self.assertEqual((original, ns["result"]["zones"], trusted, outcomes, outcome),
            (before[0], before[1]["zones"], before[2], before[3], before[4]))
        # Completion cannot relabel an old unknown native sample as qualified.
        unknown = copy.deepcopy(original)
        unknown["zones"][zone["id"]]["hourly"][FIRST_TIME]["sources"]["current"].pop("nativeGridSampling")
        self.assertEqual(producer.current_pair_sampling_evidence(unknown, trusted), set())
        self.assertEqual(producer.qualified_current_processed_valid_times({FIRST_TIME: step},
            current_target_ids=["TEST"], required_valid_times={FIRST_TIME},
            qualified_pair_source_keys=set(), qualified_covered_pair_keys=set()), set())

        cases = ("capture", "fields", "incomplete", "targets", "proof", "changed", "missing", "untrusted", "unavailable-changed")
        codes = ("SOURCE_CAPTURE_MISSING", "REQUIRED_FIELDS_MISSING", "PART_OUTCOME_INCOMPLETE",
                 "TARGET_SET_MISMATCH", "OUTCOME_PROOF_INVALID", "EXPECTED_ROW_CHANGED",
                 "EXPECTED_SOURCE_MISSING", "EXPECTED_SOURCE_UNTRUSTED", "TRUSTED_UNAVAILABLE_CHANGED")
        for case, code in zip(cases, codes):
            with self.subTest(case=case):
                env, staged, observed, returned = context(), copy.deepcopy(original), copy.deepcopy(outcomes), copy.deepcopy(outcome)
                if case == "capture": env["step_source_asset"] = None
                if case == "fields": returned = (set(), *returned[1:])
                if case == "incomplete": observed["complete"] = False
                if case == "targets": observed["targetPartIds"] = ["OTHER"]
                if case == "proof": observed["spatialUnavailablePartIds"] = ["OTHER"]
                if case in ("changed", "unavailable-changed"):
                    staged["zones"][zone["id"]]["hourly"][FIRST_TIME]["current-u"] += 1
                if case == "missing":
                    for doc in (env["result"], staged):
                        doc["zones"][zone["id"]]["hourly"][FIRST_TIME]["sources"].pop("current")
                if case == "untrusted": env["actual_current_pair_source_keys"] = set()
                if case == "unavailable-changed": observed["spatialUnavailablePartIds"] = ["TEST"]
                saved = copy.deepcopy((env["result"], staged, observed, returned, env["actual_current_pair_source_keys"]))
                self.assertFalse(env["validate_operational_current_stage"](staged, None, returned, observed))
                self.assertEqual(env["validated_current_stage"]["rejectionCode"], "DKSS_STAGE_" + code)
                self.assertNotIn("partOutcomeProof", env["validated_current_stage"])
                self.assertEqual((env["result"], staged, observed, returned, env["actual_current_pair_source_keys"]), saved)
        # Default non-marine/no-proof completion still requires actual mutation.
        for collection, step_proof in (("harmonie_dini_sf", proof), ("dkss_lf", None)):
            denied = dict(ns, collection=collection, step_part_outcome_proof=step_proof,
                run_info={"assetsProcessed": 0, "processedSteps": {}}, previously_processed=set())
            exec(complete_code, denied)
            self.assertFalse(denied["step_complete"])
            self.assertEqual(denied["run_info"]["processedValidTimes"], [])

        # Persist the actual main-produced step through the normal bulk codec,
        # then feed the real reusable-step reader, not a hand-built permission.
        previous_run = {
            "referenceTime": MODEL_RUN, "parserVersion": producer.PARSER_VERSION,
            "parameterMapVersion": producer.PARAMETER_MAP_VERSION,
            "gridLookupVersion": producer.GRID_LOOKUP_VERSION,
            "processingSignature": processing, "processedSteps": {FIRST_TIME: step},
        }
        saved = {**copy.deepcopy(original), "zoneRegistrySignature": "synthetic-registry",
                 "runs": {"dkss_lf": previous_run}}
        with tempfile.TemporaryDirectory() as directory:
            checkpoint = Path(directory) / "retained-main.json"
            producer.atomic_write_bulk_cache(saved, path=checkpoint)
            restored = producer.load_bulk_document(checkpoint)
        self.assertEqual(restored, saved)
        previous_run = restored["runs"]["dkss_lf"]
        step = previous_run["processedSteps"][FIRST_TIME]
        official = {key: value for key, value in new_asset.items()
                    if key not in ("acquiredAt", "contentLengthBytes", "contentSha256")}
        reuse_args = dict(collection="dkss_lf", same_processing=True, same_run=True,
            strict_current_anchor_available=True, required_valid_times={FIRST_TIME},
            required_asset_provenance={FIRST_TIME: official}, current_target_ids=["TEST"],
            current_target_registry_sha256=registry, actual_pair_source_keys=trusted,
            covered_pair_keys={("TEST", FIRST_TIME)})
        reusable = producer.reusable_processed_steps(previous_run, **reuse_args)
        self.assertEqual(reusable, {FIRST_TIME: step},
                         "Actual persisted zero-mutation marine step must survive the normal reader")
        read_args = dict(collection="dkss_lf", model_run=MODEL_RUN, valid_time=FIRST_TIME,
            processing_signature=processing, official_asset=official,
            current_target_ids=["TEST"], current_target_registry_sha256=registry)
        self.assertEqual(producer.processed_step_source_for_official_asset(step, **read_args), new_asset)
        positive = {**copy.deepcopy(step), "zonesTouched": 1}
        positive.pop("currentGridSamplingOutcome")
        self.assertEqual(producer.processed_step_source_for_official_asset(
            positive, **{k: v for k, v in read_args.items()
                        if k not in ("current_target_ids", "current_target_registry_sha256")}),
            new_asset, "The existing positive-mutation reader contract is unchanged")
        for mutation in ("source-missing", "source-content", "official", "parser",
                         "signature", "targets-missing", "targets", "registry-missing",
                         "registry", "outcome-missing", "outcome", "receipt-missing", "receipt"):
            with self.subTest(saved_step_mutation=mutation):
                altered, arguments = copy.deepcopy(step), copy.deepcopy(read_args)
                if mutation == "source-missing": altered.pop("sourceAsset")
                if mutation == "source-content": altered["sourceAsset"]["contentSha256"] = "e" * 64
                if mutation == "official": arguments["official_asset"]["itemId"] = "different-item"
                if mutation == "parser": altered["parserVersion"] = "other-parser"
                if mutation == "signature": arguments["processing_signature"] += "-different"
                if mutation == "targets-missing": arguments["current_target_ids"] = None
                if mutation == "targets":
                    arguments["current_target_ids"] = ["OTHER"]
                    arguments["current_target_registry_sha256"] = producer.target_fingerprint(
                        [{**target, "partId": "OTHER"}])
                if mutation == "registry-missing": arguments["current_target_registry_sha256"] = None
                if mutation == "registry": arguments["current_target_registry_sha256"] = "sha256:" + "e" * 64
                if mutation == "outcome-missing": altered.pop("currentPartOutcomeProof")
                if mutation == "outcome": altered["currentPartOutcomeProof"]["spatialUnavailablePartIds"] = ["TEST"]
                if mutation == "receipt-missing": altered.pop("currentGridSamplingOutcome")
                if mutation == "receipt": altered["currentGridSamplingOutcome"]["outcomeProofSha256"] = "sha256:" + "e" * 64
                snapshot = copy.deepcopy((altered, arguments))
                self.assertIsNone(producer.processed_step_source_for_official_asset(altered, **arguments))
                self.assertEqual((altered, arguments), snapshot)
        for invalid_count in (-1, -0.5, False, None, "0", 0.0):
            with self.subTest(zonesTouched=repr(invalid_count)):
                self.assertIsNone(producer.processed_step_source_for_official_asset(
                    {**step, "zonesTouched": invalid_count}, **read_args))
        self.assertIsNone(producer.processed_step_source_for_official_asset(
            step, **{**read_args, "collection": "harmonie_dini_sf"}))
        self.assertEqual(producer.reusable_processed_steps(previous_run,
            **{**reuse_args, "required_valid_times": {MODEL_RUN},
               "private_support_zones": restored["zones"], "private_support_zone_ids": [zone["id"]]}), {},
            "Private scalar support cannot borrow the zero-mutation current route")
        self.assertEqual(producer.reusable_processed_steps(previous_run,
            **{**reuse_args, "actual_pair_source_keys": set(), "covered_pair_keys": set()}), {},
            "A complete step cannot replace actual tuple/retained evidence")
        # The metadata proof binds target count plus the declared registry hash.
        # Its real caller separately binds the IDs to actual tuple/covered pairs.
        self.assertEqual(producer.reusable_processed_steps(previous_run,
            **{**reuse_args, "current_target_ids": ["OTHER"]}), {},
            "A same-sized replacement ID list cannot borrow TEST's actual tuples")

        # Reuse the existing native-provenance aggregate constructor, without
        # importing/executing its broad standalone suite or inventing a bank.
        fixture_source = (SCRIPTS / "test-dmi-native-provenance.py").read_text(encoding="utf-8")
        fixture = next(n for n in ast.parse(fixture_source).body
                       if isinstance(n, ast.FunctionDef) and n.name == "ledger_asset")
        fixture_ns = {"producer": producer, "valid_time": FIRST_TIME}
        exec(compile(ast.fix_missing_locations(ast.Module(
            body=[copy.deepcopy(fixture)], type_ignores=[])), str(SCRIPTS / "test-dmi-native-provenance.py"), "exec"),
            fixture_ns)
        reference = datetime.fromisoformat(MODEL_RUN.replace("Z", "+00:00"))
        hours = producer.operational_current_valid_times(reference)
        aggregate = {**copy.deepcopy(restored), "runs": {}}
        aggregate["zones"][zone["id"]]["hourly"] = {}
        catalogs = {}
        for collection in sorted(producer.MARINE_COLLECTIONS):
            assets, steps = [], {}
            for hour in hours:
                asset_row, captured = fixture_ns["ledger_asset"](collection, hour)
                if hour == FIRST_TIME and collection in ("dkss_lf", "dkss_idw"):
                    captured = copy.deepcopy(new_asset if collection == "dkss_lf" else old_asset)
                    asset_row = {k: v for k, v in captured.items()
                                 if k not in ("acquiredAt", "contentLengthBytes", "contentSha256")}
                assets.append(asset_row)
                row_proof = producer.build_current_part_outcome_proof(
                    [], ["TEST"], registry, processing, captured)
                steps[hour] = {
                    "complete": True, "recognizedParameters": sorted(producer.REQUIRED_TARGETS["marine"]),
                    "zonesTouched": 1, "parserVersion": producer.PARSER_VERSION,
                    "processingSignature": processing, "sourceAsset": captured,
                    "currentPartOutcomeProof": row_proof,
                }
                if collection == "dkss_idw":
                    native_source = producer.native_component_source(
                        collection, MODEL_RUN, hour, component="current", zone=zone,
                        grid_candidate=candidate, capture=captured,
                        grid_tuple={"current-u": {**candidate, "value": .4}, "current-v": {**candidate, "value": -.3}},
                        spatial_selection="nearest-shared-grid-cell-no-spatial-interpolation",
                        verticalLayer="depthBelowSea:1", verticalLayerRankM=1.,
                        vectorSelection=producer.CURRENT_VECTOR_SELECTION,
                        vectorSemanticsVersion=producer.CURRENT_VECTOR_SEMANTICS_VERSION)
                    self.assertIsNotNone(native_source)
                    aggregate["zones"][zone["id"]]["hourly"][hour] = {
                        "time": hour, "current-u": .4, "current-v": -.3,
                        "sources": {"current": native_source}}
            if collection == "dkss_lf":
                steps[FIRST_TIME] = copy.deepcopy(step)
            aggregate["runs"][collection] = {**copy.deepcopy(previous_run), "processedSteps": steps}
            terminal_time = producer.canonical_time(reference + timedelta(hours=120))
            terminal_asset, _ = fixture_ns["ledger_asset"](collection, terminal_time)
            catalogs[collection] = (MODEL_RUN, assets, {
                "catalogInventoryComplete": True, "requiredHorizonEndCovered": True,
                "requiredRowsTruncatedByAssetLimit": 0, "officialRequiredValidTimeCount": len(hours),
                "officialRequiredValidTimes": hours, "officialRequiredAssets": assets,
                "nativeTerminalAsset": terminal_asset})
        aggregate_before = copy.deepcopy(aggregate)
        sealed = producer.build_current_operational_ledger_result(aggregate, [target], reference, catalogs)
        self.assertTrue(sealed.validated)
        self.assertTrue(sealed.ledger["ready"], sealed.ledger["failureCodes"])
        self.assertEqual(sealed.ledger["failureCodes"], [])
        self.assertEqual(sealed.attestation["verifiedPairCount"], len(hours))
        self.assertEqual(aggregate, aggregate_before)
        aggregate.setdefault("diagnostics", {})["currentOperationalLedger"] = sealed.ledger
        self.assertTrue(producer.current_operational_cache_ready(aggregate, [target], reference))
        for key in ("currentGridSamplingOutcome", "currentPartOutcomeProof", "sourceAsset"):
            altered = copy.deepcopy(aggregate)
            altered["runs"]["dkss_lf"]["processedSteps"][FIRST_TIME].pop(key)
            refused = producer.build_current_operational_ledger_result(altered, [target], reference, catalogs)
            self.assertFalse(refused.ledger["ready"])
            self.assertIn("LOCALLY_SKIPPED_DKSS_ASSET", refused.ledger["failureCodes"])

        # An actually retained earlier source remains eligible only through its
        # normal immutable proof plus actual row attestation. The nonfatal code
        # itself is retained; no READY flag or missing numeric pair is invented.
        retained_document = copy.deepcopy(aggregate)
        retained_source = producer.native_component_source(
            "dkss_idw", "2025-12-31T23:00:00Z", FIRST_TIME, component="current", zone=zone,
            grid_candidate=candidate, capture=capture,
            grid_tuple={"current-u": {**candidate, "value": .4}, "current-v": {**candidate, "value": -.3}},
            spatial_selection="nearest-shared-grid-cell-no-spatial-interpolation",
            verticalLayer="depthBelowSea:1", verticalLayerRankM=1.,
            vectorSelection=producer.CURRENT_VECTOR_SELECTION,
            vectorSemanticsVersion=producer.CURRENT_VECTOR_SEMANTICS_VERSION)
        self.assertIsNotNone(retained_source)
        retained_document["zones"][zone["id"]]["hourly"][FIRST_TIME]["sources"]["current"] = retained_source
        retained_asset = producer.canonical_current_source_asset(retained_source)
        retained_outcome = producer.build_current_part_outcome_proof([], ["TEST"], registry, processing, retained_asset)
        retained_proof = producer.build_retained_current_asset_proof(
            retained_asset, processing, retained_outcome, ["TEST"], ["TEST"], registry)
        retained_before = copy.deepcopy(retained_document)
        retained_result = producer.build_current_operational_ledger_result(
            retained_document, [target], reference, catalogs, [retained_proof])
        self.assertTrue(retained_result.validated)
        self.assertTrue(retained_result.ledger["ready"], retained_result.ledger["failureCodes"])
        self.assertEqual(retained_result.ledger["failureCodes"], ["RETAINED_CURRENT_PART_TIME"])
        self.assertEqual(retained_result.attestation["verifiedPairCount"], len(hours))
        self.assertEqual(retained_document, retained_before)
        retained_document["diagnostics"]["currentOperationalLedger"] = retained_result.ledger
        self.assertTrue(producer.current_operational_cache_ready(retained_document, [target], reference))
        no_proof = producer.build_current_operational_ledger_result(retained_document, [target], reference, catalogs)
        self.assertFalse(no_proof.ledger["ready"])
        corrupted = copy.deepcopy(retained_document)
        corrupted["zones"][zone["id"]]["hourly"][FIRST_TIME]["current-u"] = None
        self.assertFalse(producer.current_operational_cache_ready(corrupted, [target], reference))
        mutated_retained = copy.deepcopy(retained_proof)
        mutated_retained["sourceAsset"]["contentSha256"] = "e" * 64
        with self.assertRaises(ValueError):
            producer.build_current_operational_ledger_result(
                retained_document, [target], reference, catalogs, [mutated_retained])

        # Execute both actual resume selectors and the genuine run-info builder.
        # No copied boolean replaces their already-qualified marine set.
        resume_blocks = [n.body for n in ast.walk(main)
            if isinstance(getattr(n, "body", None), list) and any(
                isinstance(s, ast.Assign) and any(isinstance(t, ast.Name)
                    and t.id == "previously_processed" for t in s.targets) for s in n.body)
            and any(isinstance(s, ast.Assign) and any(isinstance(t, ast.Name)
                    and t.id == "required_for_family" for t in s.targets) for s in n.body)]
        self.assertEqual(len(resume_blocks), 1)
        resume_body = resume_blocks[0]
        start = next(i for i, n in enumerate(resume_body) if isinstance(n, ast.Assign)
            and any(isinstance(t, ast.Name) and t.id == "required_for_family" for t in n.targets))
        end = next(i for i, n in enumerate(resume_body) if isinstance(n, ast.Assign)
            and any(isinstance(t, ast.Name) and t.id == "previously_traversed" for t in n.targets))
        resume_factory = next(n for n in ast.walk(main)
            if isinstance(n, ast.FunctionDef) and n.name == "new_collection_run_info")
        resume_code = compile(ast.fix_missing_locations(ast.Module(
            body=copy.deepcopy(resume_body[start:end]) + [copy.deepcopy(resume_factory)],
            type_ignores=[])), producer.__file__, "exec")

        def actual_resume(collection, steps, pair_keys=trusted, covered=frozenset({("TEST", FIRST_TIME)}),
                          required=frozenset({FIRST_TIME}), bootstrap_wam=False):
            env = dict(vars(producer), collection=collection, previous_steps=copy.deepcopy(steps),
                current_target_ids=["TEST"], required_current_valid_times=set(required),
                qualified_current_pair_source_keys=set(pair_keys), qualified_covered_current_pair_keys=set(covered),
                result=copy.deepcopy(restored), active_production_zone_ids=[zone["id"]],
                processing_signature=processing, bootstrap_operational_wam=bootstrap_wam)
            exec(resume_code, env)
            return env["previously_processed"], env["new_collection_run_info"](MODEL_RUN, 1, env["previous_steps"])

        reused_times, run_info = actual_resume("dkss_lf", reusable)
        self.assertEqual(reused_times, {FIRST_TIME})
        self.assertEqual(run_info["processedValidTimes"], [FIRST_TIME])
        self.assertEqual(run_info["processedSteps"], reusable)
        denied_times, denied_info = actual_resume("dkss_lf", reusable, pair_keys=set(), covered=set())
        self.assertEqual((denied_times, denied_info["processedValidTimes"]), (set(), []))
        for invalid_count in (-1, False, None, "0", 0.0):
            altered_step = {**step, "zonesTouched": invalid_count}
            times, info = actual_resume("dkss_lf", {FIRST_TIME: altered_step})
            self.assertEqual((times, info["processedValidTimes"]), (set(), []))
        times, info = actual_resume("dkss_lf", reusable, required={MODEL_RUN})
        self.assertEqual((times, info["processedValidTimes"]), (set(), []),
                         "Private scalar support keeps its mutation requirement")
        for collection, family, wam in (("harmonie_dini_sf", "atmosphere", False),
                                        ("wam_dw", "wave", True)):
            family = producer.COLLECTION_FAMILY[collection]
            other_step = {**step, "recognizedParameters": sorted(producer.REQUIRED_TARGETS[family]),
                          "assetTraversalComplete": True}
            times, info = actual_resume(collection, {FIRST_TIME: other_step}, bootstrap_wam=wam)
            self.assertEqual((times, info["processedValidTimes"]), (set(), []))
            if wam:
                self.assertEqual(info["assetsProofComplete"], 0)
                self.assertEqual(info["traversedValidTimes"], [])
        self.assertEqual(original, before[0])

    def test_regional_observation_is_state_bound_and_only_suppresses_regional_work(self) -> None:
        source = {
            "collection": "dkss_lf", "modelRun": MODEL_RUN, "validTime": MODEL_RUN,
            "itemId": "synthetic-lf-observation", "assetIdentitySha256": "a" * 64,
            "assetSizeBytes": 128, "acquiredAt": MODEL_RUN,
            "contentLengthBytes": 128, "contentSha256": "b" * 64,
            "itemCreatedAt": MODEL_RUN, "itemUpdatedAt": MODEL_RUN,
        }
        shadow = {"schemaVersion": 1, "retentionHours": 168,
                  "scoreImpact": False, "publicRuntime": False, "anchors": {}}
        arguments = {"processing_signature": "synthetic-parser",
                     "target_registry_sha256": "sha256:" + "c" * 64,
                     "policy": {"syntheticPolicy": 1}, "regional_part_ids": ["synthetic"]}
        receipt = producer.regional_asset_observation(shadow, source_asset=source, **arguments)
        self.assertIsNotNone(receipt)
        step = {"sourceAsset": source, "regionalObservation": receipt}
        self.assertTrue(producer.reusable_regional_asset_observation(step, shadow, **arguments))
        self.assertNotIn("anchors", receipt)
        self.assertNotIn("samples", receipt)
        changed_clock = {**shadow, "generatedAt": SECOND_TIME}
        self.assertTrue(producer.reusable_regional_asset_observation(step, changed_clock, **arguments))
        self.assertFalse(producer.reusable_regional_asset_observation(
            step, shadow, **{**arguments, "policy": {"syntheticPolicy": 2}},
        ))
        self.assertFalse(producer.reusable_regional_asset_observation(
            step, shadow, **{**arguments, "processing_signature": "new-decoder"},
        ))
        changed = copy.deepcopy(shadow)
        changed["anchors"]["REGIONAL_PROXY::synthetic"] = {"samples": []}
        self.assertFalse(producer.reusable_regional_asset_observation(step, changed, **arguments))
        changed_source = {**step, "sourceAsset": {**source, "contentSha256": "d" * 64}}
        self.assertFalse(producer.reusable_regional_asset_observation(changed_source, shadow, **arguments))
        populated = copy.deepcopy(shadow)
        sample = {"sourceAssetSha256": producer.current_source_asset_sha256(source),
                  "collection": "dkss_lf", "modelRun": MODEL_RUN, "validTime": MODEL_RUN,
                  "regionalSourceProofRef": "binding", "syntheticProfile": 1}
        populated["anchors"]["REGIONAL_PROXY::synthetic"] = {"samples": [sample]}
        populated["regionalSourceProofs"] = {
            "schemaVersion": 1, "contractId": "synthetic",
            "bindings": {"binding": {"sourceProofSha256": "proof", "syntheticBinding": 1}},
            "sources": {"proof": {"syntheticSourceProof": 1}},
        }
        populated_step = {"sourceAsset": source, "regionalObservation":
                          producer.regional_asset_observation(populated, source_asset=source, **arguments)}
        for mutation in ("sample", "binding", "source-proof", "removed-sample", "same-time-revision"):
            with self.subTest(mutation=mutation):
                altered = copy.deepcopy(populated)
                if mutation == "sample":
                    altered["anchors"]["REGIONAL_PROXY::synthetic"]["samples"][0]["syntheticProfile"] = 2
                elif mutation == "binding":
                    altered["regionalSourceProofs"]["bindings"]["binding"]["syntheticBinding"] = 2
                elif mutation == "source-proof":
                    altered["regionalSourceProofs"]["sources"]["proof"]["syntheticSourceProof"] = 2
                elif mutation == "removed-sample":
                    altered["anchors"]["REGIONAL_PROXY::synthetic"]["samples"] = []
                else:
                    altered["anchors"]["REGIONAL_PROXY::synthetic"]["samples"][0]["sourceAssetSha256"] = "sha256:" + "e" * 64
                self.assertFalse(producer.reusable_regional_asset_observation(
                    populated_step, altered, **arguments,
                ))
        regional_only = {"critical": True, "missingComponentKinds": ["current", "regionalCurrent"]}
        self.assertFalse(producer.should_skip_previously_processed_asset(
            MODEL_RUN, {MODEL_RUN}, regional_only,
        ))
        self.assertTrue(producer.should_skip_previously_processed_asset(
            MODEL_RUN, {MODEL_RUN}, regional_only, regional_observation_reusable=True,
        ))
        self.assertFalse(producer.should_skip_previously_processed_asset(
            MODEL_RUN, set(), regional_only, regional_observation_reusable=True,
        ), "A scheduler receipt cannot admit a non-reusable native step")
        self.assertFalse(producer.should_skip_previously_processed_asset(
            MODEL_RUN, {MODEL_RUN}, {"critical": True, "missingComponentKinds": ["waterLevel", "regionalCurrent"]},
            regional_observation_reusable=True,
        ), "A regional observation must not suppress a missing scalar component")

    def test_regional_replan_main_requires_actual_regional_change(self) -> None:
        import ast
        tree = ast.parse((SCRIPTS / "update-dmi-bulk.py").read_text(encoding="utf-8"))
        main = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "main")
        guarded = [node for node in ast.walk(main) if isinstance(node, ast.If)
                   and isinstance(node.test, ast.Name) and node.test.id == "regional_input_changed"]
        self.assertEqual(len(guarded), 1)
        self.assertTrue(any(isinstance(node, ast.Call) and isinstance(node.func, ast.Name)
                            and node.func.id == "planning_regional_covered_pairs"
                            for node in ast.walk(guarded[0])))
        finalizer = next(node for node in ast.walk(main) if isinstance(node, ast.FunctionDef)
                         and node.name == "preserve_operational_regional_source")
        called = [node.func.id for node in ast.walk(finalizer)
                  if isinstance(node, ast.Call) and isinstance(node.func, ast.Name)]
        self.assertEqual(called.count("regional_asset_observation"), 2)
        self.assertIn("capture_regional_source_proof", called)

    def test_native_phase_and_real_main_finalizer_limit_regional_work(self) -> None:
        import ast
        import textwrap
        # A model run may start on any UTC hour; cadence is relative to it.
        shifted_run = "2026-01-01T05:00:00Z"
        for valid, expected in (("2026-01-01T05:00:00Z", True),
                                ("2026-01-01T08:00:00Z", True),
                                ("2026-01-01T06:00:00Z", False),
                                ("2026-01-01T02:00:00Z", False),
                                ("2026-01-06T05:00:00Z", True),
                                ("2026-01-06T08:00:00Z", False)):
            self.assertEqual(producer.regional_lf_is_native_source_time(shifted_run, valid), expected)
        tree = ast.parse((SCRIPTS / "update-dmi-bulk.py").read_text(encoding="utf-8"))
        main = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "main")
        finalizer = next(node for node in ast.walk(main) if isinstance(node, ast.FunctionDef)
                         and node.name == "preserve_operational_regional_source")
        # Execute the actual nested production hook, including its nonlocal flag.
        wrapper = ("def exercise():\n    regional_input_changed = False\n"
                   + textwrap.indent(ast.unparse(finalizer), "    ")
                   + "\n    preserve_operational_regional_source(shadow_stage)\n"
                   + "    return regional_input_changed\n")
        for valid, after, invalid, expected_change, expected_receipt in (
                (FIRST_TIME, {"state": "same"}, 0, False, False),
                (MODEL_RUN, {"state": "same"}, 0, False, True),
                (MODEL_RUN, {"state": "changed"}, 0, True, True),
                (MODEL_RUN, {"state": "changed"}, 1, True, False)):
            with self.subTest(valid=valid, after=after, invalid=invalid):
                observation = Mock(side_effect=[{"state": "same"}, after])
                capture = Mock(return_value={"invalidSamples": invalid, "blockedIndex": 0})
                validated = {"partOutcomeProof": {"synthetic": "validated"}}
                namespace = {**producer.__dict__,
                             "collection": "dkss_lf", "regional_proxy_configuration_status": "CONFIGURED",
                             "asset_model_run": MODEL_RUN, "asset": {"valid": valid},
                             "step_source_asset": {}, "processing_signature": "synthetic-parser",
                             "current_target_registry_sha256": "synthetic-targets",
                             "regional_proxy_policy": {}, "regional_target_part_ids": ["synthetic"],
                             "current_shadow": {"synthetic": "old"}, "shadow_stage": {"synthetic": "new"},
                             "coastal_part_targets": [], "validated_current_stage": validated,
                             "regional_asset_observation": observation, "capture_regional_source_proof": capture}
                exec(compile(wrapper, "<production-regional-finalizer>", "exec"), namespace)
                self.assertEqual(namespace["exercise"](), expected_change)
                self.assertEqual("regionalObservation" in validated, expected_receipt)
                if valid == FIRST_TIME:
                    observation.assert_not_called()
                    capture.assert_not_called()
                else:
                    self.assertEqual(observation.call_count, 2)
                    capture.assert_called_once()
                    self.assertIs(capture.call_args.kwargs["previous_shadow"], namespace["current_shadow"])

    def test_supervised_identity_ignores_query_rotation_but_binds_revision(self) -> None:
        asset = {
            "valid": FIRST_TIME,
            "id": "synthetic-stac-item",
            "href": (
                "https://opendata.dmi.dk/file/synthetic.grib"
                "?token=must-not-leak"
            ),
            "size": 1024,
            "itemCreatedAt": MODEL_RUN,
            "itemUpdatedAt": None,
        }
        original = producer.supervised_asset_identity(
            COLLECTION,
            MODEL_RUN,
            asset,
        )
        rotated_query = producer.supervised_asset_identity(
            COLLECTION,
            MODEL_RUN,
            {
                **asset,
                "href": (
                    "https://opendata.dmi.dk/file/synthetic.grib"
                    "?token=rotated-secret#fragment"
                ),
            },
        )
        self.assertEqual(rotated_query, original)
        self.assertNotIn("token", json.dumps(original))
        self.assertNotIn("secret", json.dumps(original))

        changed_revision = producer.supervised_asset_identity(
            COLLECTION,
            MODEL_RUN,
            {**asset, "size": 2048},
        )
        self.assertEqual(
            changed_revision["assetIdentitySha256"],
            original["assetIdentitySha256"],
        )
        self.assertNotEqual(
            changed_revision["assetRevisionSha256"],
            original["assetRevisionSha256"],
        )

        changed_path = producer.supervised_asset_identity(
            COLLECTION,
            MODEL_RUN,
            {
                **asset,
                "href": "https://opendata.dmi.dk/file/replaced.grib",
            },
        )
        self.assertNotEqual(
            changed_path["assetIdentitySha256"],
            original["assetIdentitySha256"],
        )
        self.assertNotEqual(
            changed_path["assetRevisionSha256"],
            original["assetRevisionSha256"],
        )

        encoded = json.dumps([original], sort_keys=True, separators=(",", ":"))
        with patch.dict(
            producer.os.environ,
            {"DMI_BULK_SUPERVISOR_SKIPPED_ASSETS": encoded},
        ):
            parsed = producer.supervised_skipped_asset_identities()
        self.assertEqual(
            parsed,
            {json.dumps(original, sort_keys=True, separators=(",", ":"))},
        )

        with (
            patch.dict(
                producer.os.environ,
                {"DMI_BULK_SUPERVISOR_SKIPPED_ASSETS": json.dumps(
                    [original, original]
                )},
            ),
            self.assertRaisesRegex(ValueError, "duplicates"),
        ):
            producer.supervised_skipped_asset_identities()

    def run_failed_asset(self, mode: str) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        before = copy.deepcopy((result, private, diagnostics, shadow, outcomes))

        def assert_rollback_precedes_flush() -> None:
            self.assertEqual(
                (result, private, diagnostics, shadow, outcomes),
                before,
            )

        failure_flush = Mock(side_effect=assert_rollback_precedes_flush)

        def fake_process(*args, **kwargs):
            outcome = mutate_stages(*args, **kwargs)
            if mode == "exception":
                raise RuntimeError("synthetic asset failure")
            if mode == "interrupted":
                return outcome[0], outcome[1], True, outcome[3], outcome[4]
            return outcome

        call = lambda: producer.process_grib_transactionally(
            synthetic_grib(self),
            COLLECTION,
            MODEL_RUN,
            FIRST_TIME,
            zones(),
            result,
            diagnostics,
            shadow,
            private,
            outcomes,
            failure_flush=failure_flush,
            stage_validator=(
                (lambda *_args: False) if mode == "validator" else None
            ),
            validation_error="synthetic stage rejected",
        )

        with patch.object(producer, "process_grib", side_effect=fake_process):
            if mode == "interrupted":
                self.assertEqual(call(), (set(), set(), True, 0, 0))
            else:
                expected = (
                    "synthetic asset failure"
                    if mode == "exception"
                    else "synthetic stage rejected"
                )
                with self.assertRaisesRegex(RuntimeError, expected):
                    call()

        self.assertEqual((result, private, diagnostics, shadow, outcomes), before)
        failure_flush.assert_called_once_with()

    def test_interrupted_asset_rolls_back_every_staged_surface(self) -> None:
        self.run_failed_asset("interrupted")

    def test_exception_asset_rolls_back_every_staged_surface(self) -> None:
        self.run_failed_asset("exception")

    def test_validator_rejection_rolls_back_every_staged_surface(self) -> None:
        self.run_failed_asset("validator")

    def test_current_provenance_rejection_rolls_back_every_staged_surface(
        self,
    ) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        before = copy.deepcopy((result, private, diagnostics, shadow, outcomes))
        failure_flush = Mock()
        with patch.object(producer, "process_grib", side_effect=mutate_stages):
            with self.assertRaisesRegex(RuntimeError, "current proof rejected"):
                producer.process_grib_transactionally(
                    synthetic_grib(self),
                    COLLECTION,
                    MODEL_RUN,
                    FIRST_TIME,
                    zones(),
                    result,
                    diagnostics,
                    shadow,
                    private,
                    outcomes,
                    failure_flush=failure_flush,
                    current_stage_validator=lambda *_args: False,
                    validation_error="current proof rejected",
                )
        self.assertEqual((result, private, diagnostics, shadow, outcomes), before)
        failure_flush.assert_called_once_with()

    def test_current_stage_reason_is_bounded_and_guard_specific(self) -> None:
        guard_error = RuntimeError(
            producer.OPERATIONAL_CURRENT_STAGE_VALIDATION_ERROR
        )
        for code in producer.OPERATIONAL_CURRENT_STAGE_REJECTION_CODES:
            with self.subTest(code=code):
                self.assertRegex(code, r"^[A-Z][A-Z0-9_]{2,55}$")
                self.assertEqual(
                    producer.operational_current_stage_failure_code(
                        COLLECTION, guard_error, code,
                    ),
                    code,
                )
        for collection, error, rejected in (
            (COLLECTION, guard_error, "PRIVATE_TARGET_ID"),
            ("wam_nsb", guard_error, "DKSS_STAGE_NO_TOUCHED_ZONES"),
            (COLLECTION, RuntimeError("other parser failure"),
             "DKSS_STAGE_NO_TOUCHED_ZONES"),
        ):
            with self.subTest(collection=collection, error=str(error)):
                self.assertEqual(
                    producer.operational_current_stage_failure_code(
                        collection, error, rejected,
                    ),
                    producer.collection_failure_code(error),
                )

    def test_absent_research_target_stays_absent_after_success(self) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        self.assertNotIn(RESEARCH_ID, result["zones"])

        def successful_process(
            _path,
            _collection,
            _model_run,
            _valid_time,
            _zones,
            staged_result,
            _diagnostics,
            _staged_shadow,
            _staged_private,
            _staged_outcomes,
            *,
            _owned_read,
            allowed_parameters=None,
        ):
            del allowed_parameters, _owned_read
            self.assertNotIn(RESEARCH_ID, staged_result["zones"])
            return {"synthetic-field"}, {PUBLIC_ID}, False, 1, 1

        with patch.object(producer, "process_grib", side_effect=successful_process):
            outcome = producer.process_grib_transactionally(
                synthetic_grib(self), COLLECTION, MODEL_RUN, FIRST_TIME,
                zones(), result, diagnostics, shadow, private, outcomes,
            )

        self.assertFalse(outcome[2])
        self.assertNotIn(RESEARCH_ID, result["zones"])

    def test_regional_proof_finalize_failure_cannot_escape_shadow_stage(self) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        shadow["regionalSourceProofs"] = {"sources": {"synthetic": {"version": 1}}}
        before = copy.deepcopy((result, private, diagnostics, shadow, outcomes))
        failure_flush = Mock()

        def finalize(staged_shadow):
            staged_shadow["regionalSourceProofs"]["sources"]["synthetic"]["version"] = 2
            self.assertEqual(shadow, before[3])
            raise RuntimeError("synthetic regional proof failure")

        with patch.object(producer, "process_grib", side_effect=mutate_stages):
            with self.assertRaisesRegex(RuntimeError, "synthetic regional proof failure"):
                producer.process_grib_transactionally(
                    synthetic_grib(self), COLLECTION, MODEL_RUN, FIRST_TIME,
                    zones(), result, diagnostics, shadow, private, outcomes,
                    finalize_shadow_stage=finalize, failure_flush=failure_flush,
                )
        self.assertEqual((result, private, diagnostics, shadow, outcomes), before)
        failure_flush.assert_called_once_with()

    def test_regional_proof_finalize_runs_after_both_validators_before_commit(self) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        shadow["regionalSourceProofs"] = {"sources": {"synthetic": {"version": 1}}}
        before_shadow = copy.deepcopy(shadow)
        order = []

        def validate_wave(*_args):
            order.append("wave")
            return True

        def validate_current(*_args):
            order.append("current")
            return True

        def finalize(staged_shadow):
            self.assertEqual(order, ["wave", "current"])
            self.assertEqual(shadow, before_shadow)
            staged_shadow["regionalSourceProofs"]["sources"]["synthetic"]["version"] = 2
            order.append("regional-proof")

        with patch.object(producer, "process_grib", side_effect=mutate_stages):
            producer.process_grib_transactionally(
                synthetic_grib(self), COLLECTION, MODEL_RUN, FIRST_TIME,
                zones(), result, diagnostics, shadow, private, outcomes,
                stage_validator=validate_wave, current_stage_validator=validate_current,
                finalize_shadow_stage=finalize,
            )
        self.assertEqual(order, ["wave", "current", "regional-proof"])
        self.assertEqual(shadow["regionalSourceProofs"]["sources"]["synthetic"]["version"], 2)

    def test_successful_asset_commits_every_staged_surface(self) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        unrelated_shadow = copy.deepcopy(shadow["unrelated"])

        with patch.object(producer, "process_grib", side_effect=mutate_stages):
            outcome = producer.process_grib_transactionally(
                synthetic_grib(self),
                COLLECTION,
                MODEL_RUN,
                FIRST_TIME,
                zones(),
                result,
                diagnostics,
                shadow,
                private,
                outcomes,
            )

        self.assertEqual(
            outcome,
            ({"synthetic-field"}, {PUBLIC_ID}, False, 4, 5),
        )
        self.assertEqual(
            result["zones"][PUBLIC_ID]["hourly"][FIRST_TIME]["sample"],
            "mutated",
        )
        self.assertEqual(
            result["zones"][PUBLIC_ID]["gridPoints"]["sample"]["identity"],
            "mutated",
        )
        self.assertEqual(
            private["zones"][PRIVATE_ID]["hourly"][FIRST_TIME]["sample"],
            "mutated-private",
        )
        self.assertEqual(diagnostics["nested"]["events"], ["before", "mutated"])
        self.assertEqual(shadow["anchors"][RESEARCH_ID]["events"][-1], "mutated")
        self.assertEqual(shadow["coverageAudits"][RESEARCH_ID]["count"], 2)
        self.assertEqual(shadow["unrelated"], unrelated_shadow)
        self.assertEqual(outcomes, {"complete": True})

    def test_locked_reference_passes_unchanged_to_asset_parser(self) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        def parse(*args, **kwargs):
            self.assertEqual(kwargs.pop("locked_operational_reference"), MODEL_RUN)
            return mutate_stages(*args, **kwargs)
        with patch.object(producer, "process_grib", side_effect=parse):
            producer.process_grib_transactionally(
                synthetic_grib(self), COLLECTION, MODEL_RUN, FIRST_TIME,
                zones(), result, diagnostics, shadow, private, outcomes,
                locked_operational_reference=MODEL_RUN,
            )

    def test_missing_zone_maps_are_normalized_before_successful_parse(self) -> None:
        result = {
            "zones": {
                PUBLIC_ID: {
                    "hourly": {
                        FIRST_TIME: {"time": FIRST_TIME, "sample": "before"},
                    },
                },
            },
        }
        diagnostics: dict = {}

        def process_incomplete_zone(
            _path,
            _collection,
            _model_run,
            valid_time,
            _zones,
            staged_result,
            _diagnostics,
            _staged_shadow,
            _staged_private,
            _staged_outcomes,
            *,
            _owned_read,
            allowed_parameters=None,
        ):
            del allowed_parameters, _owned_read
            point = staged_result["zones"][PUBLIC_ID]
            point["gridPoints"]["synthetic"] = {"identity": "committed"}
            point["collections"]["synthetic"] = COLLECTION
            point["marineSelection"]["collection"] = COLLECTION
            point["hourly"][valid_time]["sample"] = "committed"
            return {"synthetic-field"}, {PUBLIC_ID}, False, 1, 1

        with patch.object(
            producer,
            "process_grib",
            side_effect=process_incomplete_zone,
        ):
            producer.process_grib_transactionally(
                synthetic_grib(self),
                COLLECTION,
                MODEL_RUN,
                FIRST_TIME,
                [{"id": PUBLIC_ID}],
                result,
                diagnostics,
            )

        point = result["zones"][PUBLIC_ID]
        self.assertEqual(point["gridPoints"]["synthetic"]["identity"], "committed")
        self.assertEqual(point["collections"]["synthetic"], COLLECTION)
        self.assertEqual(point["marineSelection"]["collection"], COLLECTION)

    def test_staged_multihour_mutation_is_rolled_back_after_interruption(
        self,
    ) -> None:
        result, private, diagnostics, shadow, outcomes = durable_documents()
        point = result["zones"][PUBLIC_ID]
        point["marineSelection"] = {
            "collection": "dkss_lf",
            "score": 1_000.0,
        }
        for hour in point["hourly"].values():
            hour["sea-mean-deviation"] = 1.0
            hour["sources"] = {
                "waterLevel": {"synthetic": {"identity": "before"}},
            }
        before = copy.deepcopy((result, private, diagnostics, shadow, outcomes))

        def mutate_staged_hours_then_interrupt(
            _path,
            collection,
            _model_run,
            _valid_time,
            _zones,
            staged_result,
            _diagnostics,
            _staged_shadow,
            _staged_private,
            _staged_outcomes,
            *,
            _owned_read,
            allowed_parameters=None,
        ):
            del allowed_parameters, _owned_read
            staged_point = staged_result["zones"][PUBLIC_ID]
            if isinstance(staged_point, producer.AssetStagedZone):
                staged_point.detach_all_hourly_rows()
            staged_point["marineSelection"] = {"collection": collection, "score": 0.0}
            for hour in staged_point["hourly"].values():
                hour.pop("sea-mean-deviation", None)
                hour["sources"].pop("waterLevel", None)
            return {"synthetic-field"}, {PUBLIC_ID}, True, 1, 1

        failure_flush = Mock(
            side_effect=lambda: self.assertEqual(
                (result, private, diagnostics, shadow, outcomes),
                before,
            ),
        )
        with patch.object(
            producer,
            "process_grib",
            side_effect=mutate_staged_hours_then_interrupt,
        ):
            outcome = producer.process_grib_transactionally(
                synthetic_grib(self),
                COLLECTION,
                MODEL_RUN,
                FIRST_TIME,
                zones(),
                result,
                diagnostics,
                shadow,
                private,
                outcomes,
                failure_flush=failure_flush,
            )

        self.assertEqual(outcome, (set(), set(), True, 0, 0))
        self.assertEqual((result, private, diagnostics, shadow, outcomes), before)
        failure_flush.assert_called_once_with()


class CheckpointTests(unittest.TestCase):
    def test_verified_candidate_progress_survives_older_active_donor(self) -> None:
        signature = "synthetic-signature"
        active = {
            "schemaVersion": 2, "generatedAt": MODEL_RUN,
            "zoneRegistrySignature": signature,
            "zones": {PUBLIC_ID: {"hourly": {}, "gridPoints": {}, "collections": {}}},
            "runs": {"dkss_lf": {"referenceTime": MODEL_RUN, "processedSteps": {}}},
            "collectionState": {}, "diagnostics": {},
        }
        candidate = copy.deepcopy(active)
        candidate["checkpointedAt"] = SECOND_TIME
        candidate["runs"]["dkss_lf"]["processedSteps"][FIRST_TIME] = {"status": "complete"}
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "candidate.json"
            fallback = Path(directory) / "active.json"
            output.write_text(json.dumps(candidate), "utf-8")
            fallback.write_text(json.dumps(active), "utf-8")
            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(producer, "DEPLOYED_FALLBACK_PATH", fallback),
                patch.object(producer, "PREFER_OUTPUT_CACHE", True),
                patch.object(producer, "_strict_current_donor_ready", return_value=True),
            ):
                restored = producer.load_previous(signature, coastal_part_targets=[],
                                                  production_reference=Mock())
        self.assertEqual(restored["checkpointedAt"], SECOND_TIME)
        self.assertIn(FIRST_TIME, restored["runs"]["dkss_lf"]["processedSteps"])

    def test_migration_shadow_is_durable_before_recovery_bulk_write(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            shadow_path = Path(directory) / "regional-shadow.json"
            shadow = {"schemaVersion": 1, "anchors": {},
                      "regionalSourceProofs": {"synthetic": "original-proof"}}
            previous = {"schemaVersion": 2, "zones": {}}
            pending = {"pending": True}
            def write_bulk(value):
                self.assertEqual(value, previous)
                self.assertEqual(json.loads(shadow_path.read_text("utf-8")), shadow)
            with patch.object(producer, "CURRENT_FIELD_SHADOW_PATH", shadow_path), \
                 patch.object(producer, "atomic_write_bulk_cache", side_effect=write_bulk) as bulk:
                producer.persist_regional_shadow_before_recovery(shadow, previous, pending)
                bulk.assert_called_once_with(previous)
            self.assertEqual(pending, {})

    def test_failed_migration_shadow_save_preserves_original_bulk_proof(self) -> None:
        pending = {"pending": True}
        with patch.object(producer, "save_current_field_shadow", side_effect=OSError("synthetic save failure")), \
             patch.object(producer, "atomic_write_bulk_cache") as bulk:
            with self.assertRaisesRegex(OSError, "synthetic save failure"):
                producer.persist_regional_shadow_before_recovery({}, {}, pending)
            bulk.assert_not_called()
        self.assertEqual(pending, {"pending": True})

    def test_structurally_invalid_preferred_candidate_is_quarantined_and_recovered(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "candidate.json"
            fallback = Path(directory) / "active.json"
            invalid = {
                "schemaVersion": 2,
                "zoneRegistrySignature": "synthetic-signature",
                "zones": "broken",
            }
            active = {
                "schemaVersion": 2,
                "generatedAt": MODEL_RUN,
                "zoneRegistrySignature": "synthetic-signature",
                "zones": {
                    PUBLIC_ID: {
                        "hourly": {},
                        "gridPoints": {},
                        "collections": {},
                    },
                },
                "runs": {},
                "collectionState": {},
                "diagnostics": {},
            }
            invalid_bytes = json.dumps(invalid, sort_keys=True).encode("utf-8")
            output.write_bytes(invalid_bytes)
            fallback.write_text(json.dumps(active), "utf-8")

            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(producer, "DEPLOYED_FALLBACK_PATH", fallback),
                patch.object(producer, "PREFER_OUTPUT_CACHE", True),
                patch.object(
                    producer, "_strict_current_donor_ready", return_value=True,
                ) as strict_ready,
            ):
                recovered = producer.load_previous(
                    "synthetic-signature",
                    coastal_part_targets=[],
                    production_reference=Mock(),
                )

            self.assertEqual(recovered, active)
            strict_ready.assert_called_once()
            self.assertEqual(producer.load_bulk_document(output), active)
            quarantines = list(Path(directory).glob("candidate.json.invalid-*"))
            self.assertEqual(len(quarantines), 1)
            self.assertEqual(quarantines[0].read_bytes(), invalid_bytes)

    def test_nested_precheckpoint_shape_poisons_are_quarantined(self) -> None:
        def valid_document() -> dict:
            return {
                "schemaVersion": 2,
                "generatedAt": MODEL_RUN,
                "zoneRegistrySignature": "synthetic-signature",
                "privateReplayRetentionHours": 54,
                "zones": {
                    PUBLIC_ID: {
                        "hourly": {}, "gridPoints": {}, "collections": {},
                    },
                },
                "runs": {},
                "collectionState": {},
                "diagnostics": {
                    "errors": [],
                    "zoneCount": 1,
                    "componentHorizonCoverage": {
                        "wind": {"zonesWith96Hours": 1},
                        "marine": {"zonesWith96Hours": 1},
                    },
                    "persistentFieldInventory": {},
                },
            }

        poisons = {
            "errors-container": lambda document: document["diagnostics"].update(errors="x"),
            "errors-row": lambda document: document["diagnostics"].update(errors=["x"]),
            "horizon-container": lambda document: document["diagnostics"].update(
                componentHorizonCoverage="x"
            ),
            "horizon-family": lambda document: document["diagnostics"][
                "componentHorizonCoverage"
            ].update(wind="x"),
            "horizon-count": lambda document: document["diagnostics"][
                "componentHorizonCoverage"
            ]["wind"].update(zonesWith96Hours="x"),
            "zone-count": lambda document: document["diagnostics"].update(zoneCount="x"),
            "inventory": lambda document: document["diagnostics"].update(
                persistentFieldInventory="x"
            ),
            "retention": lambda document: document.update(privateReplayRetentionHours="x"),
        }
        for label, poison in poisons.items():
            with self.subTest(label=label), tempfile.TemporaryDirectory() as directory:
                output = Path(directory) / "candidate.json"
                fallback = Path(directory) / "active.json"
                candidate = valid_document()
                poison(candidate)
                active = valid_document()
                candidate_bytes = json.dumps(candidate, sort_keys=True).encode("utf-8")
                output.write_bytes(candidate_bytes)
                fallback.write_text(json.dumps(active), "utf-8")
                with (
                    patch.object(producer, "OUTPUT_PATH", output),
                    patch.object(producer, "DEPLOYED_FALLBACK_PATH", fallback),
                    patch.object(
                        producer, "_strict_current_donor_ready", return_value=True,
                    ),
                ):
                    recovered = producer.load_previous(
                        "synthetic-signature",
                        coastal_part_targets=[],
                        production_reference=Mock(),
                    )
                self.assertEqual(recovered, active)
                quarantines = list(Path(directory).glob("candidate.json.invalid-*"))
                self.assertEqual(len(quarantines), 1)
                self.assertEqual(quarantines[0].read_bytes(), candidate_bytes)

    def test_quarantined_candidate_without_strict_ready_active_stops(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "candidate.json"
            fallback = Path(directory) / "active.json"
            output.write_text(json.dumps({"zones": "broken"}), "utf-8")
            fallback.write_text(json.dumps({
                "schemaVersion": 2,
                "zoneRegistrySignature": "synthetic-signature",
                "zones": {PUBLIC_ID: {"hourly": {}, "gridPoints": {}, "collections": {}}},
                "diagnostics": {},
            }), "utf-8")
            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(producer, "DEPLOYED_FALLBACK_PATH", fallback),
                patch.object(
                    producer, "_strict_current_donor_ready", return_value=False,
                ),
                self.assertRaisesRegex(RuntimeError, "strict READY active recovery donor"),
            ):
                producer.load_previous(
                    "synthetic-signature",
                    coastal_part_targets=[],
                    production_reference=Mock(),
                )
            self.assertFalse(output.exists())
            self.assertEqual(len(list(Path(directory).glob("candidate.json.invalid-*"))), 1)

    def test_progress_checkpoint_is_compact_atomic_and_light(self) -> None:
        result = {
            "generatedAt": MODEL_RUN,
            "zones": {PUBLIC_ID: {"hourly": {}}},
            "diagnostics": {"sentinel": "unchanged"},
        }
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "checkpoint.json"
            stable_payload = '{"stable":true}\n'
            output.write_text(stable_payload, "utf-8")
            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(
                    producer,
                    "clean_and_summarize",
                    side_effect=AssertionError("full clean must not run"),
                ),
                patch.object(
                    producer,
                    "build_ocean_diagnostics",
                    side_effect=AssertionError("ocean diagnostics must not run"),
                ),
                patch.object(
                    producer,
                    "write_ocean_diagnostics",
                    side_effect=AssertionError("ocean diagnostics must not run"),
                ),
            ):
                with (
                    patch.object(
                        Path,
                        "replace",
                        side_effect=OSError("synthetic replace failure"),
                    ),
                    self.assertRaisesRegex(OSError, "synthetic replace failure"),
                ):
                    producer.write_checkpoint(
                        result,
                        {PUBLIC_ID},
                        {"bytes": 0},
                    )
                self.assertEqual(output.read_text("utf-8"), stable_payload)
                producer.write_checkpoint(result, {PUBLIC_ID}, {"bytes": 0})

            serialized = output.read_text("utf-8")
            persisted = producer.load_bulk_document(output)
            self.assertEqual(serialized.count("\n"), 1)
            self.assertFalse(output.with_suffix(".json.tmp").exists())
            self.assertEqual(persisted["refreshStatus"], "partial")
            self.assertEqual(persisted["diagnostics"]["sentinel"], "unchanged")
            self.assertEqual(
                persisted["diagnostics"]["progressCheckpoint"],
                {"schemaVersion": 1, "validation": "pending-finalization"},
            )

            with patch.object(producer, "OUTPUT_PATH", output):
                logical = {"zones": {}, "outer": {"inner": 1}}
                raw_bytes = producer.atomic_write_bulk_cache(logical)
            self.assertEqual(producer.load_bulk_document(output), logical)
            self.assertEqual(raw_bytes, output.stat().st_size)

    def test_shared_controller_flushes_committed_assets_and_sidecars_once(self) -> None:
        result = {"diagnostics": {}, "zones": {}}
        checkpoint_calls: list[str] = []
        sidecar_flush = Mock()

        def record_checkpoint(*_args, **_kwargs):
            checkpoint_calls.append("bulk")
            if len(checkpoint_calls) == 1:
                raise OSError("synthetic checkpoint failure")

        with (
            patch.object(producer, "CHECKPOINT_MAX_ASSETS", 2),
            patch.object(producer, "CHECKPOINT_MAX_SECONDS", 10_000),
            patch.object(producer, "write_checkpoint", side_effect=record_checkpoint),
        ):
            controller = producer.ProgressCheckpointController(
                result, set(), {"bytes": 0}, sidecar_flush,
            )
            controller.mark_sidecars_dirty()
            self.assertFalse(controller.note_committed_asset(seconds=1.0))
            with self.assertRaisesRegex(OSError, "synthetic checkpoint failure"):
                controller.note_committed_asset(seconds=2.0)
            self.assertTrue(controller.bulk_dirty)
            self.assertTrue(controller.sidecars_dirty)
            self.assertEqual(controller.committed_assets_since_write, 2)
            sidecar_flush.assert_not_called()

            self.assertTrue(controller.flush_if_due(force=True))
            self.assertEqual(checkpoint_calls, ["bulk", "bulk"])
            sidecar_flush.assert_called_once_with()
            self.assertEqual(controller.committed_assets_since_write, 0)

            controller.mark_bulk_dirty()
            self.assertTrue(controller.flush_if_due(force=True))
            self.assertEqual(checkpoint_calls, ["bulk", "bulk", "bulk"])
            self.assertFalse(controller.flush_if_due(force=True))
            self.assertEqual(checkpoint_calls, ["bulk", "bulk", "bulk"])

    def test_checkpoint_prepare_seals_before_write_and_failure_preserves_last(
        self,
    ) -> None:
        result = {"diagnostics": {}, "zones": {}}
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "checkpoint.json"
            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(producer, "CHECKPOINT_MAX_ASSETS", 1),
                patch.object(producer, "CHECKPOINT_MAX_SECONDS", 10_000),
            ):
                def seal() -> None:
                    result["diagnostics"]["sealed"] = True

                controller = producer.ProgressCheckpointController(
                    result,
                    set(),
                    {"bytes": 0},
                    prepare_bulk_checkpoint=seal,
                )
                self.assertTrue(controller.note_committed_asset(seconds=1.0))
                persisted = output.read_bytes()
                self.assertTrue(
                    producer.load_bulk_document(output)["diagnostics"]["sealed"]
                )

                failing = producer.ProgressCheckpointController(
                    result,
                    set(),
                    {"bytes": 0},
                    prepare_bulk_checkpoint=lambda: (_ for _ in ()).throw(
                        ValueError("synthetic ledger invalid")
                    ),
                )
                failing.mark_bulk_dirty()
                with self.assertRaisesRegex(ValueError, "ledger invalid"):
                    failing.flush_if_due(force=True)
                self.assertEqual(output.read_bytes(), persisted)
                self.assertTrue(failing.bulk_dirty)

    def test_resume_from_progress_checkpoint_matches_uninterrupted_assets(self) -> None:
        def empty_result() -> dict:
            return {
                "schemaVersion": 2,
                "generatedAt": MODEL_RUN,
                "zoneRegistrySignature": "synthetic-signature",
                "zones": {
                    PUBLIC_ID: {
                        "hourly": {},
                        "gridPoints": {},
                        "collections": {},
                    },
                },
                "diagnostics": {},
                "runs": {
                    COLLECTION: {
                        "assetsProcessed": 0,
                        "processedValidTimes": [],
                        "processedSteps": {},
                    },
                },
                "collectionState": {
                    COLLECTION: {
                        "referenceTime": MODEL_RUN,
                        "committedValidTimes": [],
                    },
                },
            }

        def deterministic_process(
            _path,
            _collection,
            _model_run,
            valid_time,
            _zones,
            staged_result,
            _diagnostics,
            _staged_shadow,
            _staged_private,
            _staged_outcomes,
            *,
            _owned_read,
            allowed_parameters=None,
        ):
            del allowed_parameters, _owned_read
            point = staged_result["zones"][PUBLIC_ID]
            point["hourly"][valid_time] = {
                "time": valid_time,
                "sample": f"committed-{valid_time}",
            }
            point["gridPoints"]["sample"] = {"latest": valid_time}
            return {"synthetic-field"}, {PUBLIC_ID}, False, 1, 1

        def apply_asset(document: dict, valid_time: str) -> None:
            outcome = producer.process_grib_transactionally(
                synthetic_grib(self), COLLECTION, MODEL_RUN, valid_time,
                [{"id": PUBLIC_ID}], document, document["diagnostics"],
            )
            run = document["runs"][COLLECTION]
            run["processedSteps"][valid_time] = {
                "complete": True,
                "recognizedParameters": sorted(outcome[0]),
                "zonesTouched": len(outcome[1]),
            }
            run["processedValidTimes"] = sorted(run["processedSteps"])
            run["assetsProcessed"] = len(run["processedValidTimes"])
            document["collectionState"][COLLECTION]["committedValidTimes"] = list(
                run["processedValidTimes"],
            )

        uninterrupted = empty_result()
        with patch.object(producer, "process_grib", side_effect=deterministic_process):
            apply_asset(uninterrupted, FIRST_TIME)
            apply_asset(uninterrupted, SECOND_TIME)

        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "checkpoint.json"
            resumable = empty_result()
            with (
                patch.object(producer, "OUTPUT_PATH", output),
                patch.object(
                    producer,
                    "DEPLOYED_FALLBACK_PATH",
                    Path(directory) / "missing-fallback.json",
                ),
                patch.object(producer, "CHECKPOINT_MAX_ASSETS", 1),
                patch.object(producer, "CHECKPOINT_MAX_SECONDS", 10_000),
                patch.object(producer, "process_grib", side_effect=deterministic_process),
            ):
                apply_asset(resumable, FIRST_TIME)
                first_controller = producer.ProgressCheckpointController(
                    resumable, {PUBLIC_ID}, {"bytes": 0},
                )
                self.assertTrue(first_controller.note_committed_asset(seconds=1.0))
                resumed = producer.load_previous("synthetic-signature")
                self.assertEqual(
                    resumed["diagnostics"]["progressCheckpoint"]["validation"],
                    "pending-finalization",
                )
                loaded = resumed
                resumed = empty_result()
                resumed["runs"] = {}
                resumed["collectionState"] = copy.deepcopy(
                    loaded["collectionState"],
                )
                producer.merge_previous(
                    resumed,
                    loaded,
                    allowed_zone_ids={PUBLIC_ID},
                )
                self.assertIn(
                    FIRST_TIME,
                    resumed["runs"][COLLECTION]["processedSteps"],
                )
                apply_asset(resumed, SECOND_TIME)
                second_controller = producer.ProgressCheckpointController(
                    resumed, {PUBLIC_ID}, {"bytes": 0},
                )
                self.assertTrue(second_controller.note_committed_asset(seconds=1.0))
                persisted_resume = producer.load_bulk_document(output)

        for key in ("zones", "runs", "collectionState"):
            with self.subTest(surface=key):
                self.assertEqual(persisted_resume[key], uninterrupted[key])

    def test_partial_collection_without_strict_anchor_is_never_ready(self) -> None:
        diagnostics = {
            "collectionsAttempted": [COLLECTION],
            "collectionsPartial": [COLLECTION],
            "stacByCollection": {COLLECTION: {}},
            "errors": [],
            "currentOperationalLedger": {},
        }
        self.assertTrue(producer.producer_success_blocked(False, False, False))
        terminal = producer.producer_terminal_code(
            strict_current_anchor_available=False,
            wave_bootstrap_requested=False,
            bootstrap_complete=False,
            productive=True,
            diagnostics=diagnostics,
        )
        self.assertNotEqual(terminal, "DMI_READY")

    def test_oneoff_finalized_incomplete_exit_is_opt_in_and_not_finalize_only(self) -> None:
        for protocol, finalize_only, expected in [
            (False, False, 2),
            (True, True, 2),
            (True, False, producer.ONEOFF_FINALIZED_INCOMPLETE_EXIT_CODE),
        ]:
            with (
                patch.object(producer, "ONEOFF_CONTINUATION_PROTOCOL", protocol),
                patch.object(producer, "FINALIZE_ONLY", finalize_only),
            ):
                self.assertEqual(producer.producer_process_exit_code(
                    producer_success_is_blocked=True,
                    producer_productive=True,
                ), expected)
        with patch.object(producer, "ONEOFF_CONTINUATION_PROTOCOL", True):
            self.assertEqual(producer.producer_process_exit_code(
                producer_success_is_blocked=False,
                producer_productive=True,
            ), 0)
            self.assertEqual(producer.producer_process_exit_code(
                producer_success_is_blocked=False,
                producer_productive=False,
            ), 2)

    def test_per_invocation_asset_counter_ignores_historical_runs(self) -> None:
        result = {
            "runs": {COLLECTION: {"assetsProcessed": 999}},
            "diagnostics": {"assetsProcessedThisInvocation": 0},
        }
        producer.note_asset_processed_this_invocation(result)
        self.assertEqual(
            result["diagnostics"]["assetsProcessedThisInvocation"],
            1,
        )
        self.assertEqual(result["runs"][COLLECTION]["assetsProcessed"], 999)

    def test_post_cache_diagnostics_exception_is_not_a_finalized_write(self) -> None:
        result = {"diagnostics": {}, "refreshStatus": "partial"}
        calls: list[str] = []
        with (
            patch.object(
                producer,
                "atomic_write_bulk_cache",
                side_effect=lambda *_args, **_kwargs: calls.append("cache") or 123,
            ),
            patch.object(
                producer,
                "write_final_cache_size_telemetry",
                side_effect=lambda *_args: calls.append("telemetry"),
            ),
            patch.object(
                producer,
                "write_ocean_diagnostics",
                side_effect=OSError("synthetic post-cache diagnostics failure"),
            ),
            self.assertRaisesRegex(OSError, "synthetic post-cache diagnostics failure"),
        ):
            producer.write_finalized_cache(result, "failed")
        self.assertEqual(calls, ["cache", "telemetry"])

    def test_progress_writer_keeps_temperature_read_only_in_memory(self) -> None:
        sample = {COLLECTION: {"surfaceFieldSeen": False, "parts": {}}}
        result = {"diagnostics": {"nativeWaterTemperatureRead": sample}}
        with patch.object(producer, "write_dmi_bulk_document", return_value=123) as write_cache:
            producer.write_checkpoint(result, set(), {"bytes": 0})

        _, stored = write_cache.call_args.args
        self.assertIn("progressCheckpoint", stored["diagnostics"])
        self.assertNotIn("nativeWaterTemperatureRead", stored["diagnostics"])
        self.assertIs(result["diagnostics"]["nativeWaterTemperatureRead"], sample)

    def test_final_writer_removes_pending_marker_and_reports_temperature_without_serializing(self) -> None:
        sample = {COLLECTION: {"surfaceFieldSeen": False, "parts": {}}}
        result = {
            "refreshStatus": "partial",
            "diagnostics": {
                "progressCheckpoint": {
                    "schemaVersion": 1,
                    "validation": "pending-finalization",
                },
            },
        }
        result["diagnostics"]["nativeWaterTemperatureRead"] = sample
        calls: list[tuple[str, object]] = []

        def record_cache(document, *, path=None):
            calls.append(("cache", path))
            self.assertNotIn("progressCheckpoint", document["diagnostics"])
            self.assertNotIn("nativeWaterTemperatureRead", document["diagnostics"])
            return 123

        def record_telemetry(raw_bytes):
            calls.append(("telemetry", raw_bytes))

        def record_diagnostics(document):
            calls.append(("diagnostics", document["refreshStatus"]))

        with (
            patch.object(producer, "atomic_write_bulk_cache", side_effect=record_cache),
            patch.object(
                producer,
                "write_final_cache_size_telemetry",
                side_effect=record_telemetry,
            ),
            patch.object(producer, "write_ocean_diagnostics", side_effect=record_diagnostics),
            patch("builtins.print") as print_line,
        ):
            raw_bytes = producer.write_finalized_cache(result, "ok")

        print_line.assert_called_once_with(
            "DMI_NATIVE_WATER_TEMPERATURE_READ " + json.dumps(sample, sort_keys=True),
        )

        self.assertEqual(
            calls,
            [("cache", None), ("telemetry", 123), ("diagnostics", "ok")],
        )
        self.assertEqual(raw_bytes, 123)

    def test_candidate_promotion_is_atomic_and_ready_only(self) -> None:
        document = {
            "refreshStatus": "ok",
            "privateReplayRetentionHours": 60,
            "zones": {
                "PART::example": {
                    "hourly": {
                        "2026-09-03T12:00:00Z": {
                            "wave-height": 0.8,
                            "current-u": 0.1,
                            "current-v": -0.2,
                        }
                    }
                }
            },
            "diagnostics": {"currentOperationalLedger": {"ready": True}},
        }
        with tempfile.TemporaryDirectory(prefix="ravradar-dmi-promote-") as raw:
            root = Path(raw)
            candidate = root / "candidate.json"
            active = root / "active.json"
            sticky = Mock()
            with (
                patch.object(producer, "OUTPUT_PATH", candidate),
                patch.object(producer, "PROMOTION_PATH", active),
                patch.object(producer, "write_sticky_github_output", sticky),
            ):
                self.assertFalse(producer.promote_ready_candidate(
                    document,
                    strict_current_anchor_available=False,
                    producer_success_is_blocked=True,
                ))
                self.assertFalse(active.exists())
                self.assertTrue(producer.promote_ready_candidate(
                    document,
                    strict_current_anchor_available=True,
                    producer_success_is_blocked=False,
                ))
            self.assertEqual(producer.load_bulk_document(active), document)
            self.assertEqual(
                len(producer.load_bulk_document(active)["zones"]["PART::example"]["hourly"]),
                1,
            )
            self.assertFalse(active.with_name(active.name + ".tmp").exists())
            sticky.assert_called_once_with("candidate_promoted", "true")


class CanonicalTimeParsingTests(unittest.TestCase):
    def setUp(self):
        cached = getattr(native_provenance, "_canonical_time_short_text", None)
        if cached is not None:
            cached.cache_clear()

    def test_same_builtin_strings_do_not_repeat_the_time_parser(self):
        valid = "2026-10-20T10:00:00+02:00"
        invalid = "not-a-native-time"
        with patch.object(native_provenance, "datetime", wraps=datetime) as parser:
            for _ in range(100):
                self.assertEqual(native_provenance.canonical_time(valid), "2026-10-20T08:00:00Z")
                self.assertIsNone(native_provenance.canonical_time(invalid))
        self.assertEqual(parser.fromisoformat.call_count, 2)

    def test_old_time_interpretation_and_refusals_are_unchanged(self):
        values = (None, "", "bad", "2026-10-20", "2026-10-20T08:00:00",
                  "2026-10-20T08:00:00Z", "2026-10-20T10:00:00+02:00",
                  "2026-10-20T07:30:00-00:30", "2026-10-20T08:00:00.123456Z",
                  "2026-10-25T02:00:00+02:00", "2026-10-25T02:00:00+01:00",
                  "x" * 65, "x" * 10000, [], {}, 0, True,
                  datetime(2026, 10, 20, 8, tzinfo=timezone.utc))
        for value in values:
            if value is None:
                expected = None
            else:
                try:
                    parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
                except (TypeError, ValueError):
                    expected = None
                else:
                    expected = (None if parsed.tzinfo is None else
                                parsed.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"))
            for _ in range(2):
                self.assertEqual(native_provenance.canonical_time(value), expected)
        for _ in range(2):
            with self.assertRaises(OverflowError):
                native_provenance.canonical_time("0001-01-01T00:00:00+01:00")

    def test_mutable_objects_and_string_subclasses_are_never_cached(self):
        class MutableTime:
            text = "2026-10-20T08:00:00Z"

            def __str__(self):
                return self.text

        class MutableString(str):
            text = "2026-10-20T08:00:00Z"

            def __str__(self):
                return self.text

        for value in (MutableTime(), MutableString("not-the-current-value")):
            for text in ("2026-10-20T08:00:00Z", "2026-10-21T09:00:00Z", "bad"):
                value.text = text
                self.assertEqual(native_provenance.canonical_time(value), None if text == "bad" else text)
        self.assertEqual(native_provenance._canonical_time_short_text.cache_info().currsize, 0)

    def test_cache_has_entry_and_input_length_bounds(self):
        start = datetime(2026, 10, 20, tzinfo=timezone.utc)
        for offset in range(2200):
            text = (start + timedelta(minutes=offset)).isoformat()
            self.assertEqual(native_provenance.canonical_time(text), text.replace("+00:00", "Z"))
        info = native_provenance._canonical_time_short_text.cache_info()
        self.assertEqual((info.maxsize, info.currsize), (2048, 2048))
        with patch.object(native_provenance, "datetime", wraps=datetime) as parser:
            for _ in range(2):
                self.assertIsNone(native_provenance.canonical_time("x" * 65))
        self.assertEqual(parser.fromisoformat.call_count, 2)
        self.assertEqual(native_provenance._canonical_time_short_text.cache_info().currsize, 2048)
        self.assertEqual(native_provenance.canonical_time(start.isoformat()), "2026-10-20T00:00:00Z")


class CurrentLedgerCheckpointTests(unittest.TestCase):
    def test_one_validated_result_is_consumed_without_another_attestation(self):
        document = {"zones": {}, "diagnostics": {}}
        ledger = {"ready": False, "failureCodes": ["LOCALLY_SKIPPED_DKSS_ASSET"]}
        full_attestation = {"sentinel": "same-input-full-attestation"}
        summary = {"verifiedPairCount": 1}
        sealed = producer.CurrentOperationalLedgerResult(
            ledger, full_attestation, True,
        )
        with (
            patch.object(producer, "build_current_operational_ledger_result", return_value=sealed) as build,
            patch.object(producer, "current_operational_attestation") as reattest,
            patch.object(producer, "validate_current_operational_availability_ledger") as revalidate,
            patch.object(producer, "sanitized_current_attestation", return_value=summary) as sanitize,
        ):
            producer.seal_current_operational_checkpoint(
                document, [], MODEL_RUN, {}, [],
            )
        build.assert_called_once_with(document, [], MODEL_RUN, {}, [])
        reattest.assert_not_called()
        revalidate.assert_not_called()
        sanitize.assert_called_once_with(full_attestation)
        self.assertIs(document["diagnostics"]["currentOperationalLedger"], ledger)
        self.assertIs(document["diagnostics"]["currentOperationalAttestation"], summary)

    def test_invalid_result_cannot_replace_the_previous_checkpoint_evidence(self):
        document = {"zones": {}, "diagnostics": {"sentinel": "preserve"}}
        before = copy.deepcopy(document)
        invalid = producer.CurrentOperationalLedgerResult({}, {}, False)
        with patch.object(producer, "build_current_operational_ledger_result", return_value=invalid):
            with self.assertRaisesRegex(ValueError, "ledger validation failed"):
                producer.seal_current_operational_checkpoint(
                    document, [], MODEL_RUN, {}, [],
                )
        self.assertEqual(document, before)


if __name__ == "__main__":
    unittest.main()
