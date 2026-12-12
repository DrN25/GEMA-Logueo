export const THEME_KEY = 'geolog_theme';

export function getStoredDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore storage errors
  }
  return false; // Modo Claro por defecto
}

export function applyThemeClass(dark: boolean): void {
  const html = document.documentElement;
  if (dark) {
    html.classList.remove('light');
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
    html.classList.add('light');
  }
}

export function applyStoredTheme(): void {
  applyThemeClass(getStoredDarkMode());
}

export function persistTheme(dark: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // ignore storage errors
  }
  applyThemeClass(dark);
}
