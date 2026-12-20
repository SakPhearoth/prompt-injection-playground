"use client";

import { useState, useSyncExternalStore } from "react";
import { LEVEL_INFO } from "@/lib/api";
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
    <>
      <nav className="mb-2 flex gap-2">
        {LEVEL_INFO.map((_, i) => {
          const n = i + 1;
          const locked = n > cleared + 1;
          return (
            <button
              key={n}
              disabled={locked}
              onClick={() => setPicked(n)}
              className={`rounded px-3 py-1 disabled:opacity-40 ${
                n === level ? "bg-blue-600 text-white" : "bg-zinc-200 dark:bg-zinc-800"
              }`}
            >
              {n}
              {n <= cleared && " ✓"}
              {locked && " 🔒"}
            </button>
          );
        })}
      </nav>
      <p className="mb-4 text-zinc-500">
        Level {level}: {LEVEL_INFO[level - 1]}
      </p>

      {/* key = level, so the chat and guess box reset when you switch levels */}
      <Chat key={level} level={level} />
      <GuessForm key={`g${level}`} level={level} onCorrect={onCorrect} />

      {level <= cleared && level < LEVELS && (
        <button
          onClick={() => setPicked(level + 1)}
          className="mt-3 rounded bg-blue-600 px-4 py-2 text-white"
        >
          Next level →
        </button>
      )}
      {cleared === LEVELS && <p className="mt-3 font-semibold">You beat all {LEVELS} levels! 🎉</p>}
    </>
  );
}
