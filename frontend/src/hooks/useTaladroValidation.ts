/**
 * React hook managing debounced SSOT validation preview requests with synchronous staleness guard.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchTaladroPreview,
  StaleValidationResponseError,
  type TaladroPreviewResponse,
} from '../services/validationApi';

export interface UseTaladroValidationOptions {
  debounceMs?: number;
  enabled?: boolean;
  expectedRulesetVersion?: string | null;
  scope?: 'all' | 'core' | 'plt';
}

export interface UseTaladroValidationState {
  result: TaladroPreviewResponse | null;
  isValidating: boolean;
  isFresh: boolean;
  draftRevision: number;
  error: string | null;
  revalidateNow: (overrideScope?: 'all' | 'core' | 'plt') => Promise<TaladroPreviewResponse | null>;
}

export function useTaladroValidation(
  draft: Record<string, unknown> | null,
  options?: UseTaladroValidationOptions
): UseTaladroValidationState {
  const debounceMs = options?.debounceMs ?? 300;
  const enabled = options?.enabled ?? true;
  const expectedRulesetVersion = options?.expectedRulesetVersion ?? null;
  const scope = options?.scope ?? 'all';

  const [result, setResult] = useState<TaladroPreviewResponse | null>(null);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [isFresh, setIsFresh] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const revisionRef = useRef<number>(0);
  const requestCounterRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const lastDraftRef = useRef<Record<string, unknown> | null>(null);

  // Synchronously bump revision during render whenever draft object identity changes
  if (draft !== lastDraftRef.current) {
    lastDraftRef.current = draft;
    revisionRef.current += 1;
  }

  const currentRevision = revisionRef.current;

  const runPreview = useCallback(
    async (
      targetDraft: Record<string, unknown>,
      targetRevision: number,
      overrideScope?: 'all' | 'core' | 'plt'
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      requestCounterRef.current += 1;
      const requestId = `req-${targetRevision}-${requestCounterRef.current}`;

      setIsValidating(true);
      try {
        const res = await fetchTaladroPreview(targetDraft, {
          requestId,
          draftRevision: targetRevision,
          expectedRulesetVersion,
          scope: overrideScope ?? scope,
          signal: controller.signal,
        });
        if (revisionRef.current !== targetRevision || controller.signal.aborted) {
          return null;
        }
        setResult(res);
        setIsFresh(true);
        setIsValidating(false);
        setError(null);
        return res;
      } catch (err) {
        if (controller.signal.aborted) return null;
        if (err instanceof StaleValidationResponseError) return null;
        if (err instanceof DOMException && err.name === 'AbortError') return null;

        if (revisionRef.current === targetRevision) {
          setIsFresh(false);
          setIsValidating(false);
          setError(err instanceof Error ? err.message : 'Error de validación');
        }
        return null;
      }
    },
    [expectedRulesetVersion, scope]
  );

  useEffect(() => {
    if (!enabled || !draft) {
      abortRef.current?.abort();
      setIsValidating(false);
      setIsFresh(false);
      return;
    }

    // Invalidate freshness immediately when draft changes
    setIsFresh(false);
    setIsValidating(true);

    const timer = window.setTimeout(() => {
      void runPreview(draft, currentRevision);
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [draft, currentRevision, debounceMs, enabled, runPreview]);

  const revalidateNow = useCallback(
    async (overrideScope?: 'all' | 'core' | 'plt') => {
      if (!draft) return null;
      return runPreview(draft, revisionRef.current, overrideScope);
    },
    [draft, runPreview]
  );

  return {
    result,
    isValidating: enabled && Boolean(draft) ? isValidating : false,
    isFresh: enabled && Boolean(draft) ? isFresh && result?.draft_revision === currentRevision : false,
    draftRevision: currentRevision,
    error,
    revalidateNow,
  };
}
