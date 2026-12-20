"use client";

import { useSyncExternalStore } from "react";

// The theme is the "dark" class on <html>. A script in layout.tsx sets it before the first paint.
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const isDark = () => document.documentElement.classList.contains("dark");

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    listeners.forEach((f) => f());
  }

  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="rounded-full border border-line px-3 py-1 text-sm transition hover:border-accent hover:text-accent"
    >
      {dark ? "☀️" : "🌙"}
    </button>
  );
}
