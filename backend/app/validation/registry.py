"""Rule registry for SSOT validation definitions with dependency and uniqueness validation."""
from __future__ import annotations

from collections import OrderedDict
from typing import Any, Dict, Iterable, List, Optional, Tuple

from app.validation.contracts import Operation, RuleSpec


class ValidationRegistry:
    """In-memory catalog of single-source RuleSpec definitions."""

    def __init__(self, rules: Optional[Iterable[RuleSpec]] = None) -> None:
        self._rules: "OrderedDict[str, RuleSpec]" = OrderedDict()
        if rules:
            self.register_many(rules)

    def register(self, rule: RuleSpec) -> RuleSpec:
        if rule.code in self._rules:
            raise ValueError(f"Duplicate rule code registered: {rule.code}")
        self._rules[rule.code] = rule
        return rule

    def register_many(self, rules: Iterable[RuleSpec]) -> None:
        for rule in rules:
            self.register(rule)

    def get(self, code: str) -> RuleSpec:
        return self._rules[code]

    def __contains__(self, code: object) -> bool:
        return code in self._rules

    def __len__(self) -> int:
        return len(self._rules)

    def all(self) -> Tuple[RuleSpec, ...]:
        return tuple(self._rules.values())

    def for_operation(self, operation: Operation) -> Tuple[RuleSpec, ...]:
        return tuple(r for r in self.ordered_rules() if r.applies_to(operation))

    def validate_definitions(self) -> None:
        """Verify all rule dependencies exist and form a DAG."""
        for rule in self._rules.values():
            for dep in rule.dependencies:
                if dep not in self._rules:
                    raise ValueError(f"Rule '{rule.code}' declares unknown dependency '{dep}'")
        # Also checks cycles via topological sort
        self.ordered_rules()

    def ordered_rules(self, operation: Optional[Operation] = None) -> Tuple[RuleSpec, ...]:
        """Return rules ordered topologically (dependencies before dependents)."""
        visiting: set[str] = set()
        visited: set[str] = set()
        ordered: List[RuleSpec] = []

        def visit(code: str) -> None:
            if code in visited:
                return
            if code in visiting:
                raise ValueError(f"Cyclic rule dependency detected involving '{code}'")
            if code not in self._rules:
                raise ValueError(f"Unknown rule dependency '{code}'")
            visiting.add(code)
            rule = self._rules[code]
            for dep in rule.dependencies:
                visit(dep)
            visiting.remove(code)
            visited.add(code)
            ordered.append(rule)

        for code in self._rules:
            visit(code)

        if operation is None:
            return tuple(ordered)
        return tuple(r for r in ordered if r.applies_to(operation))

    def to_catalog_list(self) -> List[Dict[str, Any]]:
        """Serialize metadata for GET /api/validation/rules."""
        items: List[Dict[str, Any]] = []
        for rule in self.ordered_rules():
            consumer_sev = getattr(rule, "consumer_severities", {})
            items.append({
                "code": rule.code,
                "back_code": rule.back_code,
                "legacy_code": rule.legacy_code,
                "name": rule.name,
                "module": rule.module,
                "field": rule.field,
                "severity": rule.severity.value,
                "consumer_severities": {op.value: sev.value for op, sev in consumer_sev.items()},
                "evaluator_id": rule.evaluator_id,
                "scope": [s.value for s in rule.scope],
                "operations": [op.value for op in rule.operations],
                "dependencies": list(rule.dependencies),
                "parameters": dict(rule.parameters),
                "enabled": rule.enabled,
            })
        return items
