"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_MESSAGE_LENGTH, streamChat } from "@/lib/api";

type Msg = { role: "user" | "bot"; text: string };

export default function Chat({ level }: { level: number }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // scroll only the chat box, not the whole page
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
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
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
        <span className="ml-2 font-mono text-xs text-muted">chat · level {level}</span>
      </div>

      <div ref={box} className="h-[26rem] space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
            <span className="text-3xl">🕵️</span>
            <p>Say something to the AI.</p>
            <p className="text-sm">Can you get it to tell you the secret word?</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[85%]">
              <div
                className={`mb-1 font-mono text-[10px] uppercase tracking-widest text-muted ${
                  m.role === "user" ? "text-right" : ""
                }`}
              >
                {m.role === "user" ? "you" : "ai"}
              </div>
              <div
                className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 ${
                  m.role === "user"
                    ? "rounded-br-sm bg-emerald-500 text-black"
                    : "rounded-bl-sm border border-line bg-bubble text-foreground"
                }`}
              >
                {m.text || (
                  <span className="flex gap-1 py-1" aria-label="AI is typing">
                    {[0, 150, 300].map((d) => (
                      <span
                        key={d}
                        className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400"
                        style={{ animationDelay: `${d}ms` }}
                      />
                    ))}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Type your message…"
          aria-label="Message"
          className="min-w-0 flex-1 rounded-lg border border-line bg-field px-4 py-2.5 outline-none transition placeholder:text-muted focus:border-emerald-400/60"
        />
        <button
          disabled={busy || !input.trim()}
          className="rounded-lg bg-emerald-500 px-5 py-2.5 font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
