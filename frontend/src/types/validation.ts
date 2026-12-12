/** Shared validation alert types consumed by views, grids, and ValidationPanel (SSOT UI representation). */
export type QaQcSeverity = 'CRITICA' | 'ADVERTENCIA';

export interface QaQcAlert {
  fieldId: string;
  type: 'CRITICA' | 'ADVERTENCIA' | 'VACIO';
  message: string;
  ruleId: string;
  section: string;
}

export interface ValidationAlert {
  type: 'CRITICAL' | 'WARNING' | 'VACIO' | 'CRITICA' | 'ADVERTENCIA' | 'ALERTA';
  field?: string;
  fieldId?: string;
  section?: string;
  message: string;
  corridaIndex?: number;
  surveyIndex?: number;
}
