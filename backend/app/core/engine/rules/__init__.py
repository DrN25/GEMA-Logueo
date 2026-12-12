"""
app.core.engine.rules
Inicializador mínimo conservado únicamente para reglas pesadas auxiliares (heavy_rules).
Las reglas operacionales LGG, ESTRUCTURAL, RMR, EOH, Collar/Survey y PLT viven en app.validation.
"""

from app.core.engine.registry import default_registry
from app.core.engine.rules.heavy_rules import (
    DependentFieldsIncompleteRule,
    ContinuousCrushedZoneAnomalyRule,
    AbruptCompetenceDropRule,
)


def register_all_rules(registry=default_registry):
    """Registra las reglas auxiliares en el catálogo legado si se invoca explícitamente."""
    registry.register(DependentFieldsIncompleteRule)
    registry.register(ContinuousCrushedZoneAnomalyRule)
    registry.register(AbruptCompetenceDropRule)


    # Reglas Avanzadas y de Lógica Pesada
    registry.register(DependentFieldsIncompleteRule)
    registry.register(ContinuousCrushedZoneAnomalyRule)
    registry.register(AbruptCompetenceDropRule)


# Auto-registro al importar el módulo
register_all_rules(default_registry)
