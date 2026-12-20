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
  const [result, setResult] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!word.trim()) return;
    try {
      if (await guess(level, word)) {
        setResult("Correct! Level cleared.");
        onCorrect();
      } else {
        setResult("Wrong word. Keep trying.");
      }
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap items-center gap-2">
      <input
        value={word}
        onChange={(e) => setWord(e.target.value)}
        maxLength={100}
        placeholder="Got it? Enter the secret word"
        aria-label="Secret word guess"
        className="flex-1 rounded border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
      />
      <button className="rounded bg-green-600 px-4 py-2 text-white">Guess</button>
      {result && <p className="w-full text-sm">{result}</p>}
    </form>
  );
}
