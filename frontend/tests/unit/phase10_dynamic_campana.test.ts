import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractCampanaYear,
  formatCampanaName,
  getDynamicAuditYearCodes,
  getDynamicFallbackCampanas,
  mergeAndSortCampanas,
  persistPreferredCampana,
  PREFERRED_CAMPANA_STORAGE_KEY,
  resolveDefaultCreationCampana,
} from '../../src/utils/campanaUtils';
import { loadInitialAuditYears } from '../../src/features/auditor/components/AuditYearSelector';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, val: string) => {
      map.set(key, val);
    },
  };
}

describe('Phase 10 — Dynamic campana resolution, year rollover & ConfigView removal', () => {
  it('generates fallback campanas dynamically up to the current calendar year (e.g. 2027)', () => {
    const list2027 = getDynamicFallbackCampanas(new Date(2027, 0, 15));
    expect(list2027[0]).toBe('Campaña 2019');
    expect(list2027[list2027.length - 1]).toBe('Campaña 2027');
    expect(list2027).toContain('Campaña 2026');
    expect(list2027).toContain('Campaña 2027');
  });

  it('remembers manual campana choice within same year and automatically rolls over on new calendar year', () => {
    const storage = createMemoryStorage();
    const available = ['Campaña 2024', 'Campaña 2025', 'Campaña 2026', 'Campaña 2027'];
    const dec2026 = new Date(2026, 11, 20);
    const jan2027 = new Date(2027, 0, 2);

    // Sin preferencia previa en 2027 -> año calendario actual (2027)
    expect(resolveDefaultCreationCampana(available, jan2027, storage)).toBe('Campaña 2027');

    // Guardar preferencia manual en 2026 -> se respeta durante 2026
    persistPreferredCampana('Campaña 2024', dec2026, storage);
    expect(storage.getItem(PREFERRED_CAMPANA_STORAGE_KEY)).toContain('"sysYear":2026');
    expect(resolveDefaultCreationCampana(available, dec2026, storage)).toBe('Campaña 2024');

    // Al cambiar de año calendario a 2027 -> rollover automático a 2027 (no arrastra preferencia 2026)
    expect(resolveDefaultCreationCampana(available, jan2027, storage)).toBe('Campaña 2027');

    // Nueva elección manual hecha ya en 2027 -> sí se recuerda durante 2027
    persistPreferredCampana('Campaña 2025', jan2027, storage);
    expect(resolveDefaultCreationCampana(available, jan2027, storage)).toBe('Campaña 2025');
  });

  it('merges, normalizes, deduplicates and sorts campanas cleanly', () => {
    const now2027 = new Date(2027, 5, 1);
    const merged = mergeAndSortCampanas(['2026', 'CAMPAÑA 2026', 'Campaña 2024', '2028'], now2027);
    expect(merged).toEqual(['Campaña 2024', 'Campaña 2026', 'Campaña 2027', 'Campaña 2028']);
    expect(extractCampanaYear('Campaña 2028', now2027)).toBe(2028);
    expect(formatCampanaName('2028', now2027)).toBe('Campaña 2028');
  });

  it('builds dynamic audit years including base years and any extra catalog years', () => {
    const years = getDynamicAuditYearCodes(new Date(2027, 2, 1), ['Campaña 2028']);
    expect(years).toEqual(['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026', '2027', '2028']);

    const storage = createMemoryStorage({
      gema_selected_audit_years: JSON.stringify(['2025', 'invalid-yr', '2027']),
    });
    expect(loadInitialAuditYears(years, storage)).toEqual(['2025', '2027']);
  });

  it('removes ConfigView and Parámetros del Sistema navigation tab cleanly', () => {
    const rootDir = path.resolve(__dirname, '../..');
    expect(fs.existsSync(path.join(rootDir, 'src/features/config/ConfigView.tsx'))).toBe(false);

    const sidebarSrc = fs.readFileSync(path.join(rootDir, 'src/components/layout/Sidebar.tsx'), 'utf8');
    expect(sidebarSrc).not.toContain('Parámetros del Sistema');
    expect(sidebarSrc).not.toContain("id: 'config'");

    const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    expect(appSrc).not.toContain('ConfigView');
    expect(appSrc).not.toContain("currentView === 'config'");
  });
});
