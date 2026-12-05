export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'halfstep-theme';

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';

  // Light is the default presentation; dark is opt-in and remembered.
  return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#141019' : '#F6F3E9');

  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* private mode — theme still applies for this session */
  }
}
