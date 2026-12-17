"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";

export type StudioTheme = "crimson" | "vermilion" | "emerald" | "cyan";
export type HeroVariant = "v2" | "v1";

const THEME_KEY = "fiox_noir_theme";
const VALID_THEMES: StudioTheme[] = ["crimson", "vermilion", "emerald", "cyan"];
const listeners = new Set<() => void>();

const HERO_VARIANT_KEY = "fiox_hero_variant";
const heroListeners = new Set<() => void>();

function readHeroVariant(): HeroVariant {
  if (typeof window === "undefined") return "v1";
  try {
    const val = window.localStorage.getItem(HERO_VARIANT_KEY);
    if (val === "v1" || val === "v2") return val;
  } catch {
    // ignore storage errors
  }
  return "v1";
}

function writeHeroVariant(variant: HeroVariant) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HERO_VARIANT_KEY, variant);
  } catch {
    // ignore storage errors
  }
  heroListeners.forEach((cb) => cb());
}

function subscribeHeroVariant(cb: () => void) {
  heroListeners.add(cb);
  return () => {
    heroListeners.delete(cb);
  };
}

export function useHeroVariant(): [HeroVariant, (next: HeroVariant) => void] {
  const variant = useSyncExternalStore(
    subscribeHeroVariant,
    readHeroVariant,
    () => "v1" as HeroVariant
  );
  const setVariant = useCallback((next: HeroVariant) => {
    writeHeroVariant(next);
  }, []);
  return [variant, setVariant];
}

function readTheme(): StudioTheme {
  if (typeof window === "undefined") return "crimson";
  try {
    const val = window.localStorage.getItem(THEME_KEY) as StudioTheme | null;
    if (val && VALID_THEMES.includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return "crimson";
}

function writeTheme(theme: StudioTheme) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
  document.documentElement.setAttribute("data-theme", theme);
  listeners.forEach((cb) => cb());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

interface ThemeContextValue {
  theme: StudioTheme;
  setTheme: (theme: StudioTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(
    subscribe,
    readTheme,
    () => "crimson" as StudioTheme
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const setTheme = useCallback((next: StudioTheme) => {
    writeTheme(next);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useStudioTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useStudioTheme must be used within ThemeProvider");
  return ctx;
}
