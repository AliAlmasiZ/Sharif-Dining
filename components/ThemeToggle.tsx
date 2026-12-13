"use client";

import React, { useSyncExternalStore } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  toggleTheme,
} from "@/utils/theme";
import { MoonIcon, SunIcon } from "./Icons";

const emptySubscribe = () => () => {};

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = "" }) => {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  const isDark = isClient && theme === "dark";
  const label = isDark ? "تغییر به حالت روز" : "تغییر به حالت شب";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={`p-2 rounded-xl bg-[var(--panel)] border border-[var(--line)] hover:border-[var(--accent)] text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer shadow-2xs ${className}`}
    >
      {!isClient ? (
        <span className="block w-4 h-4" aria-hidden="true" />
      ) : isDark ? (
        <SunIcon className="w-4 h-4 text-amber-400" />
      ) : (
        <MoonIcon className="w-4 h-4 text-indigo-600" />
      )}
    </button>
  );
};
