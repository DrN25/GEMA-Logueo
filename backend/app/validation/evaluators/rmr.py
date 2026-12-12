"""RMR (04_01) SSOT validation evaluators and catalog registration."""
from __future__ import annotations

from typing import Dict

from app.validation.engine import EvaluatorFn
from app.validation.evaluators.rmr_cross import RMR_CROSS_EVALUATORS
from app.validation.evaluators.rmr_formulas import RMR_FORMULA_EVALUATORS
from app.validation.evaluators.rmr_rules_spec import RMR_RULE_SPECS, register_rmr_rules

__all__ = [
    "RMR_RULE_SPECS",
    "register_rmr_rules",
    "get_rmr_evaluators",
]


def get_rmr_evaluators() -> Dict[str, EvaluatorFn]:
    return {**RMR_CROSS_EVALUATORS, **RMR_FORMULA_EVALUATORS}
