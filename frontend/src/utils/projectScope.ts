/**
 * projectScope.ts — SSOT del alcance de proyecto activo en Logueo Geotécnico.
 *
 * Los proyectos reales registrados en dbo.Sondajes son:
 *   Ferrobamba | Chalcobamba | Charcas
 * El selector global permite además 'Todos' para operar sin filtro por proyecto.
 */

export const PROJECT_OPTIONS = ['Ferrobamba', 'Chalcobamba', 'Charcas'] as const;
export const PROJECT_ALL_OPTION = 'Todos' as const;
export const PROJECT_SELECTOR_OPTIONS = [PROJECT_ALL_OPTION, ...PROJECT_OPTIONS] as const;
export const PROJECT_STORAGE_KEY = 'geolog_selected_project';

export type ConcreteProject = (typeof PROJECT_OPTIONS)[number];
export type ProjectScope = ConcreteProject | typeof PROJECT_ALL_OPTION;

const PROJECT_ALIASES: Record<string, ConcreteProject> = {
  ferrobamba: 'Ferrobamba',
  chalcobamba: 'Chalcobamba',
  chalco: 'Chalcobamba',
  charcas: 'Charcas',
};

const ALL_TOKENS = new Set(['', 'todos', 'todas', 'all', 'todos los proyectos']);

/** Normaliza un nombre de proyecto concreto ('Ferrobamba' | 'Chalcobamba' | 'Charcas') o ''. */
export function normalizeConcreteProject(raw?: string | null): ConcreteProject | '' {
  if (!raw) return '';
  const cleaned = String(raw).trim().toLowerCase().replace(/\s+/g, ' ');
  return PROJECT_ALIASES[cleaned] ?? '';
}

/** Normaliza la selección global del Sidebar ('Todos' o un proyecto concreto). */
export function normalizeProjectScope(raw?: string | null): ProjectScope {
  if (!raw) return PROJECT_ALL_OPTION;
  const cleaned = String(raw).trim().toLowerCase().replace(/\s+/g, ' ');
  if (ALL_TOKENS.has(cleaned)) return PROJECT_ALL_OPTION;
  return PROJECT_ALIASES[cleaned] ?? PROJECT_ALL_OPTION;
}

export function getStoredProjectScope(): ProjectScope {
  if (typeof window === 'undefined') return PROJECT_ALL_OPTION;
  try {
    return normalizeProjectScope(localStorage.getItem(PROJECT_STORAGE_KEY));
  } catch {
    return PROJECT_ALL_OPTION;
  }
}

export function persistProjectScope(scope: ProjectScope): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROJECT_STORAGE_KEY, scope);
  } catch {
    // ignorar errores de cuota en storage
  }
}

/** Proyecto por defecto al crear o importar un taladro según el selector activo. */
export function resolveDefaultCreationProject(
  scope: ProjectScope,
  preferred?: string | null
): ConcreteProject {
  if (scope !== PROJECT_ALL_OPTION) return scope;
  const normPref = normalizeConcreteProject(preferred);
  if (normPref) return normPref;
  return PROJECT_OPTIONS[0];
}

/** Verifica si un taladro pertenece al alcance activo seleccionado. */
export function taladroMatchesProjectScope(
  taladroProyecto: string | undefined | null,
  scope: ProjectScope
): boolean {
  if (scope === PROJECT_ALL_OPTION) return true;
  const norm = normalizeConcreteProject(taladroProyecto);
  if (norm) return norm === scope;
  return String(taladroProyecto || '').trim().toLowerCase() === scope.toLowerCase();
}

/** Encabezado HTTP estándar enviado al backend para aislar consultas y escrituras. */
export function buildProjectScopeHeaders(scope: ProjectScope): Record<string, string> {
  return { 'X-Project-Scope': scope };
}

/** Clases visuales consistentes (WCAG en claro/oscuro) para badges de proyecto. */
export function getProjectBadgeClass(proyecto?: string | null): string {
  switch (normalizeConcreteProject(proyecto)) {
    case 'Ferrobamba':
      return 'bg-cyan-500/10 border-cyan-500/35 text-cyan-800 dark:text-cyan-300';
    case 'Chalcobamba':
      return 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-300';
    case 'Charcas':
      return 'bg-violet-500/10 border-violet-500/35 text-violet-800 dark:text-violet-300';
    default:
      return 'bg-zinc-100 border-zinc-300 text-zinc-700 dark:bg-zinc-800/80 dark:border-zinc-700 dark:text-zinc-200';
  }
}
