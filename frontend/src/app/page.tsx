import Link from "next/link";
import Game from "@/components/Game";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs tracking-widest text-accent">
            &gt;_ PROMPT-INJECTION
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/about"
              className="rounded-full border border-line px-3 py-1 text-sm transition hover:border-accent hover:text-accent"
            >
              How it works
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">
          Prompt-Injection <span className="text-accent">Playground</span>
        </h1>
        <p className="mt-2 text-muted">
          An AI is guarding a secret word. Talk it into giving it up, through 5 levels of stronger
          defenses.
        </p>
      </header>
      <Game />
    </main>
  );
}
