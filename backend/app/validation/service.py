"""Application service orchestrating ruleset versioning, evaluation, and rule catalog lookup."""
from __future__ import annotations

import hashlib
import json
from functools import lru_cache
from pathlib import Path
from typing import AbstractSet, Any, Dict, FrozenSet, List, Mapping, Optional, Tuple

from fastapi import HTTPException

from app.validation.adapters.payload_adapter import snapshot_from_payload
from app.validation.contracts import Operation, TaladroValidationResult, ValidationSnapshot
from app.validation.engine import EvaluatorFn, RuleEvaluationEngine
from app.validation.evaluators import build_default_evaluators, build_default_registry
from app.validation.policy import PolicyCatalogs, get_policy
from app.validation.registry import ValidationRegistry


VALIDATION_DIR = Path(__file__).resolve().parent
RULES_METADATA_PATH = VALIDATION_DIR / "specs" / "rules_catalog_metadata.json"


@lru_cache(maxsize=1)
def _load_rules_metadata() -> Dict[str, Any]:
    if not RULES_METADATA_PATH.exists():
        return {"ssot_metadata": {}, "extra_catalog_rules": []}
    try:
        return json.loads(RULES_METADATA_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"ssot_metadata": {}, "extra_catalog_rules": []}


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


PLT_MODULES: FrozenSet[str] = frozenset({"PLT"})


def resolve_module_filters(
    scope: Optional[str],
) -> Tuple[Optional[FrozenSet[str]], Optional[FrozenSet[str]]]:
    """Map logical persistence scope ('all' | 'core' | 'plt') to module filter sets."""
    normalized = (scope or "all").strip().lower()
    if normalized == "core":
        return None, PLT_MODULES
    if normalized == "plt":
        return PLT_MODULES, None
    return None, None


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
        scope: Optional[str] = None,
        include_modules: Optional[AbstractSet[str]] = None,
        exclude_modules: Optional[AbstractSet[str]] = None,
    ) -> TaladroValidationResult:
        inc, exc = resolve_module_filters(scope)
        if include_modules is not None:
            inc = include_modules
        if exclude_modules is not None:
            exc = exclude_modules
        return self.engine.evaluate(
            snapshot,
            operation,
            request_id=request_id,
            draft_revision=draft_revision,
            ruleset_version=self.ruleset_version,
            include_modules=inc,
            exclude_modules=exc,
        )

    def enforce_save_gate(
        self,
        raw_payload: Mapping[str, Any],
        *,
        scope: Optional[str] = None,
        error_message: str = "El sondaje tiene errores críticos o campos obligatorios vacíos (SSOT).",
    ) -> TaladroValidationResult:
        """Evaluate Operation.SAVE for the requested scope and raise 422 if blocked."""
        snapshot = snapshot_from_payload(raw_payload)
        val_result = self.evaluate_taladro(snapshot, Operation.SAVE, scope=scope)
        if not val_result.can_save:
            blocking_issues = [f.to_front_dict() for f in val_result.findings if f.blocking]
            warnings = [f.to_front_dict() for f in val_result.findings if not f.blocking]
            raise HTTPException(
                status_code=422,
                detail={
                    "message": error_message,
                    "summary": val_result.summary,
                    "issues": blocking_issues,
                    "warnings": warnings,
                    "ruleset_version": val_result.ruleset_version,
                },
            )
        return val_result

    def list_rules_catalog(self) -> Dict[str, Any]:
        meta_bundle = _load_rules_metadata()
        ssot_meta: Dict[str, Any] = meta_bundle.get("ssot_metadata", {})
        extra_rules: List[Dict[str, Any]] = meta_bundle.get("extra_catalog_rules", [])

        enriched_rules: List[Dict[str, Any]] = []
        for item in self.registry.to_catalog_list():
            meta = ssot_meta.get(item["code"], {})
            merged = {
                **item,
                "description": meta.get("description") or f"Regla SSOT ({item['module']}): {item['name']}.",
                "columns": meta.get("columns") or ([item["field"]] if item.get("field") else []),
                "source_doc": meta.get("source_doc", ""),
                "layer": meta.get("layer") or " / ".join(item.get("scope") or []),
                "technical_formula": meta.get("technical_formula", ""),
                "is_ssot": True,
            }
            enriched_rules.append(merged)

        for extra in extra_rules:
            enriched_rules.append({
                **extra,
                "layer": " / ".join(extra.get("scope") or ["Back"]),
                "consumer_severities": {},
                "dependencies": [],
                "parameters": {},
                "technical_formula": extra.get("technical_formula", ""),
                "is_ssot": False,
            })

        return {
            "ruleset_version": self.ruleset_version,
            "policy_version": self.policy.version,
            "ssot_count": len(self.registry),
            "count": len(enriched_rules),
            "rules": enriched_rules,
        }


@lru_cache(maxsize=1)
def get_validation_service() -> ValidationService:
    return ValidationService()
