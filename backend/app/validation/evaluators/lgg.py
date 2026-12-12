"""Unified LGG (02_01) registration and evaluator barrel."""
from __future__ import annotations

from typing import Dict

from app.validation.engine import EvaluatorFn
from app.validation.evaluators.lgg_geo import LGG_GEO_EVALUATORS
from app.validation.evaluators.lgg_geom import LGG_GEOM_EVALUATORS
from app.validation.evaluators.lgg_rules_spec import LGG_RULE_SPECS, register_lgg_rules

__all__ = [
    "LGG_RULE_SPECS",
    "get_lgg_evaluators",
    "register_lgg_rules",
]


def get_lgg_evaluators() -> Dict[str, EvaluatorFn]:
    merged: Dict[str, EvaluatorFn] = {}
    merged.update(LGG_GEOM_EVALUATORS)
    merged.update(LGG_GEO_EVALUATORS)
    return merged
