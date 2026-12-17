"""Validate + publish a release: sources ledger, manifest (counts, bounds, checksums, cohort), API cache.

The scoring cohort ("tập vùng đủ dữ liệu đã duyệt") is fixed here, per release, so that UI filters
can only narrow the result, never change the min–max normalisation (TECH §10, §14).
"""
from __future__ import annotations

import argparse
import pickle
import sys
from collections import Counter, defaultdict

import numpy as np
import orjson
import shapely

from common import (ADMIN_VERSION, DEFAULT_RELEASE_ID, EXPECTED_COMMUNES, EXPECTED_URBAN_WARDS,
                    EXPECTED_WARDS, METADATA, PROCESSED, QA, RAW, SCHEMA_VERSION, StepLog, now_iso,
                    read_csv, read_json, sha256, write_csv, write_json)

COHORT_MIN_POI = 10  # OSM mapping-coverage proxy: below this, "0 cửa hàng" is not trustworthy
# Competition is measured from mapped shops, so commercial mapping completeness must be adequate:
# (retail + food + finance POIs) per 10,000 residents. Below 2.0 the competitor count is not credible.
COHORT_MIN_COMMERCIAL_PER_10K = 2.0
CONFIDENCE_HIGH_PER_10K = 10.0

SOURCES = [
    {"source_id": "SRC-NQ39", "dataset": "ADM", "organization": "Quốc hội khóa XVI",
     "title": "Nghị quyết 39/2026/QH16 thành lập thành phố Bắc Ninh trực thuộc Trung ương",
     "url": "https://congbao.chinhphu.vn", "data_as_of": "2026-09-20", "license": "Văn bản QPPL (công khai)",
     "permitted_use": "Trích dẫn", "locator": "Toàn văn", "file": None,
     "notes": "Mốc admin_version 2026-09-20"},
    {"source_id": "SRC-NQ388", "dataset": "ADM", "organization": "Ủy ban Thường vụ Quốc hội",
     "title": "Nghị quyết 388/NQ-UBTVQH16 thành lập 12 phường thuộc tỉnh Bắc Ninh (hiệu lực 20/09/2026)",
     "url": "https://dbnd.1cdn.vn/2026/08/17/nq388-thanh-lap-12-phuong-bac-ninh.pdf", "data_as_of": "2026-09-20",
     "license": "Văn bản QPPL (công khai)", "permitted_use": "Trích dẫn", "locator": "Điều 1", "file": None,
     "notes": "12 xã → phường: Yên Phong, Tiên Du, Chi Lăng, Phù Lãng, Lương Tài, Gia Bình, Nhân Thắng, Hiệp Hòa, Bố Hạ, Lạng Giang, Kép, Lục Nam"},
    {"source_id": "SRC-NQ1658", "dataset": "ADM-MAPPING", "organization": "Ủy ban Thường vụ Quốc hội",
     "title": "Nghị quyết 1658/NQ-UBTVQH15 sắp xếp ĐVHC cấp xã tỉnh Bắc Ninh (16/06/2025)",
     "url": "https://hoatieu.vn/phap-luat/nghi-quyet-1658-nq-ubtvqh15-2025-233554", "data_as_of": "2025-07-01",
     "license": "Văn bản QPPL (công khai)", "permitted_use": "Trích dẫn", "locator": "Điều 1, khoản 1–99",
     "file": "legal/nq1658_mapping.psv", "notes": "Bảng ánh xạ đơn vị cũ → mới (314 dòng)"},
    {"source_id": "SRC-ADM-CODES", "dataset": "ADM", "organization": "provinces.open-api.vn (tổng hợp danh mục GSO)",
     "title": "Danh mục mã ĐVHC v2 – tỉnh/thành 24", "url": "https://provinces.open-api.vn/api/v2/p/24?depth=2",
     "data_as_of": "2025-07-01", "license": "MIT (dịch vụ), dữ liệu danh mục công khai", "permitted_use": "Tra mã",
     "locator": "wards[].code", "file": "legal/provinces_open_api_v2_p24.json",
     "notes": "Mã 5 ký tự giữ nguyên khi xã chuyển thành phường (NQ 388); đối chiếu loại theo 20/09/2026"},
    {"source_id": "SRC-POP-2896", "dataset": "POP", "organization": "Bộ Nội vụ (qua Wikipedia tiếng Việt)",
     "title": "CV 2896/BNV-CQĐP (27/05/2025) – diện tích tự nhiên, quy mô dân số ĐVHC cấp xã dự kiến",
     "url": "https://vi.wikipedia.org/wiki/Danh_sách_đơn_vị_hành_chính_thuộc_thành_phố_Bắc_Ninh",
     "data_as_of": "2025-05-27", "license": "CC BY-SA 4.0 (bản trình bày Wikipedia)", "permitted_use": "Phân tích, trích dẫn",
     "locator": "Bảng 'Danh sách các ĐVHC hiện nay', revid 75883113", "file": "legal/wiki_dsdvhc_bacninh.json",
     "notes": "Nguồn thứ cấp: population_type=admin_scale; cần đối chiếu bản gốc CV 2896 khi có"},
    {"source_id": "SRC-OSM", "dataset": "ROAD/POI/COMPANY/KCN/ADM-GEOM", "organization": "OpenStreetMap / Geofabrik",
     "title": "vietnam-latest.osm.pbf", "url": "https://download.geofabrik.de/asia/vietnam-latest.osm.pbf",
     "data_as_of": "2026-12-16", "license": "ODbL 1.0", "permitted_use": "Chia sẻ có ghi công © OpenStreetMap contributors",
     "locator": "relation 1902690 + admin_level=6", "file": "osm/vietnam-2026-12-16.osm.pbf",
     "notes": "MD5 khớp Geofabrik (aaf74f5d08effd2d339c665270e5a56d)"},
]


def load_fc(path):
    return orjson.loads(path.read_bytes())["features"]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", default=DEFAULT_RELEASE_ID)
    args = ap.parse_args()
    rel = PROCESSED / args.release
    log = StepLog("publish_release")

    # ---- sources ledger with checksums
    rows = []
    for s in SOURCES:
        f = RAW / s["file"] if s["file"] else None
        rows.append({**s, "access_date": "2026-12-18", "file_hash": ("sha256:" + sha256(f)) if f and f.exists() else ""})
    fields = ["source_id", "dataset", "organization", "title", "url", "access_date", "data_as_of", "license",
              "permitted_use", "locator", "file_hash", "notes"]
    write_csv(METADATA / "sources.csv", rows, fields)
    write_csv(rel / "sources.csv", rows, fields)

    import shutil
    shutil.copyfile(METADATA / "mapping_wards.csv", rel / "mapping_wards.csv")
    wards = load_fc(rel / "wards.geojson")
    pois = load_fc(rel / "pois.geojson")
    sites = load_fc(rel / "company_sites.geojson")
    zones = load_fc(rel / "industrial_zones.geojson")
    pop = {p["ward_code"]: p for p in read_csv(rel / "population.csv")}
    rwl = read_csv(rel / "road_ward_lengths.csv")

    # ---- hard gates (G2)
    types = Counter(w["properties"]["ward_type"] for w in wards)
    gates = {
        "wards_99": len(wards) == EXPECTED_WARDS,
        "communes_54": types["commune"] == EXPECTED_COMMUNES,
        "urban_wards_45": types["ward"] == EXPECTED_URBAN_WARDS,
        "admin_version": all(w["properties"]["admin_version"] == ADMIN_VERSION for w in wards),
        "population_fk": set(pop) == {w["id"] for w in wards},
        "poi_ids_unique": len({p["id"] for p in pois}) == len(pois),
        "site_ids_unique": len({s["id"] for s in sites}) == len(sites),
        "all_have_source": all(f["properties"].get("source_id") for f in pois + sites + wards),
        "poi_ward_fk": all(p["properties"]["ward_code"] in pop for p in pois),
        "site_ward_fk": all(s["properties"]["ward_code"] in pop for s in sites),
    }
    if not all(gates.values()):
        print("GATE FAILED", gates)
        return 1

    # ---- cohort eligibility (fixed per release)
    poi_total = Counter(p["properties"]["ward_code"] for p in pois if p["properties"]["quality_status"] != "duplicate")
    road_km = defaultdict(float)
    for r in rwl:
        road_km[r["ward_code"]] += float(r["length_m"]) / 1000
    commercial = Counter(p["properties"]["ward_code"] for p in pois if p["properties"]["quality_status"] != "duplicate"
                         and p["properties"]["category"] in ("retail", "food", "finance"))
    cohort, excluded, confidence = [], [], {}
    for w in sorted(wards, key=lambda w: w["id"]):
        code, pr = w["id"], w["properties"]
        p = pop[code]
        reasons = []
        if p["quality_status"] != "verified" or not p["population"]:
            reasons.append("Thiếu/không xác minh dân số")
        if not pr.get("area_km2_official"):
            reasons.append("Thiếu diện tích công bố")
        if road_km[code] <= 0:
            reasons.append("Không có dữ liệu đường")
        if poi_total[code] < COHORT_MIN_POI:
            reasons.append(f"Độ phủ POI OSM thấp ({poi_total[code]} < {COHORT_MIN_POI}) – rủi ro thiếu dữ liệu cạnh tranh")
        people = int(p["population"]) if p["population"] else 0
        comm10k = commercial[code] * 10000 / people if people else 0.0
        if poi_total[code] >= COHORT_MIN_POI and comm10k < COHORT_MIN_COMMERCIAL_PER_10K:
            reasons.append(f"Độ phủ POI thương mại thấp ({comm10k:.2f}/10k dân < {COHORT_MIN_COMMERCIAL_PER_10K}) – số cửa hàng có thể bị thiếu, chưa đủ tin cậy để đo cạnh tranh")
        if reasons:
            excluded.append({"ward_code": code, "name": pr["name"], "reasons": reasons})
        else:
            cohort.append(code)
            confidence[code] = {"level": "high" if comm10k >= CONFIDENCE_HIGH_PER_10K else "medium",
                                "commercial_poi_per_10k": round(comm10k, 2)}

    # ---- API cache: compact geometry + columns (raw GeoJSON stays the data deliverable)
    roads = orjson.loads((rel / "roads.geojson").read_bytes())["features"]
    keep = ["road_id", "name", "highway", "road_group", "ref", "oneway", "surface", "length_m", "ward_code", "is_main"]
    geoms = shapely.from_geojson([orjson.dumps(f["geometry"]) for f in roads])
    cols = {k: [f["properties"].get(k) for f in roads] for k in keep}
    with open(rel / "api_roads.pkl", "wb") as f:
        pickle.dump({"wkb": shapely.to_wkb(geoms), "cols": cols}, f, protocol=5)
    del roads, geoms

    prov = load_fc(rel / "province.geojson")[0]
    bounds = list(shapely.bounds(shapely.from_geojson(orjson.dumps(prov["geometry"]))))
    files = {}
    for p in sorted(rel.iterdir()):
        if p.suffix in (".geojson", ".csv", ".json") and p.name != "manifest.json":
            files[p.name] = {"sha256": sha256(p), "bytes": p.stat().st_size}
    rm = read_json(rel / "roads_manifest.json")
    manifest = {
        "release_id": args.release, "status": "published", "created_at": now_iso(), "admin_version": ADMIN_VERSION,
        "schema_version": SCHEMA_VERSION, "crs": "EPSG:4326", "bounds": [round(b, 6) for b in bounds],
        "default_pop_date": "2025-05-27", "default_pop_type": "admin_scale",
        "units": {"total": len(wards), "commune": types["commune"], "ward": types["ward"]},
        "row_counts": {"wards": len(wards), "pois": len(pois), "pois_duplicate_flagged": sum(p["properties"]["quality_status"] == "duplicate" for p in pois),
                       "company_sites": len(sites), "companies": len(read_csv(rel / "companies.csv")),
                       "industrial_zones": len(zones), "roads": rm["feature_count"], "road_km": rm["total_km"],
                       "population_rows": len(pop), "population_known": sum(1 for p in pop.values() if p["population"])},
        "gates": gates,
        "cohort": {"rule": {"population": "verified > 0", "area": "area_km2_official > 0", "roads": "road_km > 0",
                            "poi_coverage_min": COHORT_MIN_POI,
                            "commercial_poi_per_10k_min": COHORT_MIN_COMMERCIAL_PER_10K,
                            "confidence_high_per_10k": CONFIDENCE_HIGH_PER_10K},
                   "confidence": confidence,
                   "categories": ["retail", "convenience"], "ward_codes": cohort, "excluded": excluded},
        "files": files,
        "sources": [s["source_id"] for s in SOURCES],
    }
    write_json(rel / "manifest.json", manifest, indent=2)
    write_json(METADATA / "manifest.json", manifest, indent=2)
    log.set(release=args.release, gates_pass=all(gates.values()), cohort=len(cohort), excluded=len(excluded))
    log.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
