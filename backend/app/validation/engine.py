"""Pure tri-state rule evaluation engine for SSOT rules across Preview, Save, and Excel."""
from __future__ import annotations

from dataclasses import dataclass
from typing import AbstractSet, Any, Callable, Dict, List, Mapping, Optional, Tuple

from app.validation.contracts import (
    Operation,
    RuleFinding,
    RuleOutcome,
    RuleSpec,
    RuleStatus,
    Severity,
    TaladroValidationResult,
    ValidationSnapshot,
)
from app.validation.policy import PolicyCatalogs
from app.validation.registry import ValidationRegistry


@dataclass(frozen=True)
class EvaluatorResult:
    """Explicit outcome returned by an evaluator function."""
    status: RuleStatus
    findings: Tuple[RuleFinding, ...] = ()
    indeterminate_count: int = 0

    @classmethod
    def valid(cls) -> "EvaluatorResult":
        return cls(status=RuleStatus.VALIDO, findings=(), indeterminate_count=0)

    @classmethod
    def error(cls, findings: Iterable[RuleFinding] | Tuple[RuleFinding, ...], *, indeterminate_count: int = 0) -> "EvaluatorResult":
        items = tuple(findings)
        return cls(status=RuleStatus.ERROR, findings=items, indeterminate_count=indeterminate_count)

    @classmethod
    def indeterminate(cls, count: int = 1, findings: Tuple[RuleFinding, ...] = ()) -> "EvaluatorResult":
        return cls(status=RuleStatus.INDETERMINADO, findings=findings, indeterminate_count=count)


from typing import Iterable  # noqa: E402


EvaluatorFn = Callable[
    [ValidationSnapshot, RuleSpec, PolicyCatalogs, Operation, Mapping[str, RuleOutcome]],
    EvaluatorResult,
]


def make_finding(
    rule: RuleSpec,
    operation: Operation,
    mensaje: str,
    *,
    field: Optional[str] = None,
    valor_actual: Any = None,
    row_index: Optional[int] = None,
    row_excel: int = 0,
    entity_id: str = "header",
    celda_padre: str = "",
    celda_hija: str = "",
    field_id: Optional[str] = None,
    campania: str = "N/A",
    geotecnico: str = "N/A",
    sector_geotecnico: str = "N/A",
) -> RuleFinding:
    """Build a RuleFinding stamped with the operation-specific rule code and severity."""
    target_field = field if field is not None else rule.field
    return RuleFinding(
        rule_code=rule.code_for(operation),
        rule_name=rule.name,
        module=rule.module,
        field=target_field,
        severity=rule.severity_for(operation),
        mensaje=mensaje,
        valor_actual=valor_actual,
        row_index=row_index,
        row_excel=row_excel,
        entity_id=entity_id,
        celda_padre=celda_padre,
        celda_hija=celda_hija,
        field_id=field_id if field_id is not None else target_field,
        legacy_code=rule.legacy_code,
        campania=campania or "N/A",
        geotecnico=geotecnico or "N/A",
        sector_geotecnico=sector_geotecnico or "N/A",
    )


class RuleEvaluationEngine:
    """Evaluates registered SSOT rules against an immutable ValidationSnapshot."""

    def __init__(
        self,
        registry: ValidationRegistry,
        policy: PolicyCatalogs,
        evaluators: Optional[Mapping[str, EvaluatorFn]] = None,
    ) -> None:
        self.registry = registry
        self.policy = policy
        self.evaluators: Dict[str, EvaluatorFn] = dict(evaluators or {})

    def register_evaluator(self, evaluator_id: str, fn: EvaluatorFn) -> None:
        self.evaluators[evaluator_id] = fn

    def register_evaluators(self, mapping: Mapping[str, EvaluatorFn]) -> None:
        self.evaluators.update(mapping)

    def verify_coverage(self) -> None:
        """Verify dependency DAG integrity and that every enabled rule has a bound evaluator."""
        self.registry.validate_definitions()
        for rule in self.registry.all():
            if not rule.enabled:
                continue
            if rule.evaluator_id not in self.evaluators:
                raise ValueError(
                    f"Rule '{rule.code}' references unregistered evaluator '{rule.evaluator_id}'"
                )

    def evaluate(
        self,
        snapshot: ValidationSnapshot,
        operation: Operation,
        *,
        request_id: str = "",
        draft_revision: int = 0,
        ruleset_version: str = "",
        derived: Optional[Dict[str, Any]] = None,
        include_modules: Optional[AbstractSet[str]] = None,
        exclude_modules: Optional[AbstractSet[str]] = None,
    ) -> TaladroValidationResult:
        # Cachear ordered_rules y grafo de dependencias por (operación, filtros de módulo)
        reg_size = len(self.registry.all())
        cache_state = getattr(self, "_plan_cache_state", None)
        if cache_state is None or cache_state[0] != reg_size:
            ordered = self.registry.ordered_rules()
            needed_cache: Dict[Tuple[Operation, Optional[frozenset], Optional[frozenset]], set[str]] = {}
            cache_state = (reg_size, ordered, needed_cache)
            self._plan_cache_state = cache_state
        else:
            _, ordered, needed_cache = cache_state

        outcomes: Dict[str, RuleOutcome] = {}
        collected_findings: List[RuleFinding] = []

        def _module_selected(r: RuleSpec) -> bool:
            if include_modules is not None and r.module not in include_modules:
                return False
            if exclude_modules is not None and r.module in exclude_modules:
                return False
            return True

        cache_key = (
            operation,
            frozenset(include_modules) if include_modules is not None else None,
            frozenset(exclude_modules) if exclude_modules is not None else None,
        )
        needed = needed_cache.get(cache_key)
        if needed is None:
            # Determine which rules must execute (selected rules applying to operation + transitive deps)
            needed = {r.code for r in ordered if r.applies_to(operation) and _module_selected(r)}
            changed = True
            while changed:
                changed = False
                for r in ordered:
                    if r.code in needed:
                        for dep in r.dependencies:
                            if dep not in needed:
                                needed.add(dep)
                                changed = True
            needed_cache[cache_key] = needed

        for rule in ordered:
            if rule.code not in needed:
                continue

            applies = rule.applies_to(operation)

            if not rule.enabled:
                outcomes[rule.code] = RuleOutcome(
                    rule_code=rule.code,
                    status=RuleStatus.INDETERMINADO,
                    indeterminate_count=1,
                )
                continue

            if rule.parameters.get("require_dep_valid", False):
                blocked_dep = any(
                    outcomes.get(dep) is None or outcomes[dep].status != RuleStatus.VALIDO
                    for dep in rule.dependencies
                )
                if blocked_dep:
                    outcomes[rule.code] = RuleOutcome(
                        rule_code=rule.code,
                        status=RuleStatus.INDETERMINADO,
                        findings=[],
                        indeterminate_count=1,
                    )
                    continue

            fn = self.evaluators.get(rule.evaluator_id)
            if fn is None:
                raise KeyError(f"No evaluator registered for '{rule.evaluator_id}' (rule {rule.code})")

            result = fn(snapshot, rule, self.policy, operation, outcomes)
            findings_tuple = tuple(result.findings)
            status = RuleStatus.ERROR if findings_tuple else result.status

            outcomes[rule.code] = RuleOutcome(
                rule_code=rule.code,
                status=status,
                findings=list(findings_tuple),
                indeterminate_count=result.indeterminate_count,
            )
            if applies and _module_selected(rule) and findings_tuple:
                collected_findings.extend(findings_tuple)

        summary = {
            "total": len(collected_findings),
            "vacio": sum(1 for f in collected_findings if f.severity == Severity.VACIO),
            "advertencia": sum(1 for f in collected_findings if f.severity == Severity.ADVERTENCIA),
            "alerta": sum(1 for f in collected_findings if f.severity == Severity.ALERTA),
            "blocking": sum(1 for f in collected_findings if f.blocking),
        }

        can_save = summary["blocking"] == 0
        out_derived = dict(derived) if derived is not None else {"proyecto": snapshot.proyecto}
        return TaladroValidationResult(
            request_id=request_id,
            draft_revision=draft_revision,
            ruleset_version=ruleset_version or self.policy.version,
            can_save=can_save,
            findings=collected_findings,
            outcomes=outcomes,
            summary=summary,
            derived=out_derived,
        )
