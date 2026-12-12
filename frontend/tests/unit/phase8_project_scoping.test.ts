import { describe, it, expect, beforeEach } from 'vitest';
import {
  PROJECT_ALL_OPTION,
  PROJECT_OPTIONS,
  PROJECT_SELECTOR_OPTIONS,
  PROJECT_STORAGE_KEY,
  buildProjectScopeHeaders,
  getStoredProjectScope,
  normalizeConcreteProject,
  normalizeProjectScope,
  persistProjectScope,
  resolveDefaultCreationProject,
  taladroMatchesProjectScope,
} from '../../src/utils/projectScope';
import { getLocalOnlyPendingSummaries } from '../../src/utils/taladroRegistry';
import { addPendingTaladro, setCachedTaladro } from '../../src/utils/storageManager';

describe('Project Scoping SSOT helpers', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const storageMock = {
      get length() {
        return store.size;
      },
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    };
    (globalThis as any).localStorage = storageMock;
    (globalThis as any).window = { localStorage: storageMock };
  });

  it('exposes the 4 exact selector options and 3 concrete DB projects', () => {
    expect(PROJECT_OPTIONS).toEqual(['Ferrobamba', 'Chalcobamba', 'Charcas']);
    expect(PROJECT_SELECTOR_OPTIONS).toEqual(['Todos', 'Ferrobamba', 'Chalcobamba', 'Charcas']);
  });

  it('normalizes project names and rejects dummy Proyecto A/B values', () => {
    expect(normalizeConcreteProject('ferrobamba')).toBe('Ferrobamba');
    expect(normalizeConcreteProject('CHALCOBAMBA')).toBe('Chalcobamba');
    expect(normalizeConcreteProject('chalco')).toBe('Chalcobamba');
    expect(normalizeConcreteProject('charcas')).toBe('Charcas');
    expect(normalizeConcreteProject('Proyecto A')).toBe('');
    expect(normalizeConcreteProject('Todos')).toBe('');

    expect(normalizeProjectScope(null)).toBe('Todos');
    expect(normalizeProjectScope('charcas')).toBe('Charcas');
    expect(normalizeProjectScope('invalid')).toBe('Todos');
  });

  it('persists and restores project scope in localStorage', () => {
    expect(getStoredProjectScope()).toBe(PROJECT_ALL_OPTION);
    persistProjectScope('Chalcobamba');
    expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe('Chalcobamba');
    expect(getStoredProjectScope()).toBe('Chalcobamba');
  });

  it('resolves default creation project from active scope and checks matching', () => {
    expect(resolveDefaultCreationProject('Chalcobamba')).toBe('Chalcobamba');
    expect(resolveDefaultCreationProject('Charcas')).toBe('Charcas');
    expect(resolveDefaultCreationProject('Todos')).toBe('Ferrobamba');
    expect(resolveDefaultCreationProject('Todos', 'Charcas')).toBe('Charcas');

    expect(taladroMatchesProjectScope('Ferrobamba', 'Todos')).toBe(true);
    expect(taladroMatchesProjectScope('Ferrobamba', 'Ferrobamba')).toBe(true);
    expect(taladroMatchesProjectScope('Chalcobamba', 'Ferrobamba')).toBe(false);
    expect(buildProjectScopeHeaders('Charcas')).toEqual({ 'X-Project-Scope': 'Charcas' });
  });

  it('filters pending local drafts by selectedProject', () => {
    setCachedTaladro('FEGT26-901', { name: 'FEGT26-901', proyecto: 'Ferrobamba', corridas: [] });
    addPendingTaladro('FEGT26-901');
    setCachedTaladro('CREX26-902', { name: 'CREX26-902', proyecto: 'Charcas', corridas: [] });
    addPendingTaladro('CREX26-902');

    expect(getLocalOnlyPendingSummaries([], 'Todos').map((d) => d.name)).toEqual([
      'FEGT26-901',
      'CREX26-902',
    ]);
    expect(getLocalOnlyPendingSummaries([], 'Charcas').map((d) => d.name)).toEqual(['CREX26-902']);
    expect(getLocalOnlyPendingSummaries([], 'Ferrobamba').map((d) => d.name)).toEqual(['FEGT26-901']);
  });
});
