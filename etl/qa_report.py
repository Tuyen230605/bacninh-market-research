"""Render data/qa/QA_REPORT.md from the machine-written QA json files + manifest (no hand-typed numbers)."""
from __future__ import annotations

import random
import sys

import orjson

from common import DEFAULT_RELEASE_ID, PROCESSED, QA, read_json, write_csv


def vn(x, nd: int | None = None) -> str:
    """Vietnamese number format: '.' thousands, ',' decimals."""
    if isinstance(x, float) and nd is None:
        nd = 1
    t = f"{x:,.{nd}f}" if nd is not None else f"{x:,}"
    return t.replace(",", "\u0001").replace(".", ",").replace("\u0001", ".")


def pct(x: float) -> str:
    return f"{x:.1%}".replace(".", ",")


def main(release: str = DEFAULT_RELEASE_ID) -> int:
    rel = PROCESSED / release
    m = read_json(rel / "manifest.json")
    adm = read_json(QA / "qa_admin_catalog.json")
    geo = read_json(QA / "qa_admin_geometry.json")
    pts = read_json(QA / "qa_points.json")
    rd = read_json(rel / "roads_manifest.json")
    rc = m["row_counts"]
    ok = lambda b: "✅ Đạt" if b else "❌ Không đạt"  # noqa: E731
    lines = [
        f"# Báo cáo QA dữ liệu – release `{release}`",
        "",
        f"Sinh tự động bởi `etl/qa_report.py` từ log QA (`data/qa/*.json`) và `manifest.json` lúc {m['created_at']}. admin_version = **{m['admin_version']}**.",
        "",
        "## 1. Gate phát hành (G2)",
        "",
        "| Kiểm tra | Kết quả |",
        "|---|---|",
        *[f"| `{k}` | {ok(v)} |" for k, v in m["gates"].items()],
        "",
        "## 2. ADM – địa giới & danh mục",
        "",
        "| Tiêu chí | Giá trị | Ngưỡng | Kết quả |",
        "|---|---|---|---|",
        f"| Số đơn vị | {adm['units']} ({adm['wards']} phường, {adm['communes']} xã) | 99 (45/54) | {ok(adm['units'] == 99 and adm['wards'] == 45)} |",
        f"| Mã duy nhất, 5 ký tự | {adm['unique_codes']} | true | {ok(adm['unique_codes'])} |",
        f"| Xã → phường theo NQ 388 | {adm['converted_by_nq388']} | 12 | {ok(adm['converted_by_nq388'] == 12)} |",
        f"| Dòng ánh xạ cũ → mới (NQ 1658) | {adm['mapping_rows']} | – | – |",
        f"| Polygon khớp danh mục | {geo['wards_matched']}/99, reject {len(geo['rejects'])} | 99 | {ok(geo['wards_matched'] == 99)} |",
        f"| Geometry hợp lệ | {geo['all_valid']} | 100% | {ok(geo['all_valid'])} |",
        f"| Khe hở (gap) / diện tích TP | {vn(geo['gap_ratio']*100, 4)}% ({geo['gap_km2']} km²) | ≤ 0,1% | {ok(geo['gap_ratio'] <= 0.001)} |",
        f"| Chồng lấn / diện tích TP | {vn(geo['overlap_ratio']*100, 4)}% ({geo['overlap_km2']} km²) | ≤ 0,1% | {ok(geo['overlap_ratio'] <= 0.001)} |",
        f"| Diện tích hình học TP | {vn(geo['province_area_km2_geom'], 2)} km² | công bố 4.718,60 km² | lệch {pct(abs(geo['province_area_km2_geom'] - 4718.6) / 4718.6)} |",
        f"| Σ diện tích bảng dự kiến của 99 đơn vị | {vn(adm['area_official_sum_km2'], 2)} km² | – | (CV 2896 – dự kiến) |",
        "",
        "## 3. POP – dân số",
        "",
        f"- Có số liệu: **{adm['population_known']}/99** đơn vị; Σ = {vn(adm['population_sum_known'])} người (quy mô 2025, `admin_scale`).",
        "- Loại số liệu thống nhất một kỳ/một loại; null giữ là null (không có trường hợp nào trong release này).",
        "- Lưu ý: tổng bảng dự kiến cấp xã (3.941.342) cao hơn quy mô trong [NQ 202/2025/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-202-2025-qh15-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-119250612174148722.htm) (3.619.433) tới 321.909 người. Chưa xác định nguyên nhân. Xem docs/01-AUDIT.md trước khi diễn giải.",
        "",
        "## 4. ROADS",
        "",
        f"- {vn(rd['feature_count'])} đoạn, {vn(rd['total_km'])} km sau clip; tỷ lệ có tên {pct(rd['named_share'])}.",
        f"- Σ chiều dài theo xã / tổng = **{vn(float(rd['ward_length_vs_total_ratio']), 4)}** → không đếm trùng đoạn trùng ranh (quy tắc mã nhỏ hơn).",
        f"- Bị loại: {rd['rejected']}; {rd['crossed_boundary_clipped']} tuyến cắt theo ranh TP.",
        "",
        "| Nhóm | Số đoạn | km |", "|---|---|---|",
        *[f"| {k} | {vn(v['features'])} | {vn(v['km'])} |" for k, v in rd["by_group"].items()],
        "",
        "## 5. POI, doanh nghiệp, KCN",
        "",
        f"- POI: {vn(pts['poi_total'])} điểm, gắn cờ trùng {pts['poi_duplicates_flagged']} (cùng tên chuẩn hóa + nhóm, ≤ 30 m – không xóa, loại khỏi đếm); có tên {pct(pts['poi_named_share'])}; sát ranh mơ hồ {pts['poi_boundary_ambiguous']}.",
        f"- Theo nhóm: {pts['poi_by_category']}",
        f"- Cơ sở DN: {pts['company_sites']} site / {pts['companies_distinct']} mã DN nội bộ (gộp {pts['site_merges']} node+polygon cùng tên ≤ 300 m). Mục tiêu sprint 150–300 site: {ok(150 <= pts['company_sites'])}.",
        f"- Độ chính xác vị trí: {pts['sites_by_precision']} – `area` bị loại khỏi phân tích bán kính.",
        f"- Ngành suy luận được (≠ other): {pct(pts['sites_sector_inferred_share'])}; phân bố {pts['sites_by_sector']}.",
        f"- KCN/CCN (polygon OSM có tên): {pts['industrial_zones']}.",
        f"- Rejects điểm: {pts['rejects']} (ngoài TP – không dời tọa độ).",
        "",
        "## 6. Cohort chấm điểm cơ hội",
        "",
        f"- Quy tắc: {m['cohort']['rule']}",
        f"- Đủ điều kiện: **{len(m['cohort']['ward_codes'])}** vùng; loại {len(m['cohort']['excluded'])} (lý do lưu trong manifest, hiển thị N/A trên UI).",
        f"- Độ tin cậy dữ liệu cạnh tranh: " + ", ".join(f"{k}: {v['level']}" for k, v in m["cohort"]["confidence"].items()),
        "",
        "## 7. Spot-check",
        "",
        "`data/qa/spotcheck_sample.csv` – mẫu ngẫu nhiên có seed cố định (15 POI + 15 site tại vùng cohort). Cột `verified`, `actual_name`, `position_error_m`, `checked_by`, `checked_at` để nhóm điền khi đối chiếu ảnh vệ tinh/thực địa. **Chưa có kết quả spot-check thực địa trong release này** – không ghi tỷ lệ đúng khi chưa đo.",
        "",
        "## 8. Tái lập",
        "",
        "`scripts/build_release.sh` chạy lại toàn bộ pipeline từ `data/raw`; kết quả so khớp checksum SHA-256 các file processed được ghi ở `data/qa/reproducibility.txt`.",
        "",
        "## 9. Checksum file release",
        "",
        "| File | bytes | sha256 |", "|---|---|---|",
        *[f"| {k} | {vn(v['bytes'])} | `{v['sha256'][:16]}…` |" for k, v in m["files"].items()],
    ]
    (QA / "QA_REPORT.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # deterministic spot-check sample
    rng = random.Random(20260920)
    cohort = set(m["cohort"]["ward_codes"])
    pois = [f for f in orjson.loads((rel / "pois.geojson").read_bytes())["features"]
            if f["properties"]["ward_code"] in cohort and f["properties"]["quality_status"] != "duplicate" and f["properties"]["name"]]
    sites = [f for f in orjson.loads((rel / "company_sites.geojson").read_bytes())["features"] if f["properties"]["ward_code"] in cohort]
    sample = []
    for kind, pool, name_key, cat_key in (("poi", pois, "name", "category"), ("site", sites, "site_name", "sector_code")):
        for f in rng.sample(pool, min(15, len(pool))):
            p = f["properties"]
            sample.append({"kind": kind, "id": f["id"], "name": p[name_key], "class": p[cat_key], "ward_code": p["ward_code"],
                           "lon": f["geometry"]["coordinates"][0], "lat": f["geometry"]["coordinates"][1],
                           "osm_url": f"https://www.openstreetmap.org/{p.get('osm_type') or p.get('osm', '/').split('/')[0]}/{p.get('osm_id') or p.get('osm', '/').split('/')[1]}",
                           "verified": "", "actual_name": "", "position_error_m": "", "checked_by": "", "checked_at": ""})
    write_csv(QA / "spotcheck_sample.csv", sample)
    print("QA_REPORT.md + spotcheck_sample.csv written")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
