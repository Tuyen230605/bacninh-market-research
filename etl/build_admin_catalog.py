"""D01 + D04 – Administrative catalogue (99 units @ 2026-09-20) and population table.

Inputs (data/raw/legal, never modified):
  provinces_open_api_v2_p24.json   – 5-digit commune codes (catalogue after 01/07/2025)
  wiki_dsdvhc_bacninh.json         – table of 99 units at 20/09/2026 with area & population
                                     (secondary transcription of CV 2896/BNV-CQĐP, revid stored)
  nq1658_mapping.psv               – old → new mapping from NQ 1658/NQ-UBTVQH15 (16/06/2025)
Rule: a commune converted to a ward by NQ 388/NQ-UBTVQH16 keeps its code; only type changes.

Outputs:
  data/metadata/wards_catalog.csv, data/metadata/mapping_wards.csv, data/staging/population.csv
"""
from __future__ import annotations

import re
import sys
from collections import Counter

from common import (ADMIN_VERSION, EXPECTED_COMMUNES, EXPECTED_URBAN_WARDS, EXPECTED_WARDS,
                    METADATA, PROVINCE_CODE, QA, RAW, STAGING, StepLog, norm_name, read_json,
                    write_csv, write_json)

LEGAL = RAW / "legal"
# Communes converted to wards by NQ 388/NQ-UBTVQH16 (effective 20/09/2026).
NQ388_NEW_WARDS = ["Yên Phong", "Tiên Du", "Chi Lăng", "Phù Lãng", "Lương Tài", "Gia Bình",
                   "Nhân Thắng", "Hiệp Hòa", "Bố Hạ", "Lạng Giang", "Kép", "Lục Nam"]


def parse_wiki_table() -> tuple[list[dict], int]:
    doc = read_json(LEGAL / "wiki_dsdvhc_bacninh.json")["parse"]
    text = doc["wikitext"]["*"]
    start = text.index("== Danh sách các đơn vị hành chính thuộc thành phố Bắc Ninh hiện nay")
    text = text[start:]
    text = text[: text.index("\n|}")]
    rows, section = [], None
    for chunk in text.split("\n|-"):
        m = re.search(r"'''(Phường|Xã) \((\d+)\)'''", chunk)
        if m:
            section = m.group(1)
            continue
        lines = [ln for ln in chunk.strip().split("\n") if ln.startswith("|")]
        if len(lines) >= 4 and re.fullmatch(r"\|\d+", lines[0].strip()):
            name = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", lines[1][1:]).strip()
            area = lines[2][1:].strip().replace(".", "").replace(",", ".")
            pop = lines[3][1:].strip().replace(".", "")
            rows.append({
                "name": name,
                "ward_type": "ward" if section == "Phường" else "commune",
                "area_km2_official": float(area) if re.fullmatch(r"[\d.]+", area) else None,
                "population": int(pop) if pop.isdigit() else None,
                "source_row": f"{section} #{lines[0][1:].strip()}",
            })
    return rows, doc["revid"]


def main() -> int:
    log = StepLog("build_admin_catalog")
    api = read_json(LEGAL / "provinces_open_api_v2_p24.json")
    assert str(api["code"]) == PROVINCE_CODE, "Province code must be 24"
    api_by_key = {}
    for w in api["wards"]:
        name = w["name"].split(" ", 1)[1]
        api_by_key[norm_name(name)] = {"code": f'{int(w["code"]):05d}', "name": name,
                                      "type_2025": "ward" if w["division_type"] == "phường" else "commune"}

    wiki_rows, revid = parse_wiki_table()
    mapping = {}
    with open(LEGAL / "nq1658_mapping.psv", encoding="utf-8") as f:
        next(f)
        for line in f:
            clause, new_name, t25, constituents = line.rstrip("\n").split("|")
            mapping[norm_name(new_name)] = {"clause": clause, "constituents": constituents, "type_2025": t25}

    nq388 = {norm_name(n) for n in NQ388_NEW_WARDS}
    catalog, population, rejects = [], [], []
    for r in wiki_rows:
        key = norm_name(r["name"])
        a = api_by_key.get(key)
        if not a:
            rejects.append({**r, "reason": "name not in official code list"})
            continue
        expected_type = "ward" if (a["type_2025"] == "ward" or key in nq388) else "commune"
        if expected_type != r["ward_type"]:
            rejects.append({**r, "reason": f"type mismatch: catalogue implies {expected_type}"})
            continue
        m = mapping.get(key)
        catalog.append({
            "province_code": PROVINCE_CODE, "ward_code": a["code"], "name": r["name"],
            "ward_type": r["ward_type"], "type_2025": a["type_2025"],
            "converted_by_nq388": key in nq388, "admin_version": ADMIN_VERSION,
            "area_km2_official": r["area_km2_official"], "nq1658_clause": m["clause"] if m else None,
            "source_id": "SRC-ADM-CODES",
        })
        population.append({
            "ward_code": a["code"], "admin_version": ADMIN_VERSION, "reference_date": "2025-05-27",
            "population_type": "admin_scale", "population": r["population"],
            "quality_status": "verified" if r["population"] is not None else "missing",
            "source_id": "SRC-POP-2896", "source_locator": f"Bảng ĐVHC hiện nay, dòng {r['source_row']} (wiki revid {revid})",
            "method": "direct", "notes": "Quy mô dân số dự kiến theo CV 2896/BNV-CQĐP; đơn vị thành lập phường giữ nguyên quy mô (NQ 388).",
        })

    mapping_rows = []
    for c in catalog:
        m = mapping.get(norm_name(c["name"]))
        for old in (m["constituents"].split("; ") if m else []):
            mapping_rows.append({"ward_code": c["ward_code"], "new_name": c["name"], "old_unit": old,
                                 "relation": "full_merge" if "Trường bắn" not in old else "area_only",
                                 "effective_2025": "2025-07-01", "type_change_effective": ADMIN_VERSION if c["converted_by_nq388"] else "",
                                 "legal_basis": f"NQ 1658/NQ-UBTVQH15 khoản {m['clause']}" + ("; NQ 388/NQ-UBTVQH16" if c["converted_by_nq388"] else ""),
                                 "source_id": "SRC-NQ1658"})

    catalog.sort(key=lambda r: r["ward_code"])
    population.sort(key=lambda r: r["ward_code"])
    write_csv(METADATA / "wards_catalog.csv", catalog)
    write_csv(METADATA / "mapping_wards.csv", mapping_rows)
    write_csv(STAGING / "population.csv", population)
    if rejects:
        write_csv(QA / "admin_rejects.csv", rejects)

    types = Counter(c["ward_type"] for c in catalog)
    codes = [c["ward_code"] for c in catalog]
    checks = {
        "units": len(catalog), "communes": types["commune"], "wards": types["ward"],
        "unique_codes": len(set(codes)) == len(codes), "rejects": len(rejects),
        "converted_by_nq388": sum(c["converted_by_nq388"] for c in catalog),
        "mapping_rows": len(mapping_rows),
        "population_rows": len(population),
        "population_known": sum(p["population"] is not None for p in population),
        "population_sum_known": sum(p["population"] or 0 for p in population),
        "area_official_sum_km2": round(sum(c["area_km2_official"] or 0 for c in catalog), 2),
    }
    ok = (checks["units"] == EXPECTED_WARDS and checks["communes"] == EXPECTED_COMMUNES
          and checks["wards"] == EXPECTED_URBAN_WARDS and checks["unique_codes"]
          and checks["converted_by_nq388"] == 12 and not rejects)
    checks["pass"] = ok
    write_json(QA / "qa_admin_catalog.json", checks, indent=2)
    log.set(**checks)
    log.close()
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
