"""Phase 1 tests: POST /api/taladros server-side SSOT save gate and non-coercing numeric helpers."""
from __future__ import annotations

from unittest.mock import patch

from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app
from app.routers import taladros as taladros_router
from app.validation.contracts import (
    ConsumerRule,
    Operation,
    RuleSpec,
    Scope,
    Severity,
)
from app.validation.engine import EvaluatorResult, make_finding
from app.validation.registry import ValidationRegistry
from app.validation.rounding import parse_numeric_field
from app.validation.service import ValidationService, get_validation_service


def _valid_base_payload() -> dict:
    return {
        "name": "FEGT26-001",
        "proyecto": "Ferrobamba",
        "geologo": "J.PEREZ",
        "diametro": "HQ",
        "inclinacion": -60.0,
        "campana": "2026",
        "fecha_registro": "2026-03-01",
        "collar_este": 780100.0,
        "collar_norte": 8442100.0,
        "collar_cota": 3850.0,
        "prof_final_eoh": 10.0,
        "turno": "D",
        "surveys": [{"depth": 0.0, "dip": -60.0, "azimuth": 120.0}],
        "corridas": [
            {
                "corrida": 1,
                "de": 0.0,
                "a": 1.5,
                "rec_m": 1.4,
                "rqd_m": 1.1,
                "lrf_m": 0.6,
                "frf": 13,
                "small_frag_m": 0.3,
                "lito1": "MZB",
                "lito2": "MZB",
                "lito3": "MZB_EQ",
                "resistencia": "R4",
                "orientacion": "N",
                "tipo_est1": "JN",
                "tipo_est2": "-1",
                "frac_nat": 3,
                "frac_buz30": 1,
                "frac_buz60": 1,
                "frac_buz90": 1,
                "abertura": 0.5,
                "rugosidad": 6,
                "jrc10": 10.0,
                "intemperismo": "SWD",
                "relleno1": "cwf",
                "relleno2": "-1",
                "espesor": 0.0,
                "agua_obs": "CDC",
                "comentarios": "",
            }
        ],
        "discontinuidades": [],
        "ensayos_plt": [],
    }


class _DummyDb:
    def commit(self):
        return None

    def rollback(self):
        return None


def _dummy_db():
    yield _DummyDb()


class _FakeMigrationEngine:
    calls = 0

    def __init__(self, db):
        self.db = db

    def migrate_sondaje_collar(self, data):
        _FakeMigrationEngine.calls += 1
        return 101

    def resolve_campana(self, campana):
        return 1

    def resolve_geotecnico(self, geologo):
        return 1

    def migrate_surveys(self, sondaje_id, surveys):
        return None

    def migrate_corridas_and_calculate_rmr(self, sondaje_id, campana_id, geotecnico_id, corridas, proyecto=None):
        return None

    def migrate_discontinuidades(self, sondaje_id, campana_id, geotecnico_id, discontinuidades, proyecto=None):
        return None

    def migrate_ensayos_plt(self, sondaje_id, campana_id, ensayos):
        return None


def test_to_m_and_to_int0_do_not_clamp_negatives_to_zero():
    assert taladros_router.to_m(-1) == -1.0
    assert taladros_router.to_m(-2.5) == -2.5
    assert taladros_router.to_m(None) is None
    assert taladros_router.to_m("abc") is None
    assert taladros_router.to_int0(-1) == -1
    assert taladros_router.to_int0(None) is None


def test_post_taladros_blocks_on_alerta_and_vacio_without_touching_db():
    rule_rec = ConsumerRule(
        code="lgg.rec_m.DOM.1",
        name="Recuperación <= longitud",
        module="LGG",
        field="rec_m",
        severity=Severity.ADVERTENCIA,
        consumer_severities={Operation.SAVE: Severity.ALERTA},
        evaluator_id="test.rec",
    )
    rule_lito = RuleSpec(
        code="lgg.lito1.OBL.1",
        name="Lito 1 obligatorio",
        module="LGG",
        field="lito1",
        severity=Severity.VACIO,
        evaluator_id="test.lito",
        scope=(Scope.FRONT, Scope.BACK),
    )

    def eval_rec(snap, rule, policy, op, outcomes):
        findings = []
        for idx, run in enumerate(snap.lgg_runs):
            rec = parse_numeric_field(run.get("rec_m"))
            if rec.is_valid and rec.value > 1.5:
                findings.append(
                    make_finding(rule, op, "rec_m > long", valor_actual=rec.value, row_index=idx)
                )
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()

    def eval_lito(snap, rule, policy, op, outcomes):
        findings = []
        for idx, run in enumerate(snap.lgg_runs):
            val = str(run.get("lito1") or "").strip()
            if val in ("", "-1"):
                findings.append(make_finding(rule, op, "lito1 vacío", valor_actual=val, row_index=idx))
        return EvaluatorResult.error(findings) if findings else EvaluatorResult.valid()

    service = ValidationService(
        registry=ValidationRegistry([rule_rec, rule_lito]),
        evaluators={"test.rec": eval_rec, "test.lito": eval_lito},
    )

    _FakeMigrationEngine.calls = 0
    app.dependency_overrides[get_db] = _dummy_db
    app.dependency_overrides[get_validation_service] = lambda: service

    try:
        client = TestClient(app)
        with patch.object(taladros_router, "GemaMigrationEngine", _FakeMigrationEngine):
            # Case 1: ALERTA on SAVE blocks before migration
            bad_alerta = _valid_base_payload()
            bad_alerta["corridas"][0]["rec_m"] = 2.0
            res_alerta = client.post("/api/taladros", json=bad_alerta)
            assert res_alerta.status_code == 422
            detail = res_alerta.json()["detail"]
            assert detail["summary"]["blocking"] == 1
            assert detail["issues"][0]["rule_id"] == "lgg.rec_m.DOM.1"
            assert _FakeMigrationEngine.calls == 0

            # Case 2: VACIO blocks before migration
            bad_vacio = _valid_base_payload()
            bad_vacio["corridas"][0]["lito1"] = ""
            res_vacio = client.post("/api/taladros", json=bad_vacio)
            assert res_vacio.status_code == 422
            assert res_vacio.json()["detail"]["issues"][0]["severity"] == "VACIO"
            assert _FakeMigrationEngine.calls == 0

            # Case 3: Valid passes SSOT gate and reaches GemaMigrationEngine
            res_ok = client.post("/api/taladros", json=_valid_base_payload())
            assert res_ok.status_code == 200
            assert res_ok.json()["status"] == "success"
            assert _FakeMigrationEngine.calls == 1
    finally:
        app.dependency_overrides.clear()


def test_post_taladros_allows_save_with_advertencia_only():
    warn_rule = RuleSpec(
        code="lgg.frac_nat.COD.9",
        name="Conteo alto (>50)",
        module="LGG",
        field="frac_nat",
        severity=Severity.ADVERTENCIA,
        evaluator_id="test.warn",
    )

    def eval_warn(snap, rule, policy, op, outcomes):
        return EvaluatorResult.error([
            make_finding(rule, op, "Conteo > 50", valor_actual=60, row_index=0)
        ])

    service = ValidationService(
        registry=ValidationRegistry([warn_rule]),
        evaluators={"test.warn": eval_warn},
    )

    _FakeMigrationEngine.calls = 0
    app.dependency_overrides[get_db] = _dummy_db
    app.dependency_overrides[get_validation_service] = lambda: service

    try:
        client = TestClient(app)
        with patch.object(taladros_router, "GemaMigrationEngine", _FakeMigrationEngine):
            res = client.post("/api/taladros", json=_valid_base_payload())
            assert res.status_code == 200
            assert _FakeMigrationEngine.calls == 1
    finally:
        app.dependency_overrides.clear()
