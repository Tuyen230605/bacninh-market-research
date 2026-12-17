"""Shared constants and helpers for the Bắc Ninh Market Research ETL.

Every ETL step reads from data/raw (never modified) and writes to
data/staging -> data/processed/<release_id>, with rejects and QA logs.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import unicodedata
from datetime import date, datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw"
STAGING = DATA / "staging"
PROCESSED = DATA / "processed"
REJECTS = DATA / "rejects"
METADATA = DATA / "metadata"
QA = DATA / "qa"

ADMIN_VERSION = "2026-09-20"
PROVINCE_CODE = "24"
PROVINCE_NAME = "Thành phố Bắc Ninh"
EXPECTED_WARDS = 99
EXPECTED_COMMUNES = 54
EXPECTED_URBAN_WARDS = 45
SCHEMA_VERSION = "1.2.0"
DEFAULT_RELEASE_ID = "bn-2026-12-18"
OSM_ATTRIBUTION = "© OpenStreetMap contributors (ODbL)"

for d in (STAGING, PROCESSED, REJECTS, METADATA, QA):
    d.mkdir(parents=True, exist_ok=True)


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def today() -> str:
    return date.today().isoformat()


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def strip_accents(s: str) -> str:
    s = s.replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def norm_name(s: str | None) -> str:
    """Normalised key for matching: lower, no accents, no unit prefix, single spaces."""
    if not s:
        return ""
    s = unicodedata.normalize("NFC", s).lower().strip()
    # Strip the unit prefix BEFORE removing accents: "Phường" ≠ "Phương"/"Phượng" (real names).
    s = re.sub(r"^(phường|xã|thị trấn|tp\.?|thành phố)\s+", "", s)
    # Vietnamese tone-mark placement variants (Hoà / Hòa) collapse after accent stripping.
    s = strip_accents(s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def write_json(path: Path, obj, indent: int | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=indent, separators=None if indent else (",", ":"))


def read_json(path: Path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_csv(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = fields or (list(rows[0].keys()) if rows else [])
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({k: ("" if r.get(k) is None else r.get(k)) for k in fields})


def read_csv(path: Path) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def fc(features: list[dict]) -> dict:
    return {"type": "FeatureCollection", "features": features}


class StepLog:
    """Very small structured log, persisted to data/qa/etl_log.jsonl."""

    def __init__(self, step: str):
        self.step = step
        self.t0 = datetime.now(timezone.utc)
        self.items: dict = {}

    def set(self, **kw):
        self.items.update(kw)

    def close(self, path: Path = QA / "etl_log.jsonl"):
        rec = {
            "step": self.step,
            "started_at": self.t0.replace(microsecond=0).isoformat(),
            "duration_s": round((datetime.now(timezone.utc) - self.t0).total_seconds(), 2),
            **self.items,
        }
        with open(path, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        print(json.dumps(rec, ensure_ascii=False, indent=1))
