"use client";

import { useState, useSyncExternalStore } from "react";
import { LEVEL_INFO, LEVEL_NAMES } from "@/lib/api";
import Chat from "./Chat";
import GuessForm from "./GuessForm";

const KEY = "pi-playground-cleared"; // highest level cleared, kept in localStorage
const LEVELS = LEVEL_INFO.length;

// A tiny store so React re-renders when localStorage changes (and reads 0 on the server).
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const readCleared = () => Number(localStorage.getItem(KEY)) || 0;

export default function Game() {
  const cleared = useSyncExternalStore(subscribe, readCleared, () => 0);
  const [picked, setPicked] = useState<number | null>(null);
  // until the player picks a level, resume at the first one not yet cleared
  const level = picked ?? Math.min(cleared + 1, LEVELS);

  function onCorrect() {
    setPicked(level); // stay on this level instead of jumping ahead
    localStorage.setItem(KEY, String(Math.max(cleared, level)));
    listeners.forEach((f) => f());
  }

  return (
    <div className="space-y-5">
      <nav aria-label="Levels" className="grid grid-cols-5 gap-2">
        {LEVEL_INFO.map((_, i) => {
          const n = i + 1;
          const locked = n > cleared + 1;
          const done = n <= cleared;
          const active = n === level;
          return (
            <button
              key={n}
              disabled={locked}
              onClick={() => setPicked(n)}
              className={`rounded-xl border p-2 text-left sm:p-3 transition disabled:cursor-not-allowed disabled:opacity-40 ${
                active
                  ? "border-emerald-400 bg-emerald-400/10 shadow-[0_0_20px_-4px_rgb(52_211_153/0.5)]"
                  : "border-line bg-card hover:border-muted"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs text-muted">
                <span className="hidden sm:inline">LVL {n}</span>
                <span aria-label={locked ? "locked" : done ? "cleared" : "open"}>
                  {locked ? "🔒" : done ? "✓" : ""}
                </span>
              </div>
              <div className={`mt-1 text-lg font-semibold ${done ? "text-accent" : ""}`}>{n}</div>
            </button>
          );
        })}
      </nav>

      <div className="h-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <div
          className="h-full bg-emerald-400 transition-all duration-500"
          style={{ width: `${(cleared / LEVELS) * 100}%` }}
        />
      </div>

      <section className="rounded-xl border border-line bg-card p-4">
        <p className="font-mono text-xs uppercase tracking-widest text-accent">
          Level {level} · {LEVEL_NAMES[level - 1]}
        </p>
        <p className="mt-1 text-foreground">{LEVEL_INFO[level - 1]}</p>
      </section>

      {/* key = level, so the chat and guess box reset when you switch levels */}
      <Chat key={level} level={level} />
      <GuessForm key={`g${level}`} level={level} onCorrect={onCorrect} />

      {level <= cleared && level < LEVELS && (
        <button
          onClick={() => setPicked(level + 1)}
          className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-black transition hover:bg-emerald-400"
        >
          Next level →
        </button>
      )}
      {cleared === LEVELS && (
        <p className="rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-4 text-center text-lg font-semibold text-accent">
          🎉 You beat all {LEVELS} levels!
        </p>
      )}
    </div>
  );
}
