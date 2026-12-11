"""Registry of domain evaluators and rule specifications per module."""
from __future__ import annotations

from typing import Dict

from app.validation.engine import EvaluatorFn
from app.validation.evaluators.collar_survey import (
    get_collar_survey_evaluators,
    register_collar_survey_rules,
)
from app.validation.evaluators.eoh import get_eoh_evaluators, register_eoh_rules
from app.validation.evaluators.est import get_est_evaluators, register_est_rules
from app.validation.evaluators.lgg import get_lgg_evaluators, register_lgg_rules
from app.validation.evaluators.plt import get_plt_evaluators, register_plt_rules
from app.validation.evaluators.rmr import get_rmr_evaluators, register_rmr_rules
from app.validation.registry import ValidationRegistry


def build_default_registry() -> ValidationRegistry:
    """Build the unified SSOT production rule registry across all modules."""
    registry = ValidationRegistry()
    register_lgg_rules(registry)
    register_est_rules(registry)
    register_rmr_rules(registry)
    register_collar_survey_rules(registry)
    register_eoh_rules(registry)
    register_plt_rules(registry)
    return registry


def build_default_evaluators() -> Dict[str, EvaluatorFn]:
    """Build the evaluator dispatch map backing build_default_registry()."""
    evaluators: Dict[str, EvaluatorFn] = {}
    evaluators.update(get_lgg_evaluators())
    evaluators.update(get_est_evaluators())
    evaluators.update(get_rmr_evaluators())
    evaluators.update(get_collar_survey_evaluators())
    evaluators.update(get_eoh_evaluators())
    evaluators.update(get_plt_evaluators())
    return evaluators
