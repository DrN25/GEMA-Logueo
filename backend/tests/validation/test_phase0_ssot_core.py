"""Phase 0 tests: SSOT policy integrity, rounding, 4-state fields, tri-state engine, and HTTP endpoints."""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import (
    ConsumerRule,
    FieldStatus,
    Operation,
    RuleSpec,
    RuleStatus,
    Scope,
    Severity,
    ValidationSnapshot,
)
from app.validation.engine import EvaluatorResult, RuleEvaluationEngine, make_finding
from app.validation.policy import get_policy, resolve_project_key, resolve_strict_project_key
from app.validation.registry import ValidationRegistry
from app.validation.rounding import (
    count_decimals_raw,
    parse_integer_field,
    parse_numeric_field,
    parse_text_field,
    round_half_up,
)

REPO_ROOT = Path(__file__).resolve().parents[3]
SCRIPTS_DIR = REPO_ROOT / "backend" / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from generate_ui_schema import OUT_TS_PATH, POLICY_PATH, build_ts_content  # noqa: E402


class TestPolicyAndUiSchemaParity:
    def test_lithology_counts_and_project_resolution(self):
        policy = get_policy()
        fb = policy.projects["ferrobamba"]
        ch = policy.projects["chalcobamba"]

        assert len(fb.triples) == 105
        assert len(fb.lito1_set) == 16
        assert len(fb.lito2_set) == 24
        assert len(fb.lito3_set) == 26
        assert fb.coverage_codes == frozenset({"OVD", "QT"})

        assert len(ch.triples) == 103
        assert len(ch.lito1_set) == 13
        assert len(ch.lito2_set) == 21
        assert len(ch.lito3_set) == 38
        assert ch.coverage_codes == frozenset({"OVD", "QT"})

        assert resolve_project_key("Chalcobamba") == "chalcobamba"
        assert resolve_project_key("Charcas") == "chalcobamba"
        assert resolve_project_key("Proyecto A") == "ferrobamba"
        assert resolve_project_key(None, "CHABB-2025-01") == "chalcobamba"
        assert resolve_project_key(None, "FEGT-2025-01") == "ferrobamba"

        assert resolve_strict_project_key(" Ferrobamba ") == "ferrobamba"
        assert resolve_strict_project_key("chalcobamba") == "chalcobamba"
        assert resolve_strict_project_key("CHARCAS") == "chalcobamba"
        assert resolve_strict_project_key("Otro") is None
        assert resolve_strict_project_key("") is None

    def test_dropped_lgg_fields_absent_and_turno_optional(self):
        policy = get_policy()
        lgg_specs = policy.field_specs["lgg"]
        assert "orientacion" not in lgg_specs
        assert "offset" not in lgg_specs
        assert lgg_specs["turno"]["mandatory"] is False
        assert lgg_specs["turno"]["excel_only"] is True
        assert policy.thresholds["max_run_length_m"] == 1.6

    def test_generated_ts_schema_is_up_to_date(self):
        policy_raw = json.loads(POLICY_PATH.read_text(encoding="utf-8"))
        expected_ts = build_ts_content(policy_raw)
        assert OUT_TS_PATH.exists(), "logueoPolicy.generated.ts must exist"
        assert OUT_TS_PATH.read_text(encoding="utf-8") == expected_ts


class TestRoundingAndPreparedFields:
    def test_round_half_up_symmetric(self):
        assert round_half_up(2.5, 0) == 3
        assert round_half_up(-2.5, 0) == -3
        assert round_half_up(1.005, 2) == 1.01
        assert round_half_up(1.015, 2) == 1.02
        assert round_half_up(None, 2) == 0
        assert count_decimals_raw("1.250") == 2
        assert count_decimals_raw("1.234") == 3

    def test_parse_numeric_field_4_states(self):
        for raw in (None, "", "   ", float("nan")):
            pf = parse_numeric_field(raw)
            assert pf.status == FieldStatus.EMPTY
            assert pf.is_empty

        for raw in (-1, -1.0, "-1", "-1.0", "-1.00"):
            pf = parse_numeric_field(raw)
            assert pf.status == FieldStatus.NO_DATA
            assert pf.is_no_data
            assert pf.value == -1.0

        for raw in ("abc", "1,2", "1;2", "-", True, float("inf")):
            pf = parse_numeric_field(raw)
            assert pf.status == FieldStatus.INVALID
            assert pf.is_invalid

        for raw in (0, "0", "0.00", 1.25):
            pf = parse_numeric_field(raw)
            assert pf.status == FieldStatus.VALID
            assert pf.is_valid

    def test_parse_integer_and_text_fields(self):
        assert parse_integer_field("4.0").value == 4
        assert parse_integer_field("4.5").status == FieldStatus.INVALID
        assert parse_integer_field("-1").status == FieldStatus.NO_DATA

        assert parse_text_field("   ").status == FieldStatus.EMPTY
        assert parse_text_field("N/A").status == FieldStatus.EMPTY
        assert parse_text_field("-1").status == FieldStatus.NO_DATA
        tf = parse_text_field(" mzb\n", uppercase=True, collapse_newlines=True)
        assert tf.status == FieldStatus.VALID
        assert tf.value == "MZB"


class TestRegistryAndEvaluationEngine:
    def test_registry_rejects_duplicates_unknown_deps_and_cycles(self):
        r1 = RuleSpec("A.1", "Rule A1", "LGG", "de", Severity.ALERTA, "eval.ok")
        reg = ValidationRegistry([r1])
        with pytest.raises(ValueError, match="Duplicate"):
            reg.register(r1)

        bad_dep = ValidationRegistry([
            RuleSpec("B.1", "Missing Dep", "LGG", "a", Severity.ALERTA, "eval.ok", dependencies=("NOPE",))
        ])
        with pytest.raises(ValueError, match="unknown dependency"):
            bad_dep.validate_definitions()

        cyclic = ValidationRegistry([
            RuleSpec("C.1", "C1", "LGG", "de", Severity.ALERTA, "eval.ok", dependencies=("C.2",)),
            RuleSpec("C.2", "C2", "LGG", "a", Severity.ALERTA, "eval.ok", dependencies=("C.1",)),
        ])
        with pytest.raises(ValueError, match="Cyclic"):
            cyclic.validate_definitions()

    def test_tristate_indeterminado_dependency_gating_and_consumer_rule(self):
        prereq = RuleSpec(
            code="lgg.de.TIP.1",
            name="De numérico",
            module="LGG",
            field="de",
            severity=Severity.ALERTA,
            evaluator_id="eval.de",
        )
        dependent = ConsumerRule(
            code="lgg.rec_m.DOM.1",
            back_code="rec_m.DOM.1",
            name="Rec <= Longitud",
            module="LGG",
            field="rec_m",
            severity=Severity.ADVERTENCIA,
            consumer_severities={
                Operation.PREVIEW: Severity.ADVERTENCIA,
                Operation.SAVE: Severity.ALERTA,
                Operation.EXCEL_REVIEW: Severity.ALERTA,
            },
            evaluator_id="eval.rec",
            dependencies=("lgg.de.TIP.1",),
            parameters={"require_dep_valid": True},
        )
        back_only = RuleSpec(
            code="lgg.turno.CAT.1",
            back_code="turno.CAT.1",
            name="Turno válido",
            module="LGG",
            field="turno",
            severity=Severity.ADVERTENCIA,
            evaluator_id="eval.turno",
            scope=(Scope.BACK,),
            operations=(Operation.EXCEL_REVIEW,),
        )

        # Register dependent BEFORE prereq to verify topological ordering
        reg = ValidationRegistry([dependent, prereq, back_only])

        def eval_de(snap, rule, policy, op, outcomes):
            pf = parse_numeric_field(snap.lgg_runs[0].get("de"))
            if not pf.is_valid:
                return EvaluatorResult.error([
                    make_finding(rule, op, "de inválido", valor_actual=pf.raw, row_index=0)
                ])
            return EvaluatorResult.valid()

        def eval_rec(snap, rule, policy, op, outcomes):
            rec = parse_numeric_field(snap.lgg_runs[0].get("rec_m"))
            if rec.is_valid and rec.value > 1.0:
                return EvaluatorResult.error([
                    make_finding(rule, op, "rec excede", valor_actual=rec.value, row_index=0)
                ])
            return EvaluatorResult.valid()

        def eval_turno(snap, rule, policy, op, outcomes):
            return EvaluatorResult.error([
                make_finding(rule, op, "turno inválido", valor_actual="X", row_index=0)
            ])

        engine = RuleEvaluationEngine(
            reg,
            get_policy(),
            {"eval.de": eval_de, "eval.rec": eval_rec, "eval.turno": eval_turno},
        )
        engine.verify_coverage()

        # Case 1: Prerequisite fails -> dependent becomes INDETERMINADO (not double-reported)
        bad_snap = ValidationSnapshot(taladro="FE-01", lgg_runs=[{"de": "abc", "rec_m": 2.0}])
        res_bad = engine.evaluate(bad_snap, Operation.PREVIEW, request_id="r1", draft_revision=1)
        assert res_bad.outcomes["lgg.de.TIP.1"].status == RuleStatus.ERROR
        assert res_bad.outcomes["lgg.rec_m.DOM.1"].status == RuleStatus.INDETERMINADO
        assert [f.rule_code for f in res_bad.findings] == ["lgg.de.TIP.1"]
        assert "lgg.rec_m.DOM.1" in res_bad.to_preview_response()["indeterminate_rules"]
        assert res_bad.can_save is False

        # Case 2: ConsumerRule varies severity between PREVIEW (ADVERTENCIA -> can_save True) and SAVE/EXCEL_REVIEW
        rec_snap = ValidationSnapshot(taladro="FE-01", lgg_runs=[{"de": 0.0, "rec_m": 2.0}])
        res_prev = engine.evaluate(rec_snap, Operation.PREVIEW, request_id="r2", draft_revision=2)
        assert res_prev.can_save is True
        assert res_prev.findings[0].severity == Severity.ADVERTENCIA
        assert res_prev.findings[0].rule_code == "lgg.rec_m.DOM.1"
        assert "lgg.turno.CAT.1" not in res_prev.outcomes  # Scope.BACK excluded from preview

        res_save = engine.evaluate(rec_snap, Operation.SAVE)
        assert res_save.can_save is False
        assert res_save.findings[0].severity == Severity.ALERTA

        res_excel = engine.evaluate(rec_snap, Operation.EXCEL_REVIEW)
        assert [f.rule_code for f in res_excel.findings] == ["rec_m.DOM.1", "turno.CAT.1"]


class TestPayloadAdapterAndPreviewEndpoint:
    def test_payload_adapter_preserves_raw_cells_without_coercion(self):
        snap = snapshot_from_payload({
            "name": "CHGT001",
            "proyecto": "Chalcobamba",
            "corridas": [{"corrida": 1, "de": "", "a": "-1", "lito1": "   ", "rec_m": "abc"}],
        })
        assert snap.taladro == "CHGT001"
        assert snap.proyecto == "chalcobamba"
        row = snap.lgg_runs[0]
        assert row["de"] == ""
        assert row["a"] == "-1"
        assert row["lito1"] == "   "
        assert row["rec_m"] == "abc"

    def test_preview_and_rules_endpoints(self):
        client = TestClient(app)

        preview_res = client.post(
            "/api/validation/taladro/preview",
            json={
                "request_id": "req-phase0-1",
                "draft_revision": 7,
                "name": "FEGT-TEST-01",
                "proyecto": "Ferrobamba",
                "corridas": [
                    {"corrida": 1, "de": "", "a": "abc", "rec_m": "-1", "frac_nat": "1.5"}
                ],
                "discontinuidades": [],
                "surveys": [],
            },
        )
        assert preview_res.status_code == 200
        body = preview_res.json()
        assert body["request_id"] == "req-phase0-1"
        assert body["draft_revision"] == 7
        assert body["status"] == "complete"
        assert isinstance(body["ruleset_version"], str) and len(body["ruleset_version"]) > 0
        assert body["derived"]["proyecto"] == "ferrobamba"
        assert set(body["summary"].keys()) == {"total", "vacio", "advertencia", "alerta", "blocking"}

        rules_res = client.get("/api/validation/rules")
        assert rules_res.status_code == 200
        rules_body = rules_res.json()
        assert rules_body["policy_version"] == "2026-12-11.v1"
        assert isinstance(rules_body["rules"], list)
