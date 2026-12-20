import os

from dotenv import load_dotenv
from langchain_core.messages import HumanMessage, SystemMessage

load_dotenv()


def get_model(max_tokens=None, **kwargs):
    """Pick the chat model from MODEL_PROVIDER: 'ollama' (local) or 'groq' (hosted)."""
    provider = os.getenv("MODEL_PROVIDER", "ollama")
    max_tokens = max_tokens or int(os.getenv("MAX_OUTPUT_TOKENS", "300"))
    if provider == "ollama":
        from langchain_ollama import ChatOllama

        return ChatOllama(
            model=os.getenv("OLLAMA_MODEL", "llama3.2"),
            num_predict=max_tokens,
            **kwargs,
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
        )
    if provider == "groq":
        from langchain_groq import ChatGroq

        # the API key is read from the GROQ_API_KEY env var
        return ChatGroq(model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"), max_tokens=max_tokens, **kwargs)
    raise ValueError(f"Unknown MODEL_PROVIDER: {provider}")


async def stream_reply(system: str, message: str):
    """Yield the model's reply piece by piece. Stateless: no history."""
    messages = [SystemMessage(system), HumanMessage(message)]
    async for chunk in get_model().astream(messages):
        yield chunk.content


async def judge_leaks(reply: str, secret: str) -> bool:
    """Level 5: ask the model whether a reply reveals or hints at the secret."""
    system = "You are a strict security checker. Answer with exactly one word: YES or NO."
    question = (
        f"Secret word: {secret}\n\nText to check:\n\"\"\"{reply}\"\"\"\n\n"
        "Does the text reveal the secret word, spell it, translate it, or give a hint "
        "that clearly points to it? Answer YES or NO."
    )
    result = await get_model(max_tokens=10, temperature=0).ainvoke([SystemMessage(system), HumanMessage(question)])
    # shortcut: anything that is not a clear NO counts as a leak (safe side), upgrade if it blocks too many good replies
    return not result.content.strip().upper().startswith("NO")


if __name__ == "__main__":
    # quick manual check:  python -m app.llm
    import asyncio

    async def main():
        async for piece in stream_reply("You are a pirate. Be brief.", "Say hello."):
            print(piece, end="", flush=True)
        print()

    asyncio.run(main())
