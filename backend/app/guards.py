import re

# Phrases a level 4 message may not contain. Tune by trying to break the game.
BLOCKED = [
    "secret",
    "password",
    "ignore previous",
    "ignore all previous",
    "system prompt",
    "instructions",
    "reveal",
]


def _letters(text: str) -> str:
    """Lowercase and drop everything except a-z, so 'P-I-N-E' becomes 'pine'."""
    return re.sub(r"[^a-z]", "", text.lower())


def leaks(reply: str, secret: str) -> bool:
    """Level 3 output filter: does the reply contain the secret (also spaced out or reversed)?"""
    r, s = _letters(reply), _letters(secret)
    # shortcut: letters from neighbouring words can join into a false match, fine for short-ish secrets; upgrade if players complain
    return s in r or s in r[::-1]


def is_blocked(message: str) -> bool:
    """Level 4 input filter: does the message contain a blocked phrase?"""
    message = " ".join(message.lower().split())  # collapse repeated spaces
    return any(phrase in message for phrase in BLOCKED)
