"""Accent-insensitive text folding for Vietnamese search (đ→d, strip tone marks)."""
import re
import unicodedata


def fold(s: str | None) -> str:
    if not s:
        return ""
    s = unicodedata.normalize("NFC", s).lower().replace("đ", "d")
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s).strip()
