export const BASE_CAMPANA_YEAR = 2019;
export const MIN_CAMPANA_YEAR = 2000;
export const PREFERRED_CAMPANA_STORAGE_KEY = 'gema_preferred_campana';

interface StoredCampanaPreference {
  campana: string;
  sysYear: number;
}

export function getCurrentCalendarYear(now: Date = new Date()): number {
  return now.getFullYear();
}

export function getMaxCampanaYear(now: Date = new Date()): number {
  return Math.max(2035, getCurrentCalendarYear(now) + 10);
}

export function extractCampanaYear(raw: unknown, now: Date = new Date()): number | null {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!text) return null;
  const match = /\b(\d{4})\b/.exec(text);
  if (!match) return null;
  const year = Number(match[1]);
  if (!Number.isInteger(year)) return null;
  if (year < MIN_CAMPANA_YEAR || year > getMaxCampanaYear(now)) return null;
  return year;
}

export function formatCampanaName(raw: unknown, now: Date = new Date()): string {
  const year = extractCampanaYear(raw, now);
  if (year !== null) {
    return `Campaña ${year}`;
  }
  const text = String(raw ?? '').trim();
  if (text) return text;
  return `Campaña ${getCurrentCalendarYear(now)}`;
}

export function getDynamicFallbackCampanas(
  now: Date = new Date(),
  startYear: number = BASE_CAMPANA_YEAR,
): string[] {
  const endYear = Math.max(startYear, getCurrentCalendarYear(now));
  const list: string[] = [];
  for (let year = startYear; year <= endYear; year += 1) {
    list.push(`Campaña ${year}`);
  }
  return list;
}

export function mergeAndSortCampanas(
  names: Iterable<string> = [],
  now: Date = new Date(),
): string[] {
  const map = new Map<string, string>();
  const addEntry = (raw: string) => {
    const year = extractCampanaYear(raw, now);
    const normalized = year !== null ? `Campaña ${year}` : String(raw || '').trim();
    if (!normalized) return;
    const key = normalized.toLowerCase();
    if (!map.has(key)) {
      map.set(key, normalized);
    }
  };

  for (const name of names) {
    addEntry(name);
  }
  // Garantizar siempre el año calendario actual en opciones
  addEntry(`Campaña ${getCurrentCalendarYear(now)}`);

  return Array.from(map.values()).sort((a, b) => {
    const ya = extractCampanaYear(a, now);
    const yb = extractCampanaYear(b, now);
    if (ya !== null && yb !== null) return ya - yb;
    if (ya !== null) return -1;
    if (yb !== null) return 1;
    return a.localeCompare(b, 'es');
  });
}

export function getDynamicAuditYearCodes(
  now: Date = new Date(),
  availableCampanas: Iterable<string> = [],
): string[] {
  const yearSet = new Set<number>();
  const currentYear = getCurrentCalendarYear(now);
  for (let y = BASE_CAMPANA_YEAR; y <= currentYear; y += 1) {
    yearSet.add(y);
  }
  for (const name of availableCampanas) {
    const y = extractCampanaYear(name, now);
    if (y !== null) yearSet.add(y);
  }
  return Array.from(yearSet)
    .sort((a, b) => a - b)
    .map((y) => String(y));
}

export function resolveDefaultCreationCampana(
  availableCampanas: string[] = [],
  now: Date = new Date(),
  storage?: Pick<Storage, 'getItem'> | null,
): string {
  const sysYear = getCurrentCalendarYear(now);
  const currentLabel = `Campaña ${sysYear}`;
  const safeStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  const findMatchingOption = (candidate: string): string => {
    const candidateYear = extractCampanaYear(candidate, now);
    if (candidateYear !== null) {
      const exactYearOption = availableCampanas.find(
        (opt) => extractCampanaYear(opt, now) === candidateYear,
      );
      if (exactYearOption) return exactYearOption;
      return `Campaña ${candidateYear}`;
    }
    const exactText = availableCampanas.find(
      (opt) => opt.trim().toLowerCase() === candidate.trim().toLowerCase(),
    );
    return exactText || currentLabel;
  };

  if (safeStorage) {
    try {
      const raw = safeStorage.getItem(PREFERRED_CAMPANA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredCampanaPreference>;
        // Cambio automático de año: solo respeta preferencia guardada durante el mismo año calendario
        if (
          parsed &&
          typeof parsed.campana === 'string' &&
          parsed.campana.trim() &&
          Number(parsed.sysYear) === sysYear
        ) {
          return findMatchingOption(parsed.campana);
        }
      }
    } catch {
      // Ignorar storage corrupto y usar año calendario actual
    }
  }

  return findMatchingOption(currentLabel);
}

export function persistPreferredCampana(
  campana: string,
  now: Date = new Date(),
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  const safeStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!safeStorage) return;
  try {
    const payload: StoredCampanaPreference = {
      campana: formatCampanaName(campana, now),
      sysYear: getCurrentCalendarYear(now),
    };
    safeStorage.setItem(PREFERRED_CAMPANA_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // No bloquear UI si localStorage no está disponible
  }
}
