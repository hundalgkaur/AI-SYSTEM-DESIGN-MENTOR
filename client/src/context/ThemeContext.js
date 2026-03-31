/**
 * ThemeContext
 *
 * HOW TAILWIND DARK MODE WORKS
 * ─────────────────────────────
 * With `darkMode: 'class'` in tailwind.config.js, Tailwind generates
 * two versions of every `dark:` utility, e.g.:
 *
 *   .dark .dark\:bg-slate-900 { background-color: ... }
 *
 * The styles only activate when an ancestor element has class="dark".
 * We put that class on <html> (document.documentElement) so it covers
 * the entire page. Adding/removing it instantly flips every dark: variant.
 *
 * PERSISTENCE
 * ───────────
 * localStorage key: "theme"  →  "dark" | "light"
 *
 * Initialisation order:
 *   1. Check localStorage — user's explicit choice wins
 *   2. Fall back to the OS preference (prefers-color-scheme: dark)
 *   3. Default to light if neither is set
 *
 * This means a user who has never toggled will automatically get dark mode
 * if their OS is set to dark.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    // Read persisted preference first
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';

    // No saved preference — honour the OS setting
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    // Sync the `dark` class on <html> whenever isDark changes
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Persist the choice
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  function toggleTheme() {
    setIsDark(prev => !prev);
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
