import { LOGUEO_POLICY } from '../../../utils/generated/logueoPolicy.generated';
import { parseScalarState } from '../../../utils/numericCell';
import { normalizeSeverityKey, type QaqcSeverityFilter } from '../../../utils/qaqcHelpers';
import type { ValidationAlert } from '../../../types/validation';

export type AlertCellPrefix = 'lgg-cell' | 'struct-cell' | 'plt-cell';

export const STRUCTURE_VISUAL_META: Record<
  string,
  { color: string; label: string; short: string }
> = {
  JN: { color: '#0ea5e9', label: 'Junta', short: 'JN' },
  'F-10': { color: '#f97316', label: 'Falla < 10 cm', short: 'F-10' },
  'F+10': { color: '#ef4444', label: 'Falla > 10 cm', short: 'F+10' },
  SZ: { color: '#dc2626', label: 'Zona de Cizalla', short: 'SZ' },
  RF: { color: '#eab308', label: 'Roca Fracturada', short: 'RF' },
  VN: { color: '#a855f7', label: 'Vena', short: 'VN' },
  CON: { color: '#14b8a6', label: 'Contacto', short: 'CON' },
  BED: { color: '#6366f1', label: 'Estratos', short: 'BED' },
  Dq: { color: '#ec4899', label: 'Dique', short: 'Dq' },
  DQ: { color: '#ec4899', label: 'Dique', short: 'Dq' },
  SE: { color: '#64748b', label: 'Sin estructuras', short: 'SE' },
};

export const WEATHERING_LABELS: Record<string, string> = {
  UWF: 'Fresca (UWF)',
  SWD: 'Ligeramente meteorizada (SWD)',
  MWM: 'Moderadamente meteorizada (MWM)',
  HWA: 'Altamente meteorizada (HWA)',
  CWC: 'Completamente meteorizada (CWC)',
  RS: 'Suelo residual (RS)',
};

export const ROUGHNESS_LABELS: Record<number, string> = {
  1: 'Escalonada rugosa',
  2: 'Escalonada lisa',
  3: 'Escalonada pulida',
  4: 'Ondulada rugosa',
  5: 'Ondulada lisa',
  6: 'Ondulada pulida',
  7: 'Planar rugosa',
  8: 'Planar lisa',
  9: 'Planar pulida',
};

export type RunSeverityKey = Exclude<QaqcSeverityFilter, 'ALL'>;

export function isBlockingSeverity(type: ValidationAlert['type']): boolean {
  return type === 'CRITICAL' || type === 'CRITICA' || type === 'ALERTA' || type === 'VACIO';
}

export function partitionRunAlerts(alerts: readonly ValidationAlert[]): {
  critical: ValidationAlert[];
  warning: ValidationAlert[];
  vacio: ValidationAlert[];
} {
  const critical: ValidationAlert[] = [];
  const warning: ValidationAlert[] = [];
  const vacio: ValidationAlert[] = [];
  for (const al of alerts) {
    const sev = normalizeSeverityKey(al.type);
    if (sev === 'CRITICA') critical.push(al);
    else if (sev === 'ADVERTENCIA') warning.push(al);
    else vacio.push(al);
  }
  return { critical, warning, vacio };
}

export function getPredominantRunSeverity(
  criticalCount: number,
  vacioCount: number,
  warningCount: number
): RunSeverityKey | null {
  if (criticalCount > 0) return 'CRITICA';
  if (vacioCount > 0) return 'VACIO';
  if (warningCount > 0) return 'ADVERTENCIA';
  return null;
}

export function isModuleAlertForRow(
  alert: ValidationAlert,
  prefix: AlertCellPrefix,
  rowIndex: number
): boolean {
  const fid = String(alert.fieldId || '');
  if (prefix === 'lgg-cell') {
    if (
      fid.startsWith('struct-') ||
      fid.startsWith('plt-') ||
      fid.startsWith('survey-') ||
      fid.startsWith('collar-')
    ) {
      return false;
    }
    if (fid.startsWith('lgg-cell-')) {
      const parts = fid.split('-');
      const parsed = parseInt(parts[parts.length - 1], 10);
      return parsed === rowIndex;
    }
    if (typeof alert.corridaIndex === 'number') {
      return alert.corridaIndex === rowIndex;
    }
    return false;
  }

  const legacyPrefix = prefix === 'struct-cell' ? 'struct-' : 'plt-';
  if (!fid.startsWith(`${prefix}-`) && !fid.startsWith(legacyPrefix)) {
    return false;
  }
  const parts = fid.split('-');
  const parsed = parseInt(parts[parts.length - 1], 10);
  return parsed === rowIndex;
}

export function getModuleRowAlerts(
  alerts: readonly ValidationAlert[],
  prefix: AlertCellPrefix,
  rowIndex: number
): ValidationAlert[] {
  return alerts.filter((a) => isModuleAlertForRow(a, prefix, rowIndex));
}

export function extractModuleAlertFieldName(
  alert: ValidationAlert,
  prefix?: AlertCellPrefix
): string | null {
  const fid = String(alert.fieldId || '');
  const cellPrefix =
    prefix && fid.startsWith(`${prefix}-`)
      ? prefix
      : fid.startsWith('lgg-cell-')
        ? 'lgg-cell'
        : fid.startsWith('struct-cell-')
          ? 'struct-cell'
          : fid.startsWith('plt-cell-')
            ? 'plt-cell'
            : null;

  if (cellPrefix) {
    const parts = fid.split('-');
    if (parts.length >= 4) return parts.slice(2, -1).join('-');
  }
  if (fid.startsWith('struct-') || fid.startsWith('plt-')) {
    const parts = fid.split('-');
    if (parts.length >= 3) return parts.slice(1, -1).join('-');
  }
  return alert.field ? String(alert.field) : null;
}

export function getModuleFieldAlerts(
  rowAlerts: readonly ValidationAlert[],
  field: string,
  prefix?: AlertCellPrefix
): ValidationAlert[] {
  return rowAlerts.filter((a) => extractModuleAlertFieldName(a, prefix) === field);
}

export function getSuggestedJrc10ForRugosity(rugosidad: unknown): number[] {
  const st = parseScalarState(rugosidad);
  if (st.status !== 'VALID' || st.value === null) return [];
  const key = String(Math.trunc(st.value));
  const map = LOGUEO_POLICY.compatibility.rugosity_jrc10 as Record<string, readonly number[]>;
  const list = map[key];
  return list ? [...list] : [];
}

export interface AllowedJrc10State {
  status: 'LOCKED_NO_RUG' | 'ONLY_SI' | 'OPTIONS';
  allowed: number[];
}

export function getAllowedJrc10State(rugosidad: unknown): AllowedJrc10State {
  const st = parseScalarState(rugosidad);
  if (st.status === 'NO_DATA') {
    return { status: 'ONLY_SI', allowed: [-1] };
  }
  if (st.status !== 'VALID' || st.value === null) {
    return { status: 'LOCKED_NO_RUG', allowed: [] };
  }
  const key = String(Math.trunc(st.value));
  const map = LOGUEO_POLICY.compatibility.rugosity_jrc10 as Record<string, readonly number[]>;
  const list = map[key];
  if (!list || list.length === 0) {
    return { status: 'LOCKED_NO_RUG', allowed: [] };
  }
  return { status: 'OPTIONS', allowed: [...list] };
}

export function getFilling2Availability(relleno1: unknown): {
  lockedToSi: boolean;
  blockedCode: string | null;
} {
  const raw = String(relleno1 ?? '').trim();
  const lower = raw.toLowerCase();
  if (!raw || raw === '-1' || lower === 'cwf') {
    return { lockedToSi: true, blockedCode: null };
  }
  return { lockedToSi: false, blockedCode: raw.toUpperCase() };
}

export function getContrastTextForHex(hexBg: string): '#0f172a' | '#ffffff' {
  const clean = hexBg.replace('#', '').trim();
  if (clean.length !== 6) return '#0f172a';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return '#0f172a';
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.54 ? '#0f172a' : '#ffffff';
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length !== 6) return `rgba(148, 163, 184, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(148, 163, 184, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formatDepth2(raw: unknown, emptyFallback = '—'): string {
  if (raw === null || raw === undefined || String(raw).trim() === '') return emptyFallback;
  const st = parseScalarState(raw);
  if (st.status === 'EMPTY') return emptyFallback;
  if (st.status === 'NO_DATA') return '-1';
  if (st.status === 'VALID' && st.value !== null) return st.value.toFixed(2);
  return String(raw).trim();
}

export function getResWeatheringCompat(
  resistencia: unknown,
  intemperismo: unknown
): 'VALIDO' | 'ADVERTENCIA' | 'ALERTA' | null {
  const r = String(resistencia ?? '').trim().toUpperCase();
  const w = String(intemperismo ?? '').trim().toUpperCase();
  if (!r || !w || r === '-1' || w === '-1') return null;
  const matrix = LOGUEO_POLICY.compatibility.resistance_weathering as Record<
    string,
    Record<string, 'VALIDO' | 'ADVERTENCIA' | 'ALERTA'>
  >;
  return matrix[r]?.[w] ?? null;
}

export function formatValueForInput(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  const st = parseScalarState(raw);
  if (st.status === 'EMPTY') return '';
  if (st.status === 'NO_DATA') return '-1';
  if (st.status === 'VALID' && st.value !== null) return String(st.value);
  return String(raw);
}
