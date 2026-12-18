/**
 * HTTP client for SSOT real-time taladro validation preview and rules catalog.
 * Guards against out-of-order / stale responses using request_id, draft_revision, and ruleset_version.
 */

const API_BASE: string = (import.meta as unknown as { env?: { VITE_API_BASE?: string } }).env?.VITE_API_BASE || '';

export type ValidationSeverity = 'VACIO' | 'ADVERTENCIA' | 'ALERTA';

export interface ValidationIssue {
  rule_id: string;
  ruleId: string;
  rule_name: string;
  legacy_code: string | null;
  module: string;
  field: string;
  fieldId: string;
  row_index: number | null;
  entity_id: string;
  severity: ValidationSeverity;
  type: ValidationSeverity;
  blocking: boolean;
  message: string;
  observed_value: unknown;
}

export interface ValidationSummary {
  total: number;
  vacio: number;
  advertencia: number;
  alerta: number;
  blocking: number;
}

export interface TaladroPreviewResponse {
  request_id: string;
  draft_revision: number;
  ruleset_version: string;
  status: string;
  can_save: boolean;
  summary: ValidationSummary;
  issues: ValidationIssue[];
  indeterminate_rules: string[];
  derived: Record<string, unknown>;
}

export interface RuleCatalogItem {
  code: string;
  back_code: string | null;
  legacy_code: string | null;
  name: string;
  module: string;
  field: string;
  severity: ValidationSeverity;
  consumer_severities: Record<string, ValidationSeverity>;
  evaluator_id: string;
  scope: string[];
  operations: string[];
  dependencies: string[];
  parameters: Record<string, unknown>;
  enabled: boolean;
}

export interface RulesCatalogResponse {
  ruleset_version: string;
  policy_version: string;
  count: number;
  rules: RuleCatalogItem[];
}

export interface PreviewRequestOptions {
  requestId: string;
  draftRevision: number;
  expectedRulesetVersion?: string | null;
  scope?: 'all' | 'core' | 'plt';
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export class StaleValidationResponseError extends Error {
  readonly code = 'STALE_VALIDATION_RESPONSE';
  readonly response: TaladroPreviewResponse;

  constructor(message: string, response: TaladroPreviewResponse) {
    super(message);
    this.name = 'StaleValidationResponseError';
    this.response = response;
  }
}

export function isPreviewResponseCurrent(
  response: TaladroPreviewResponse,
  expected: { requestId: string; draftRevision: number; expectedRulesetVersion?: string | null }
): boolean {
  if (response.request_id !== expected.requestId) return false;
  if (response.draft_revision !== expected.draftRevision) return false;
  if (
    expected.expectedRulesetVersion &&
    response.ruleset_version !== expected.expectedRulesetVersion
  ) {
    return false;
  }
  return true;
}

export async function fetchTaladroPreview(
  draftPayload: Record<string, unknown>,
  options: PreviewRequestOptions
): Promise<TaladroPreviewResponse> {
  const fn = options.fetchImpl ?? fetch;
  const scopeQs = options.scope && options.scope !== 'all' ? `?scope=${encodeURIComponent(options.scope)}` : '';
  const response = await fn(`${API_BASE}/api/validation/taladro/preview${scopeQs}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      ...draftPayload,
      request_id: options.requestId,
      draft_revision: options.draftRevision,
    }),
  });

  if (!response.ok) {
    throw new Error(`Validation preview failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as TaladroPreviewResponse;
  if (
    !isPreviewResponseCurrent(data, {
      requestId: options.requestId,
      draftRevision: options.draftRevision,
      expectedRulesetVersion: options.expectedRulesetVersion,
    })
  ) {
    throw new StaleValidationResponseError(
      `Stale preview response: got request_id=${data.request_id} rev=${data.draft_revision} ruleset=${data.ruleset_version}`,
      data
    );
  }

  return data;
}

export async function fetchValidationRules(options?: {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<RulesCatalogResponse> {
  const fn = options?.fetchImpl ?? fetch;
  const response = await fn(`${API_BASE}/api/validation/rules`, {
    method: 'GET',
    signal: options?.signal,
  });
  if (!response.ok) {
    throw new Error(`Validation rules fetch failed with HTTP ${response.status}`);
  }
  return (await response.json()) as RulesCatalogResponse;
}
