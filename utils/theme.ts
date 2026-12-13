import { STORAGE_KEYS } from "@/api/constants";

export type ThemeMode = "light" | "dark";

type ThemeListener = () => void;
const listeners = new Set<ThemeListener>();

function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener error
    }
  });
}

function getPreferredThemeFromEnv(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyThemeToDom(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.colorScheme = mode;
}

export function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function getServerThemeSnapshot(): ThemeMode {
  return "light";
}

export function setTheme(mode: ThemeMode): void {
  applyThemeToDom(mode);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, mode);
    } catch {
      // Ignore storage error
    }
  }
  notifyListeners();
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = getThemeSnapshot() === "dark" ? "light" : "dark";
  setTheme(next);
  return next;
}

export function subscribeTheme(callback: ThemeListener): () => void {
  listeners.add(callback);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(callback);
    };
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEYS.THEME) {
      applyThemeToDom(getPreferredThemeFromEnv());
      callback();
    }
  };

  const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
  const handleMediaChange = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved !== "dark" && saved !== "light") {
        applyThemeToDom(getPreferredThemeFromEnv());
        callback();
      }
    } catch {
      // Ignore storage error
    }
  };

  window.addEventListener("storage", handleStorage);
  mediaQuery?.addEventListener("change", handleMediaChange);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
    mediaQuery?.removeEventListener("change", handleMediaChange);
  };
}
