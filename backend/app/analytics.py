"""Market-research computations: ward KPIs, overview, comparison, radius survey, opportunity score.

Rules (SRS §10, TECH §9–10):
- missing stays None (never 0); densities of a multi-ward aggregate = Σnumerator / Σdenominator;
- POI category filter only affects POI counts; sector filter only affects company sites;
- score uses a FIXED cohort per release (min–max on cohort), filters only narrow what is shown.
"""
from __future__ import annotations

import math
from statistics import median

import numpy as np
import shapely
from pyproj import Transformer

from .store import GEOD, ReleaseStore

UTM = Transformer.from_crs("EPSG:4326", "EPSG:32648", always_xy=True)
COMPONENTS = ("density", "competition", "road", "business")
COMPONENT_LABEL = {
    "density": "Mật độ dân cư (nhu cầu)",
    "competition": "Mức cạnh tranh /10.000 dân (đảo chiều)",
    "road": "Mật độ đường (kết nối)",
    "business": "Mật độ cơ sở DN thu thập (hoạt động kinh tế)",
}
DEFAULT_WEIGHTS = {"density": 0.4, "competition": 0.3, "road": 0.2, "business": 0.1}


def r(x, nd=2):
    return None if x is None else round(x, nd)


def target_count(store: ReleaseStore, code: str, target: str) -> int:
    if target == "convenience":
        return store.conv_counts.get(code, 0)
    return store.poi_counts[code].get(target, 0)


# ---------------------------------------------------------------------------- ward records
def ward_record(store: ReleaseStore, code: str, pop_date: str, pop_type: str,
                categories: list[str] | None = None, sectors: list[str] | None = None,
                target: str = "retail") -> dict:
    props = store.ward_props[code]
    area, area_basis = store.area_km2(code)
    people, prec = store.people(code, pop_date, pop_type)
    pc = store.poi_counts[code]
    poi_count = sum(v for k, v in pc.items() if not categories or k in categories)
    sc = store.site_counts[code]
    site_count = sum(v for k, v in sc.items() if not sectors or k in sectors)
    companies = set()
    for k, ids in store.company_by_ward_sector[code].items():
        if not sectors or k in sectors:
            companies |= ids
    road_km = store.road_km.get(code, 0.0)
    tcount = target_count(store, code, target)
    valid_pop = people is not None and people > 0
    valid_area = area is not None and area > 0
    return {
        "ward_code": code, "name": props["name"], "ward_type": props["ward_type"],
        "area_km2": r(area, 2), "area_basis": area_basis, "area_km2_geom": props.get("area_km2_geom"),
        "population": people, "population_quality": prec["quality_status"] if prec else "missing",
        "population_source": prec["source_id"] if prec else None,
        "density": r(people / area, 1) if valid_pop and valid_area else None,
        "poi_count": poi_count, "poi_by_category": dict(pc),
        "target_category": target, "target_count": tcount,
        "target_per_10k": r(tcount * 10000 / people, 2) if valid_pop else None,
        "people_per_target": r(people / tcount, 0) if valid_pop and tcount > 0 else None,
        "site_count": site_count, "site_area_only": store.site_area_counts.get(code, 0),
        "company_count_distinct": len(companies),
        "site_density": r(site_count / area, 3) if valid_area else None,
        "road_km": r(road_km, 1), "road_density": r(road_km / area, 2) if valid_area else None,
        "in_cohort": code in store.cohort,
    }


def aggregate(records: list[dict]) -> dict:
    """Σ numerator / Σ denominator over records that have both terms."""
    with_pop = [x for x in records if x["population"] is not None]
    pop_known = sum(x["population"] for x in with_pop)
    paired = [x for x in with_pop if x["area_km2"] and x["area_km2"] > 0]
    area_pop = sum(x["area_km2"] for x in paired)
    area_all = sum(x["area_km2"] for x in records if x["area_km2"])
    target = sum(x["target_count"] for x in with_pop)
    return {
        "sum_pop_known": pop_known if with_pop else None,
        "population_covered_wards": len(with_pop),
        "density": r(sum(x["population"] for x in paired) / area_pop, 1) if area_pop else None,
        "poi_count": sum(x["poi_count"] for x in records),
        "site_count": sum(x["site_count"] for x in records),
        "company_count_distinct": None,  # filled by caller (needs set union)
        "road_km": r(sum(x["road_km"] for x in records), 1),
        "road_density": r(sum(x["road_km"] for x in records) / area_all, 2) if area_all else None,
        "area_km2": r(area_all, 2),
        "target_per_10k": r(target * 10000 / pop_known, 2) if pop_known else None,
    }


def overview(store: ReleaseStore, ward_codes, categories, sectors, pop_date, pop_type, target="retail") -> dict:
    codes = ward_codes or store.ward_codes
    recs = [ward_record(store, c, pop_date, pop_type, categories, sectors, target) for c in codes]
    agg = aggregate(recs)
    companies = set()
    for c in codes:
        for k, ids in store.company_by_ward_sector[c].items():
            if not sectors or k in sectors:
                companies |= ids
    agg["company_count_distinct"] = len(companies)
    cat_counts = {}
    for c in codes:
        for k, v in store.poi_counts[c].items():
            if not categories or k in categories:
                cat_counts[k] = cat_counts.get(k, 0) + v
    sec_counts = {}
    for c in codes:
        for k, v in store.site_counts[c].items():
            if not sectors or k in sectors:
                sec_counts[k] = sec_counts.get(k, 0) + v
    sec_labels = dict(store.sectors)
    top_pop = sorted([x for x in recs if x["population"]], key=lambda x: (-x["population"], x["ward_code"]))[:10]
    top_sites = sorted(recs, key=lambda x: (-x["site_count"], x["ward_code"]))[:10]
    top_density = sorted([x for x in recs if x["density"]], key=lambda x: (-x["density"], x["ward_code"]))[:10]
    urban = [x for x in recs if x["ward_type"] == "ward"]
    rural = [x for x in recs if x["ward_type"] == "commune"]
    return {
        "metrics": {**agg, "population_expected_wards": len(codes), "wards_selected": len(codes)},
        "categories": [{"key": k, "count": v} for k, v in sorted(cat_counts.items(), key=lambda kv: -kv[1])],
        "sectors": [{"key": k, "label": sec_labels.get(k, k), "count": v} for k, v in sorted(sec_counts.items(), key=lambda kv: -kv[1])],
        "top_wards": {
            "population": [{"ward_code": x["ward_code"], "name": x["name"], "value": x["population"]} for x in top_pop],
            "site_count": [{"ward_code": x["ward_code"], "name": x["name"], "value": x["site_count"]} for x in top_sites if x["site_count"]],
            "density": [{"ward_code": x["ward_code"], "name": x["name"], "value": x["density"]} for x in top_density],
        },
        "urban_rural": {
            "ward": {**aggregate(urban), "n": len(urban)} if urban else None,
            "commune": {**aggregate(rural), "n": len(rural)} if rural else None,
        },
    }


# ---------------------------------------------------------------------------- radius
def geodesic_circle(lon: float, lat: float, radius_m: float, n: int = 72) -> shapely.Polygon:
    az = np.linspace(0, 360, n, endpoint=False)
    lons, lats, _ = GEOD.fwd(np.full(n, lon), np.full(n, lat), az, np.full(n, radius_m))
    return shapely.Polygon(np.column_stack([lons, lats]))


def _within(layer, lon, lat, radius_m):
    if not layer.ids:
        return np.zeros(0, dtype=int), np.zeros(0)
    dlat = radius_m / 110_574.0 * 1.05
    dlon = radius_m / (111_320.0 * math.cos(math.radians(lat))) * 1.05
    cand = layer.tree.query(shapely.box(lon - dlon, lat - dlat, lon + dlon, lat + dlat))
    if len(cand) == 0:
        return cand, np.zeros(0)
    _, _, dist = GEOD.inv(np.full(len(cand), lon), np.full(len(cand), lat), layer.lon[cand], layer.lat[cand])
    keep = dist <= radius_m
    order = np.lexsort((np.array([layer.ids[i] for i in cand[keep]]), dist[keep]))
    return cand[keep][order], dist[keep][order]


def nearest_main_road(store: ReleaseStore, lon: float, lat: float, search_m: float = 15000) -> dict | None:
    d = search_m / 111_000
    cand = store.main_road_tree.query(shapely.box(lon - d, lat - d, lon + d, lat + d))
    if len(cand) == 0:
        return None
    idx = store.main_road_idx[cand]
    px, py = UTM.transform(lon, lat)
    p = shapely.Point(px, py)
    lines = shapely.transform(store.road_geoms[idx], lambda xy: np.column_stack(UTM.transform(xy[:, 0], xy[:, 1])))
    dist = shapely.distance(p, lines)
    k = int(np.argmin(dist))
    ri = idx[k]
    return {"distance_m": round(float(dist[k]), 0), "road_id": store.road_cols["road_id"][ri],
            "name": store.road_cols["name"][ri], "highway": store.road_cols["highway"][ri],
            "ref": store.road_cols["ref"][ri]}


def radius(store: ReleaseStore, lon, lat, radius_m, categories, sectors, pop_date, pop_type,
           include_pop_estimate=False, list_limit=100) -> dict:
    circle = geodesic_circle(lon, lat, radius_m)
    crosses = not store.province.covers(circle)
    poi_idx, poi_d = _within(store.pois, lon, lat, radius_m)
    site_idx, site_d = _within(store.sites, lon, lat, radius_m)
    by_cat, items = {}, []
    conv = 0
    for i, d in zip(poi_idx, poi_d):
        p = store.pois.props[i]
        if p["quality_status"] == "duplicate" or (categories and p["category"] not in categories):
            continue
        by_cat[p["category"]] = by_cat.get(p["category"], 0) + 1
        conv += 1 if p.get("is_convenience") else 0
        items.append({"kind": "poi", "id": store.pois.ids[i], "name": p["name"], "type": p["category"],
                      "subtype": p["subcategory"], "distance_m": round(float(d)), "ward_code": p["ward_code"]})
    by_sec, excluded_area = {}, 0
    sec_label = dict(store.sectors)
    for i, d in zip(site_idx, site_d):
        p = store.sites.props[i]
        if p["coord_precision"] in ("area", "unknown"):
            excluded_area += 1
            continue
        if sectors and p["sector_code"] not in sectors:
            continue
        by_sec[p["sector_code"]] = by_sec.get(p["sector_code"], 0) + 1
        items.append({"kind": "site", "id": store.sites.ids[i], "name": p["site_name"], "type": p["sector_code"],
                      "subtype": p["sector_label"], "distance_m": round(float(d)), "ward_code": p["ward_code"]})
    items.sort(key=lambda x: (x["distance_m"], x["id"]))
    out = {
        "center": [lon, lat], "radius_m": radius_m, "crosses_boundary": crosses,
        "center_wards": store.wards_covering(lon, lat),
        "totals": {"poi": sum(by_cat.values()), "convenience_like": conv, "site": sum(by_sec.values()),
                   "site_excluded_area_precision": excluded_area},
        "by_category": [{"key": k, "count": v} for k, v in sorted(by_cat.items(), key=lambda kv: -kv[1])],
        "by_sector": [{"key": k, "label": sec_label.get(k, k), "count": v} for k, v in sorted(by_sec.items(), key=lambda kv: -kv[1])],
        "nearest_main_road": nearest_main_road(store, lon, lat),
        "items": items[:list_limit], "items_total": len(items),
        "query_geometry": shapely.geometry.mapping(circle),
        "precision_rule": "Khoảng cách đường chim bay (geodesic WGS84). Loại site precision area/unknown. "
                          "Không phải vùng phục vụ theo mạng đường, không suy ra thời gian di chuyển.",
    }
    if include_pop_estimate:
        est, parts = 0.0, []
        for i in store.ward_tree.query(circle, predicate="intersects"):
            code = store.ward_codes[i]
            people, _ = store.people(code, pop_date, pop_type)
            if people is None:
                parts.append({"ward_code": code, "share": None, "people": None})
                continue
            wg = store.ward_geom[code]
            inter = shapely.intersection(wg, circle)
            share = abs(GEOD.geometry_area_perimeter(inter)[0]) / abs(GEOD.geometry_area_perimeter(wg)[0])
            est += people * share
            parts.append({"ward_code": code, "name": store.ward_props[code]["name"], "share": round(share, 4),
                          "people": round(people * share)})
        out["population_estimate"] = {
            "value": round(est, -1), "method": "area_weighted",
            "assumption": "ƯỚC TÍNH: giả định dân phân bố đều trong mỗi xã/phường; không phải số chính thức.",
            "parts": parts, "missing": any(p["people"] is None for p in parts),
        }
    return out


# ---------------------------------------------------------------------------- score
def _norm(values: dict[str, float]) -> tuple[dict[str, float], float, float]:
    lo, hi = min(values.values()), max(values.values())
    if hi - lo < 1e-12:
        return {k: 0.5 for k in values}, lo, hi
    return {k: (v - lo) / (hi - lo) for k, v in values.items()}, lo, hi


def score(store: ReleaseStore, pop_date, pop_type, target: str, weights: dict[str, float],
          ward_codes: list[str] | None = None, sensitivity_runs: int = 400) -> dict:
    recs = {c: ward_record(store, c, pop_date, pop_type, target=target) for c in store.cohort}
    raw, excluded = {k: {} for k in COMPONENTS}, []
    for c, x in recs.items():
        vals = {"density": x["density"], "competition": x["target_per_10k"], "road": x["road_density"],
                "business": x["site_density"]}
        miss = [k for k, v in vals.items() if v is None]
        if miss:
            excluded.append({"ward_code": c, "name": x["name"], "reasons": [f"Thiếu chỉ báo: {', '.join(miss)}"]})
            continue
        for k, v in vals.items():
            raw[k][c] = v
    codes = sorted(raw["density"])
    norm, stats = {}, {}
    for k in COMPONENTS:
        n, lo, hi = _norm(raw[k]) if codes else ({}, None, None)
        norm[k] = n
        vals = list(raw[k].values())
        stats[k] = {"min": lo, "max": hi, "median": median(vals) if vals else None}

    def compute(w: dict[str, float]) -> dict[str, float]:
        return {c: 100 * (w["density"] * norm["density"][c] + w["competition"] * (1 - norm["competition"][c])
                          + w["road"] * norm["road"][c] + w["business"] * norm["business"][c]) for c in codes}

    scores = compute(weights)
    ranked_codes = sorted(codes, key=lambda c: (-round(scores[c], 6), c))
    rank = {c: i + 1 for i, c in enumerate(ranked_codes)}

    # Robustness: Dirichlet perturbation around chosen weights (deterministic seed).
    rng = np.random.default_rng(20260920)
    alpha = np.array([max(weights[k], 0.01) * 40 for k in COMPONENTS])
    top5_hits = {c: 0 for c in codes}
    for wv in rng.dirichlet(alpha, size=sensitivity_runs):
        s = compute(dict(zip(COMPONENTS, wv)))
        for c in sorted(codes, key=lambda c: (-s[c], c))[:5]:
            top5_hits[c] += 1

    med_ratio = stats["competition"]["median"]
    ranked = []
    for c in ranked_codes:
        x = recs[c]
        contrib = {
            "density": weights["density"] * norm["density"][c],
            "competition": weights["competition"] * (1 - norm["competition"][c]),
            "road": weights["road"] * norm["road"][c],
            "business": weights["business"] * norm["business"][c],
        }
        # strengths / weaknesses relative to the cohort (normalised position, direction-aware)
        pos = {"density": norm["density"][c], "competition": 1 - norm["competition"][c],
               "road": norm["road"][c], "business": norm["business"][c]}
        order = sorted(COMPONENTS, key=lambda k: -pos[k])
        strengths = [k for k in order if pos[k] >= 0.5][:2]
        weaknesses = [k for k in reversed(order) if pos[k] < 0.5][:2]
        expected = x["population"] / 10000 * med_ratio if med_ratio is not None else None
        gap = round(expected - x["target_count"], 1) if expected is not None else None
        hi_demand = x["density"] >= stats["density"]["median"]
        lo_comp = x["target_per_10k"] <= stats["competition"]["median"]
        quadrant, strategy = {
            (True, True): ("demand_high_comp_low", "Ưu tiên khảo sát mở mới. Mật độ dân cao và số điểm bán trên đầu người không vượt trung vị. Kiểm tra các đối thủ chưa được ghi nhận."),
            (True, False): ("demand_high_comp_high", "Mật độ dân và điểm bán đều cao. Khảo sát nhu cầu theo ca, giờ mở cửa và dịch vụ khác biệt."),
            (False, True): ("demand_low_comp_low", "Mật độ dân thấp. Kiểm tra chi phí mặt bằng và khả năng phục vụ bằng mô hình nhỏ."),
            (False, False): ("demand_low_comp_high", "Mật độ dân thấp và tỷ lệ điểm bán cao. Xếp sau các vùng khác trong lịch khảo sát."),
        }[(hi_demand, lo_comp)]
        ranked.append({
            "rank": rank[c], "ward_code": c, "name": x["name"], "ward_type": x["ward_type"],
            "score": round(scores[c], 1),
            "raw": {"density": x["density"], "competition": x["target_per_10k"], "road": x["road_density"],
                    "business": x["site_density"], "population": x["population"], "target_count": x["target_count"],
                    "people_per_target": x["people_per_target"], "area_km2": x["area_km2"]},
            "norm": {k: round(norm[k][c], 4) for k in COMPONENTS},
            "contribution": {k: round(100 * v, 1) for k, v in contrib.items()},
            "strengths": [{"key": k, "label": COMPONENT_LABEL[k], "position": round(pos[k], 2)} for k in strengths],
            "weaknesses": [{"key": k, "label": COMPONENT_LABEL[k], "position": round(pos[k], 2)} for k in weaknesses],
            "quadrant": quadrant, "strategy": strategy,
            "market_gap": {"expected_at_median": r(expected, 1), "actual": x["target_count"], "gap": gap,
                           "note": "Chênh lệch chỉ đo số điểm bán so với trung vị của nhóm. Sức mua và lưu lượng khách cần khảo sát riêng."},
            "robustness_top5": round(top5_hits[c] / sensitivity_runs, 3),
            "data_confidence": store.cohort_confidence.get(c, {"level": "medium"}),
        })
    shown = [x for x in ranked if not ward_codes or x["ward_code"] in ward_codes]
    return {
        "target_category": target, "weights": weights, "pop_date": pop_date, "pop_type": pop_type,
        "cohort_ward_codes": store.cohort, "scored_count": len(codes), "excluded": excluded + store.cohort_excluded,
        "normalization": {"method": "min-max on fixed cohort; competition inverted (1 - norm)", "stats": stats},
        "formula": "Score = 100 × (w1·N(mật độ dân) + w2·(1 − N(cạnh tranh/10k)) + w3·N(mật độ đường) + w4·N(mật độ cơ sở DN))",
        "sensitivity": {"runs": sensitivity_runs, "method": "Dirichlet(α = 40·w) quanh bộ trọng số đang chọn; tỷ lệ lần lọt top 5"},
        "ranked": shown, "top5": [x["ward_code"] for x in ranked[:5]],
        "label": "Sàng lọc khảo sát – không phải dự báo doanh thu/lợi nhuận",
    }
