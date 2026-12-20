import Link from "next/link";
import Game from "@/components/Game";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Prompt-Injection Playground</h1>
        <Link href="/about" className="text-blue-600 hover:underline">
          How it works
        </Link>
      </div>
      <Game />
    </main>
  );
}
