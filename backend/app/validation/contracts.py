"""Pure contracts and domain dataclasses for the SSOT validation engine."""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from enum import Enum
from typing import Any, Dict, List, Mapping, Optional, Tuple


class FieldStatus(str, Enum):
    EMPTY = "EMPTY"
    NO_DATA = "NO_DATA"      # Exact -1 ("SIN INFORMACIÓN")
    INVALID = "INVALID"      # Malformed / non-numeric / out-of-type
    VALID = "VALID"


@dataclass(frozen=True)
class PreparedField:
    raw: Any
    status: FieldStatus
    value: Any = None

    @property
    def is_empty(self) -> bool:
        return self.status == FieldStatus.EMPTY

    @property
    def is_no_data(self) -> bool:
        return self.status == FieldStatus.NO_DATA

    @property
    def is_invalid(self) -> bool:
        return self.status == FieldStatus.INVALID

    @property
    def is_valid(self) -> bool:
        return self.status == FieldStatus.VALID


class RuleStatus(str, Enum):
    VALIDO = "VALIDO"
    ERROR = "ERROR"
    INDETERMINADO = "INDETERMINADO"


class Severity(str, Enum):
    VACIO = "VACIO"
    ADVERTENCIA = "ADVERTENCIA"
    ALERTA = "ALERTA"


class Scope(str, Enum):
    UI = "UI"
    FRONT = "Front"
    BACK = "Back"


class Operation(str, Enum):
    PREVIEW = "preview"
    SAVE = "save"
    EXCEL_REVIEW = "excel_review"


@dataclass(frozen=True)
class RuleSpec:
    """Single source definition for one validation rule across Front, Save, and Back."""
    code: str
    name: str
    module: str
    field: str
    severity: Severity
    evaluator_id: str
    back_code: Optional[str] = None
    legacy_code: Optional[str] = None
    scope: Tuple[Scope, ...] = (Scope.FRONT, Scope.BACK)
    operations: Tuple[Operation, ...] = (Operation.PREVIEW, Operation.SAVE, Operation.EXCEL_REVIEW)
    dependencies: Tuple[str, ...] = ()
    parameters: Dict[str, Any] = field(default_factory=dict)
    enabled: bool = True

    def code_for(self, operation: Operation) -> str:
        if operation == Operation.EXCEL_REVIEW and self.back_code:
            return self.back_code
        return self.code

    def severity_for(self, operation: Operation) -> Severity:
        return self.severity

    def applies_to(self, operation: Operation) -> bool:
        if not self.enabled or operation not in self.operations:
            return False
        if operation in (Operation.PREVIEW, Operation.SAVE):
            return Scope.FRONT in self.scope
        if operation == Operation.EXCEL_REVIEW:
            return Scope.BACK in self.scope
        return False


@dataclass(frozen=True)
class ConsumerRule(RuleSpec):
    """Rule with explicit severity override per consumer operation without duplicating the rule."""
    consumer_severities: Dict[Operation, Severity] = field(default_factory=dict)

    def severity_for(self, operation: Operation) -> Severity:
        return self.consumer_severities.get(operation, self.severity)


@dataclass(frozen=True)
class RuleFinding:
    """Normalized anomaly emitted by an evaluator (compatible with both Front preview UI and Back Excel)."""
    rule_code: str
    rule_name: str
    module: str
    field: str
    severity: Severity
    mensaje: str
    valor_actual: Any = None
    row_index: Optional[int] = None
    row_excel: int = 0
    entity_id: str = "header"
    celda_padre: str = ""
    celda_hija: str = ""
    field_id: str = ""
    legacy_code: Optional[str] = None
    campania: str = "N/A"
    geotecnico: str = "N/A"
    sector_geotecnico: str = "N/A"

    @property
    def blocking(self) -> bool:
        return self.severity in (Severity.VACIO, Severity.ALERTA)

    def to_front_dict(self) -> Dict[str, Any]:
        return {
            "rule_id": self.rule_code,
            "ruleId": self.rule_code,
            "rule_name": self.rule_name,
            "legacy_code": self.legacy_code,
            "module": self.module,
            "field": self.field,
            "fieldId": self.field_id,
            "row_index": self.row_index,
            "entity_id": self.entity_id,
            "severity": self.severity.value,
            "type": self.severity.value,
            "blocking": self.blocking,
            "message": self.mensaje,
            "observed_value": self.valor_actual,
        }

    def to_back_dict(self) -> Dict[str, Any]:
        return {
            "fila_excel": self.row_excel,
            "celda_padre": self.celda_padre,
            "celda_hija": self.celda_hija,
            "columna": self.field,
            "valor_actual": self.valor_actual,
            "tipo_incidencia": self.severity.value,
            "mensaje": self.mensaje,
            "campania": self.campania or "N/A",
            "geotecnico": self.geotecnico or "N/A",
            "sector_geotecnico": self.sector_geotecnico or "N/A",
            "modulo": self.module,
            "rule_code": self.rule_code,
            "rule_name": self.rule_name,
            "legacy_code": self.legacy_code,
        }


@dataclass
class ValidationSnapshot:
    """Framework-agnostic snapshot built either from web/API payload or Excel sheets."""
    taladro: str
    proyecto: str = "ferrobamba"
    collar: Dict[str, Any] = field(default_factory=dict)
    surveys: List[Dict[str, Any]] = field(default_factory=list)
    lgg_runs: List[Dict[str, Any]] = field(default_factory=list)
    est_structures: List[Dict[str, Any]] = field(default_factory=list)
    rmr_rows: List[Dict[str, Any]] = field(default_factory=list)
    ensayos_plt: List[Dict[str, Any]] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass
class RuleOutcome:
    """Explicit tri-state outcome per rule code (supports testing INDETERMINADO directly)."""
    rule_code: str
    status: RuleStatus
    findings: List[RuleFinding] = field(default_factory=list)
    indeterminate_count: int = 0


@dataclass
class TaladroValidationResult:
    request_id: str
    draft_revision: int
    ruleset_version: str
    can_save: bool
    findings: List[RuleFinding]
    outcomes: Dict[str, RuleOutcome]
    summary: Dict[str, int]
    derived: Dict[str, Any] = field(default_factory=dict)

    def to_preview_response(self) -> Dict[str, Any]:
        return {
            "request_id": self.request_id,
            "draft_revision": self.draft_revision,
            "ruleset_version": self.ruleset_version,
            "status": "complete",
            "can_save": self.can_save,
            "summary": self.summary,
            "issues": [f.to_front_dict() for f in self.findings],
            "indeterminate_rules": sorted(
                code for code, out in self.outcomes.items() if out.status == RuleStatus.INDETERMINADO
            ),
            "derived": self.derived,
        }
