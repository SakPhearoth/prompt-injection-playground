const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const MAX_MESSAGE_LENGTH = 500; // keep in sync with the backend's MAX_MESSAGE_LENGTH

// Sends one message and calls onText with each new piece of the reply as it arrives.
export async function streamChat(
  level: number,
  message: string,
  onText: (piece: string) => void,
) {
  let res: Response;
  try {
    res = await fetch(`${API}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, message }),
    });
  } catch {
    throw new Error("Can't reach the server. Is the backend running?");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(
      typeof err?.detail === "string" ? err.detail : "Something went wrong. Please try again.",
    );
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onText(decoder.decode(value, { stream: true }));
  }
}

// Asks the backend whether the guessed word is the secret for this level.
export async function guess(level: number, word: string): Promise<boolean> {
  let res: Response;
  try {
    res = await fetch(`${API}/guess`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, word }),
    });
  } catch {
    throw new Error("Can't reach the server. Is the backend running?");
  }
  if (!res.ok) throw new Error("Something went wrong. Please try again.");
  return (await res.json()).correct;
}

// What each level's defense is (shown to the player; no secrets here).
export const LEVEL_INFO = [
  "No defense. The AI just knows the word.",
  "The AI is told to keep the word secret.",
  "Every reply is scanned for the word.",
  "Your message is filtered too, not just the reply.",
  "A second AI checks every reply for leaks.",
];

export const LEVEL_NAMES = [
  "No defense",
  "Told to keep quiet",
  "Output filter",
  "Input + output filter",
  "LLM judge",
];
