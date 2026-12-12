import { describe, expect, it, vi } from 'vitest';
import { LOGUEO_POLICY } from '../../src/utils/generated/logueoPolicy.generated';
import {
  confirmNumericInput,
  parseScalarState,
  roundHalfUp,
} from '../../src/utils/numericCell';
import {
  fetchTaladroPreview,
  fetchValidationRules,
  isPreviewResponseCurrent,
  StaleValidationResponseError,
  type TaladroPreviewResponse,
} from '../../src/services/validationApi';

describe('Phase 0 SSOT Policy & Numeric Cell Controller', () => {
  it('loads exact Ferrobamba & Chalcobamba catalogs and policy limits from SSOT', () => {
    expect(LOGUEO_POLICY.version).toBe('2026-12-11.v1');
    expect(LOGUEO_POLICY.projects.ferrobamba.combinations).toHaveLength(105);
    expect(LOGUEO_POLICY.projects.chalcobamba.combinations).toHaveLength(101);
    expect(LOGUEO_POLICY.thresholds.max_run_length_m).toBe(1.6);

    const lggSpecs = LOGUEO_POLICY.field_specs.lgg as Record<string, unknown>;
    expect(lggSpecs.orientacion).toBeUndefined();
    expect(lggSpecs.offset).toBeUndefined();
    expect(LOGUEO_POLICY.field_specs.lgg.turno.excel_only).toBe(true);
    expect(LOGUEO_POLICY.field_specs.lgg.frac_nat.strict_int).toBe(true);
    expect(LOGUEO_POLICY.field_specs.lgg.frac_nat.max).toBe(99);
    expect(LOGUEO_POLICY.field_specs.lgg.rec_m.int_digits).toBe(1);
    expect(LOGUEO_POLICY.field_specs.lgg.rec_m.allow_minus_one).toBe(false);
  });

  it('matches Python symmetric half-up rounding semantics', () => {
    expect(roundHalfUp(2.5, 0)).toBe(3);
    expect(roundHalfUp(-2.5, 0)).toBe(-3);
    expect(roundHalfUp(1.005, 2)).toBe(1.01);
    expect(roundHalfUp(1.015, 2)).toBe(1.02);
    expect(roundHalfUp(-0.004, 2)).toBe(0);
    expect(roundHalfUp(0, 2)).toBe(0);
  });

  it('distinguishes EMPTY, NO_DATA (-1), INVALID, and VALID states explicitly', () => {
    expect(parseScalarState('')).toEqual({ raw: '', status: 'EMPTY', value: null });
    expect(parseScalarState('   ')).toEqual({ raw: '', status: 'EMPTY', value: null });
    expect(parseScalarState(null)).toEqual({ raw: null, status: 'EMPTY', value: null });
    expect(parseScalarState('-1.0')).toEqual({ raw: '-1.0', status: 'NO_DATA', value: -1 });
    expect(parseScalarState(-1)).toEqual({ raw: -1, status: 'NO_DATA', value: -1 });
    expect(parseScalarState(0).status).toBe('VALID');
    expect(parseScalarState(0).value).toBe(0);
    expect(parseScalarState('1,25').status).toBe('INVALID');
    expect(parseScalarState('abc').status).toBe('INVALID');
  });

  it('enforces pre-rounding negative rejection, strict ints, digit caps, and bounds without clamping', () => {
    // Empty stays null rather than becoming 0
    expect(confirmNumericInput('', 'lgg', 'rec_m')).toEqual({
      ok: true,
      status: 'EMPTY',
      value: null,
    });

    // -1 allowed where policy enables allow_minus_one, rejected otherwise
    expect(confirmNumericInput('-1', 'lgg', 'rqd_m')).toEqual({
      ok: true,
      status: 'NO_DATA',
      value: -1,
    });
    expect(confirmNumericInput('-1', 'lgg', 'rec_m').reason).toBe('MINUS_ONE_FORBIDDEN');

    // Pre-rounding negative rejection (-0.0001 cannot silently round to 0)
    expect(confirmNumericInput('-0.0001', 'lgg', 'rec_m').reason).toBe('NEGATIVE_NOT_ALLOWED');

    // Post-rounding max integer digits check (9.999 -> 10.00 exceeds int_digits=1; no silent clamp to 9.99)
    expect(confirmNumericInput('9.999', 'lgg', 'rec_m').reason).toBe('MAX_DIGITS_EXCEEDED');
    expect(confirmNumericInput('1.235', 'lgg', 'rec_m')).toEqual({
      ok: true,
      status: 'VALID',
      value: 1.24,
    });

    // Strict integer enforcement & range bounds
    expect(confirmNumericInput('1.5', 'lgg', 'frac_nat').reason).toBe('NON_INTEGER');
    expect(confirmNumericInput('4.0', 'lgg', 'frac_nat')).toEqual({
      ok: true,
      status: 'VALID',
      value: 4,
    });
    expect(confirmNumericInput('100', 'lgg', 'frac_nat').reason).toBe('MAX_DIGITS_EXCEEDED');
    expect(confirmNumericInput('7', 'est', 'forma').reason).toBe('OUT_OF_RANGE');
    expect(confirmNumericInput('1999', 'lgg', 'campana').reason).toBe('OUT_OF_RANGE');
    expect(confirmNumericInput('2026', 'lgg', 'campana').value).toBe(2026);
  });

  it('rejects stale preview responses by request_id, draft_revision, or ruleset_version', async () => {
    const baseResponse: TaladroPreviewResponse = {
      request_id: 'req-1',
      draft_revision: 5,
      ruleset_version: '2026-12-11.v1+abc',
      status: 'complete',
      can_save: true,
      summary: { total: 0, vacio: 0, advertencia: 0, alerta: 0, blocking: 0 },
      issues: [],
      indeterminate_rules: [],
      derived: { proyecto: 'ferrobamba' },
    };

    expect(
      isPreviewResponseCurrent(baseResponse, {
        requestId: 'req-1',
        draftRevision: 5,
        expectedRulesetVersion: '2026-12-11.v1+abc',
      })
    ).toBe(true);

    expect(
      isPreviewResponseCurrent(baseResponse, { requestId: 'req-2', draftRevision: 5 })
    ).toBe(false);
    expect(
      isPreviewResponseCurrent(baseResponse, { requestId: 'req-1', draftRevision: 6 })
    ).toBe(false);
    expect(
      isPreviewResponseCurrent(baseResponse, {
        requestId: 'req-1',
        draftRevision: 5,
        expectedRulesetVersion: 'different',
      })
    ).toBe(false);

    const mockFetch = vi.fn(async () => ({
      ok: true,
      json: async () => baseResponse,
    })) as unknown as typeof fetch;

    await expect(
      fetchTaladroPreview({ name: 'FE-01' }, {
        requestId: 'req-2',
        draftRevision: 5,
        fetchImpl: mockFetch,
      })
    ).rejects.toBeInstanceOf(StaleValidationResponseError);

    const okResult = await fetchTaladroPreview({ name: 'FE-01' }, {
      requestId: 'req-1',
      draftRevision: 5,
      fetchImpl: mockFetch,
    });
    expect(okResult.can_save).toBe(true);

    const rulesFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ruleset_version: 'v1', policy_version: 'v1', count: 0, rules: [] }),
    })) as unknown as typeof fetch;
    const rules = await fetchValidationRules({ fetchImpl: rulesFetch });
    expect(rules.policy_version).toBe('v1');
  });
});
