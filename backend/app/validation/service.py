"""Application service orchestrating ruleset versioning, evaluation, and rule catalog lookup."""
from __future__ import annotations

import hashlib
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Mapping, Optional

from app.validation.contracts import Operation, TaladroValidationResult, ValidationSnapshot
from app.validation.engine import EvaluatorFn, RuleEvaluationEngine
from app.validation.evaluators import build_default_evaluators, build_default_registry
from app.validation.policy import PolicyCatalogs, get_policy
from app.validation.registry import ValidationRegistry


VALIDATION_DIR = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def get_ruleset_version() -> str:
    """Compute a deterministic fingerprint across all validation specs and Python modules."""
    digest = hashlib.sha256()
    files = sorted(
        list(VALIDATION_DIR.rglob("*.py")) + list((VALIDATION_DIR / "specs").glob("*.json"))
    )
    for path in files:
        if "__pycache__" in path.parts:
            continue
        rel = path.relative_to(VALIDATION_DIR).as_posix()
        digest.update(rel.encode("utf-8"))
        digest.update(b"\0")
        digest.update(path.read_bytes())
        digest.update(b"\0")
    return digest.hexdigest()[:16]


class ValidationService:
    """Facade wrapping RuleEvaluationEngine, ValidationRegistry, and PolicyCatalogs."""

    def __init__(
        self,
        registry: Optional[ValidationRegistry] = None,
        evaluators: Optional[Mapping[str, EvaluatorFn]] = None,
        policy: Optional[PolicyCatalogs] = None,
        ruleset_version: Optional[str] = None,
    ) -> None:
        self.registry = registry if registry is not None else build_default_registry()
        self.policy = policy if policy is not None else get_policy()
        eval_map = dict(evaluators) if evaluators is not None else build_default_evaluators()
        self.engine = RuleEvaluationEngine(self.registry, self.policy, eval_map)
        self.engine.verify_coverage()
        self.ruleset_version = ruleset_version or f"{self.policy.version}+{get_ruleset_version()}"

    def evaluate_taladro(
        self,
        snapshot: ValidationSnapshot,
        operation: Operation = Operation.PREVIEW,
        *,
        request_id: str = "",
        draft_revision: int = 0,
    ) -> TaladroValidationResult:
        return self.engine.evaluate(
            snapshot,
            operation,
            request_id=request_id,
            draft_revision=draft_revision,
            ruleset_version=self.ruleset_version,
        )

    def list_rules_catalog(self) -> Dict[str, Any]:
        return {
            "ruleset_version": self.ruleset_version,
            "policy_version": self.policy.version,
            "count": len(self.registry),
            "rules": self.registry.to_catalog_list(),
        }


@lru_cache(maxsize=1)
def get_validation_service() -> ValidationService:
    return ValidationService()
