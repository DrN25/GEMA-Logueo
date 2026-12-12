"""EST (03_01) SSOT validation evaluators and catalog registration."""
from __future__ import annotations

from typing import Dict

from app.validation.engine import EvaluatorFn
from app.validation.evaluators.est_geo import EST_GEO_EVALUATORS
from app.validation.evaluators.est_geom import EST_GEOM_EVALUATORS
from app.validation.evaluators.est_rules_spec import EST_RULE_SPECS, register_est_rules

__all__ = [
    "EST_RULE_SPECS",
    "register_est_rules",
    "get_est_evaluators",
]


def get_est_evaluators() -> Dict[str, EvaluatorFn]:
    return {**EST_GEOM_EVALUATORS, **EST_GEO_EVALUATORS}
