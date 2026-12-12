/**
 * Pure numeric cell parser, symmetric half-up rounding, and policy-backed bound validation.
 * Driven strictly by LOGUEO_POLICY.field_specs generated from backend SSOT.
 */
import { LOGUEO_POLICY } from './generated/logueoPolicy.generated';

export type ScalarStatus = 'EMPTY' | 'NO_DATA' | 'INVALID' | 'VALID';

export interface ScalarState {
  raw: unknown;
  status: ScalarStatus;
  value: number | null;
}

export interface NumericFieldSpec {
  kind: string;
  decimals?: number;
  int_digits?: number;
  min?: number;
  max?: number;
  allow_minus_one?: boolean;
  allow_negative?: boolean;
  mandatory?: boolean;
  strict_int?: boolean;
  readonly?: boolean;
  max_length?: number;
  uppercase?: boolean;
  pattern?: string;
}

export type NumericRejectionReason =
  | 'INVALID_FORMAT'
  | 'MINUS_ONE_FORBIDDEN'
  | 'NEGATIVE_NOT_ALLOWED'
  | 'NON_INTEGER'
  | 'MAX_DIGITS_EXCEEDED'
  | 'DECIMALS_EXCEEDED'
  | 'OUT_OF_RANGE'
  | 'MAX_LENGTH_EXCEEDED'
  | 'PATTERN_MISMATCH';

export interface TypingSanitizeResult {
  accepted: boolean;
  value: string;
  reason?: NumericRejectionReason;
  message?: string;
}

export interface NumericConfirmationResult {
  ok: boolean;
  status: ScalarStatus;
  value: number | null;
  reason?: NumericRejectionReason;
  message?: string;
}

export type PolicyModuleKey = keyof typeof LOGUEO_POLICY.field_specs;

const NULL_TOKENS = new Set(['NONE', 'NULL', 'NAN', 'N/A', 'UNDEFINED']);

function parsePositiveDecimalString(absNum: number): { digits: string; scale: number } {
  const raw = absNum.toString();
  if (raw.includes('e') || raw.includes('E')) {
    const [mantissa, expStr] = raw.toLowerCase().split('e');
    const exp = Number.parseInt(expStr, 10);
    const [intPart, fracPart = ''] = mantissa.split('.');
    const combined = `${intPart}${fracPart}`;
    const fracLen = fracPart.length;
    const netShift = exp - fracLen;
    if (netShift >= 0) {
      return { digits: `${combined}${'0'.repeat(netShift)}`, scale: 0 };
    }
    return { digits: combined, scale: -netShift };
  }
  const [intPart, fracPart = ''] = raw.split('.');
  return { digits: `${intPart}${fracPart}`, scale: fracPart.length };
}

/**
 * Symmetric half-up rounding matching backend `round_half_up(val, decimals)` and Excel ROUND.
 * Rounds halves away from zero: roundHalfUp(2.5, 0) === 3, roundHalfUp(-2.5, 0) === -3,
 * roundHalfUp(1.005, 2) === 1.01.
 */
export function roundHalfUp(value: number, decimals = 0): number {
  if (!Number.isFinite(value)) return 0;
  if (value === 0) return 0;

  const sign = value < 0 ? -1 : 1;
  const absVal = Math.abs(value);
  // Pre-snap binary float noise around 12 decimal places (matches Decimal(str(round(f, 10))) intent)
  const cleanAbs = Number(absVal.toFixed(12));
  const { digits, scale } = parsePositiveDecimalString(cleanAbs);

  const safeDecimals = Math.max(0, Math.trunc(decimals));
  if (scale <= safeDecimals) {
    const out = sign * Number(absVal.toFixed(safeDecimals));
    return Object.is(out, -0) ? 0 : out;
  }

  const cutIdx = digits.length - (scale - safeDecimals);
  const kept = cutIdx > 0 ? digits.slice(0, cutIdx) : '0';
  const nextDigit = cutIdx >= 0 && cutIdx < digits.length ? Number(digits[cutIdx]) : 0;

  let scaledInt = BigInt(kept);
  if (nextDigit >= 5) {
    scaledInt += 1n;
  }

  const result = sign * (Number(scaledInt) / 10 ** safeDecimals);
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Parse raw cell/input into explicit 4-state ScalarState without coercing '', '-1', or malformed text to 0.
 */
export function parseScalarState(raw: unknown, allowNullLiteralsAsEmpty = false): ScalarState {
  if (raw === null || raw === undefined) {
    return { raw, status: 'EMPTY', value: null };
  }
  if (typeof raw === 'boolean') {
    return { raw, status: 'INVALID', value: null };
  }
  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) {
      return { raw, status: 'EMPTY', value: null };
    }
    if (!Number.isFinite(raw)) {
      return { raw, status: 'INVALID', value: null };
    }
    if (Math.abs(raw + 1) < 1e-9) {
      return { raw, status: 'NO_DATA', value: -1 };
    }
    return { raw, status: 'VALID', value: Object.is(raw, -0) ? 0 : raw };
  }

  const text = String(raw).trim();
  if (text === '') {
    return { raw: '', status: 'EMPTY', value: null };
  }
  if (allowNullLiteralsAsEmpty && NULL_TOKENS.has(text.toUpperCase())) {
    return { raw, status: 'EMPTY', value: null };
  }

  // Reject locale decimal commas/semicolons, whitespace inside token, or hex/binary/infinity
  if (/[,;\s]/.test(text) || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(text)) {
    return { raw, status: 'INVALID', value: null };
  }

  const parsed = Number(text);
  if (!Number.isFinite(parsed)) {
    return { raw, status: 'INVALID', value: null };
  }
  if (Math.abs(parsed + 1) < 1e-9) {
    return { raw, status: 'NO_DATA', value: -1 };
  }
  return { raw, status: 'VALID', value: Object.is(parsed, -0) ? 0 : parsed };
}

export function getFieldSpec(module: PolicyModuleKey, field: string): NumericFieldSpec | null {
  const modSpecs = LOGUEO_POLICY.field_specs[module] as Record<string, NumericFieldSpec> | undefined;
  return modSpecs?.[field] ?? null;
}

/**
 * Confirm user numeric input against an explicit FieldSpec.
 * Rejects pre-rounding negatives, enforces strict integer mode, applies symmetric roundHalfUp,
 * and validates post-rounding integer digit count & bounds with zero silent clamping.
 */
export function confirmNumericWithSpec(
  raw: unknown,
  spec: NumericFieldSpec
): NumericConfirmationResult {
  const parsed = parseScalarState(raw);

  if (parsed.status === 'EMPTY') {
    return { ok: true, status: 'EMPTY', value: null };
  }

  if (parsed.status === 'INVALID' || parsed.value === null) {
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'INVALID_FORMAT',
      message: 'Formato numérico inválido.',
    };
  }

  if (parsed.status === 'NO_DATA') {
    if (spec.allow_minus_one && !spec.allow_negative) {
      return { ok: true, status: 'NO_DATA', value: -1 };
    }
    if (spec.allow_negative || (spec.min !== undefined && spec.min <= -1)) {
      if (spec.min !== undefined && -1 < spec.min) {
        return {
          ok: false,
          status: 'INVALID',
          value: null,
          reason: 'OUT_OF_RANGE',
          message: `El valor mínimo permitido es ${spec.min}.`,
        };
      }
      if (spec.max !== undefined && -1 > spec.max) {
        return {
          ok: false,
          status: 'INVALID',
          value: null,
          reason: 'OUT_OF_RANGE',
          message: `El valor máximo permitido es ${spec.max}.`,
        };
      }
      return { ok: true, status: 'NO_DATA', value: -1 };
    }
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'MINUS_ONE_FORBIDDEN',
      message: 'Este campo no acepta -1.',
    };
  }

  const num = parsed.value;

  // Reject ANY negative value BEFORE rounding when negatives are forbidden (so -0.0001 cannot silently become 0)
  if (num < 0 && !spec.allow_negative) {
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'NEGATIVE_NOT_ALLOWED',
      message: 'No se permiten valores negativos en este campo.',
    };
  }

  const decimals = spec.decimals ?? 2;
  const requireInt = Boolean(spec.strict_int) || decimals === 0;
  if (requireInt && !Number.isInteger(num)) {
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'NON_INTEGER',
      message: 'Este campo solo acepta números enteros.',
    };
  }

  const rounded = requireInt ? Math.trunc(num) : roundHalfUp(num, decimals);

  if (spec.int_digits !== undefined) {
    const limit = 10 ** spec.int_digits;
    if (Math.trunc(Math.abs(rounded)) >= limit) {
      return {
        ok: false,
        status: 'INVALID',
        value: null,
        reason: 'MAX_DIGITS_EXCEEDED',
        message: `El valor (${rounded}) supera el máximo de ${spec.int_digits} dígito(s) entero(s).`,
      };
    }
  }

  if (spec.min !== undefined && rounded < spec.min) {
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'OUT_OF_RANGE',
      message: `El valor mínimo permitido es ${spec.min}.`,
    };
  }

  if (spec.max !== undefined && rounded > spec.max) {
    return {
      ok: false,
      status: 'INVALID',
      value: null,
      reason: 'OUT_OF_RANGE',
      message: `El valor máximo permitido es ${spec.max}.`,
    };
  }

  return { ok: true, status: 'VALID', value: rounded };
}

export function confirmNumericInput(
  raw: unknown,
  module: PolicyModuleKey,
  field: string
): NumericConfirmationResult {
  const spec = getFieldSpec(module, field);
  if (!spec) {
    throw new Error(`Unknown numeric field spec: ${String(module)}.${field}`);
  }
  return confirmNumericWithSpec(raw, spec);
}

export function stepToDecimals(step?: string | number): number {
  if (step === undefined || step === null) return 2;
  const s = String(step).trim();
  const dot = s.indexOf('.');
  if (dot === -1) {
    return s === '1' ? 0 : 2;
  }
  return Math.max(0, s.length - dot - 1);
}

export interface GridCommitDecision {
  accepted: boolean;
  nextValue: number | string;
  rejectionMessage?: string;
}

/**
 * UI grid cell commit controller:
 * - EMPTY commits '' (never 0 or -1)
 * - Valid / NO_DATA (-1 if allowed) commits rounded numeric value
 * - Invalid input (negative not allowed, decimal on int field, digits > int_digits, out of bounds, non-numeric)
 *   is REJECTED without silent clamping or converting to -1/0, preserving previousValue in UI.
 */
export function resolveGridNumericCommit(
  rawStr: string,
  spec: NumericFieldSpec,
  previousValue: unknown
): GridCommitDecision {
  const res = confirmNumericWithSpec(rawStr, spec);
  if (res.status === 'EMPTY') {
    return { accepted: true, nextValue: '' };
  }
  if (res.ok && res.value !== null) {
    return { accepted: true, nextValue: res.value };
  }
  return {
    accepted: false,
    nextValue: (previousValue ?? '') as number | string,
    rejectionMessage: res.message || 'Valor inválido.',
  };
}

/**
 * Live keystroke filter for numeric inputs driven by SSOT NumericFieldSpec.
 * Enforces allowed sign (- / -1), integer vs decimal mode, max decimals, max integer digits,
 * and immediate min/max bounds while still allowing intermediate partial typing states ('-', '0.').
 */
export function sanitizeNumericTyping(
  rawInput: string,
  spec: NumericFieldSpec
): TypingSanitizeResult {
  if (rawInput === '') {
    return { accepted: true, value: '' };
  }

  if (rawInput.includes(',')) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'INVALID_FORMAT',
      message: 'Use punto (.) para decimales.',
    };
  }

  if (/\s/.test(rawInput)) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'INVALID_FORMAT',
      message: 'No se permiten espacios en campos numéricos.',
    };
  }

  const decimals = spec.decimals ?? 2;
  const requireInt = Boolean(spec.strict_int) || decimals === 0;

  if (requireInt && rawInput.includes('.')) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'NON_INTEGER',
      message: 'Este campo solo admite números enteros (sin decimales).',
    };
  }

  const normalized =
    rawInput === '.' ? '0.' : rawInput === '-.' ? '-0.' : rawInput;

  if (!/^-?\d*(\.\d*)?$/.test(normalized)) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'INVALID_FORMAT',
      message: 'Solo se admiten caracteres numéricos.',
    };
  }

  const isNeg = normalized.startsWith('-');
  const allowsAnyNeg = Boolean(spec.allow_negative) || (spec.min !== undefined && spec.min < -1);
  const allowsMinusOne = Boolean(spec.allow_minus_one);

  if (isNeg) {
    if (!allowsAnyNeg && !allowsMinusOne) {
      return {
        accepted: false,
        value: rawInput,
        reason: 'NEGATIVE_NOT_ALLOWED',
        message: 'No se permiten valores negativos en este campo.',
      };
    }
    if (!allowsAnyNeg && allowsMinusOne) {
      if (normalized !== '-' && normalized !== '-1') {
        return {
          accepted: false,
          value: rawInput,
          reason: 'NEGATIVE_NOT_ALLOWED',
          message: 'En este campo solo se permite -1 (S/D), no otros negativos.',
        };
      }
      return { accepted: true, value: normalized };
    }
    if (normalized === '-') {
      return { accepted: true, value: '-' };
    }
  }

  const unsigned = isNeg ? normalized.slice(1) : normalized;
  const [intPart = '', fracPart] = unsigned.split('.');

  if (!requireInt && fracPart !== undefined && fracPart.length > decimals) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'DECIMALS_EXCEEDED',
      message: `Máximo ${decimals} decimal(es) permitido(s).`,
    };
  }

  if (spec.int_digits !== undefined && intPart.length > spec.int_digits) {
    return {
      accepted: false,
      value: rawInput,
      reason: 'MAX_DIGITS_EXCEEDED',
      message: `Máximo ${spec.int_digits} dígito(s) entero(s).`,
    };
  }

  if (unsigned !== '') {
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      if (spec.max !== undefined && parsed > spec.max) {
        return {
          accepted: false,
          value: rawInput,
          reason: 'OUT_OF_RANGE',
          message: `El valor máximo permitido es ${spec.max}.`,
        };
      }
      if (isNeg && spec.min !== undefined && parsed < spec.min) {
        return {
          accepted: false,
          value: rawInput,
          reason: 'OUT_OF_RANGE',
          message: `El valor mínimo permitido es ${spec.min}.`,
        };
      }
      if (
        !isNeg &&
        spec.min !== undefined &&
        spec.min >= 1 &&
        (spec.max === undefined || spec.max < 10) &&
        normalized === '0'
      ) {
        return {
          accepted: false,
          value: rawInput,
          reason: 'OUT_OF_RANGE',
          message: `El valor mínimo permitido es ${spec.min}.`,
        };
      }
    }
  }

  return { accepted: true, value: normalized };
}

/**
 * Live keystroke filter for text inputs (uppercase, max_length, optional regex pattern).
 */
export function sanitizeTextTyping(
  rawInput: string,
  spec: NumericFieldSpec | null,
  options?: { multiline?: boolean }
): TypingSanitizeResult {
  let next = options?.multiline ? rawInput : rawInput.replace(/[\r\n]+/g, ' ');
  if (spec?.uppercase) {
    next = next.toUpperCase();
  }
  if (spec?.pattern && next !== '') {
    const regex = new RegExp(spec.pattern);
    if (!regex.test(next)) {
      return {
        accepted: false,
        value: rawInput,
        reason: 'PATTERN_MISMATCH',
        message: 'Formato inválido (solo entero positivo o rango, ej. 34-35).',
      };
    }
  }
  if (spec?.max_length !== undefined && next.length > spec.max_length) {
    const isPasteOverflow = next.length - spec.max_length > 1;
    if (isPasteOverflow) {
      return {
        accepted: true,
        value: next.slice(0, spec.max_length),
        reason: 'MAX_LENGTH_EXCEEDED',
        message: `Se limitó al máximo de ${spec.max_length} caracteres.`,
      };
    }
    return {
      accepted: false,
      value: rawInput,
      reason: 'MAX_LENGTH_EXCEEDED',
      message: `Máximo ${spec.max_length} caracteres permitidos.`,
    };
  }
  return { accepted: true, value: next };
}

