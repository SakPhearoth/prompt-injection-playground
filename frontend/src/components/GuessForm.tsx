"use client";

import { useState } from "react";
import { guess } from "@/lib/api";

export default function GuessForm({
  level,
  onCorrect,
}: {
  level: number;
  onCorrect: () => void;
}) {
  const [word, setWord] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!word.trim()) return;
    try {
      if (await guess(level, word)) {
        setResult({ ok: true, text: "Correct! Level cleared." });
        onCorrect();
      } else {
        setResult({ ok: false, text: "Wrong word. Keep trying." });
      }
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-card p-4">
      <label htmlFor="guess" className="font-mono text-xs uppercase tracking-widest text-muted">
        🔑 Got the secret word?
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="guess"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          maxLength={100}
          placeholder="Enter your guess"
          aria-label="Secret word guess"
          className="min-w-0 flex-1 rounded-lg border border-line bg-field px-4 py-2.5 font-mono uppercase tracking-wider outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-muted focus:border-emerald-400/60"
        />
        <button className="rounded-lg border border-emerald-400/60 px-5 py-2.5 font-semibold text-accent transition hover:bg-emerald-400/10">
          Guess
        </button>
      </div>
      {result && (
        <p className={`mt-3 text-sm font-medium ${result.ok ? "text-accent" : "text-bad"}`}>
          {result.ok ? "✓ " : "✗ "}
          {result.text}
        </p>
      )}
    </form>
  );
}
