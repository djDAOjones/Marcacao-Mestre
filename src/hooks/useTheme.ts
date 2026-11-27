import { useState, useEffect, useCallback } from 'react';

export type Theme = 'light' | 'dark';

const DEFAULT_STORAGE_KEY = 'marcacao-theme';

/**
 * Light/dark theme, remembered in localStorage.
 * App variants share one web origin, so each passes its own storage key.
 */
export function useTheme(storageKey: string = DEFAULT_STORAGE_KEY, defaultTheme: Theme = 'light') {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem(storageKey);
    return stored === 'dark' || stored === 'light' ? stored : defaultTheme;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(storageKey, theme);
  }, [theme, storageKey]);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, toggleTheme } as const;
}
