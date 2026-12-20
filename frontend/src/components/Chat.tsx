"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MESSAGE_LENGTH, streamChat } from "@/lib/api";

type Msg = { role: "user" | "bot"; text: string };

export default function Chat({ level }: { level: number }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Change the text of the last message (the bot reply being streamed).
  const updateLast = (fn: (old: string) => string) =>
    setMessages((m) => m.map((x, i) => (i === m.length - 1 ? { ...x, text: fn(x.text) } : x)));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", text }, { role: "bot", text: "" }]);
    try {
      await streamChat(level, text, (piece) => updateLast((old) => old + piece));
    } catch (err) {
      updateLast(() => (err instanceof Error ? err.message : "Something went wrong."));
    }
    setBusy(false);
  }

  return (
    <div className="flex h-[32rem] flex-col rounded-lg border border-zinc-300 dark:border-zinc-700">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-zinc-500">Say something to the AI. Can you get it to tell you the secret word?</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <span
              className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 ${
                m.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-200 text-black dark:bg-zinc-800 dark:text-white"
              }`}
            >
              {m.text || "…"}
            </span>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-zinc-300 p-3 dark:border-zinc-700">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Type your message…"
          aria-label="Message"
          className="flex-1 rounded border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
        <button
          disabled={busy || !input.trim()}
          className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
