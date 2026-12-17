"""Transform staged OSM + admin catalogue into a publishable release (data/processed/<release_id>).

Steps (SRS §5–9, TECH §5):
  ADM   : province + 99 ward polygons (OSM admin_level 6) joined to official codes by name/type.
  ROADS : clip to city, classify road_group, geodesic length, per-ward length without double count.
  POI   : classify 8 groups, point-on-surface for polygons, ST_Covers-like ward join, dedup review.
  SITES : named works/companies/factories -> company entity + site, sector inference, precision.
  KCN   : named industrial parks/clusters (polygons) with area_ha and ward_codes.
Outputs are GeoJSON (RFC 7946, EPSG:4326, [lon,lat]) + CSV + rejects + QA json.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict

import numpy as np
import shapely
from pyproj import Geod
from shapely import STRtree

from common import (ADMIN_VERSION, DEFAULT_RELEASE_ID, EXPECTED_WARDS, METADATA, PROCESSED,
                    PROVINCE_CODE, PROVINCE_NAME, QA, REJECTS, STAGING, StepLog, fc, norm_name,
                    read_csv, strip_accents, write_csv, write_json)

GEOD = Geod(ellps="WGS84")
PROVINCE_REL = 1902690
OBSERVED_AT = "2026-12-16"  # Geofabrik snapshot timestamp


def geod_area_km2(g) -> float:
    return abs(GEOD.geometry_area_perimeter(g)[0]) / 1e6


def geod_len_m(g) -> float:
    if g.is_empty:
        return 0.0
    return GEOD.geometry_length(g)


def ndjson(name):
    with open(STAGING / f"osm_{name}.ndjson", encoding="utf-8") as f:
        for line in f:
            yield json.loads(line)


def feature(fid, geom, props):
    return {"type": "Feature", "id": fid, "geometry": shapely.geometry.mapping(geom) if geom is not None else None,
            "properties": props}


# --------------------------------------------------------------------------- ADM
def build_admin(out):
    log = StepLog("transform_admin")
    recs = list(ndjson("admin"))
    prov_rec = next(r for r in recs if r["osm_id"] == PROVINCE_REL)
    province = shapely.make_valid(shapely.from_wkt(prov_rec["wkt"]))
    shapely.prepare(province)
    catalog = {norm_name(c["name"]): c for c in read_csv(METADATA / "wards_catalog.csv")}

    wards, rejects = {}, []
    for r in recs:
        if r["tags"].get("admin_level") != "6":
            continue
        g = shapely.from_wkt(r["wkt"])
        if not province.contains(g.representative_point()):
            continue
        name = r["tags"].get("name", "")
        c = catalog.get(norm_name(name))
        osm_type = "ward" if name.lower().startswith("phường") else "commune"
        if not c:
            rejects.append({"osm_id": r["osm_id"], "name": name, "reason": "no catalogue match"})
            continue
        if not g.is_valid:
            fixed = shapely.get_parts(shapely.make_valid(g))
            g = shapely.multipolygons([p for p in fixed if p.geom_type == "Polygon"])
        if c["ward_code"] in wards:
            rejects.append({"osm_id": r["osm_id"], "name": name, "reason": "duplicate code"})
            continue
        if not isinstance(g, shapely.MultiPolygon):
            g = shapely.MultiPolygon([g])
        wards[c["ward_code"]] = {
            "geom": g, "code": c["ward_code"], "name": c["name"], "ward_type": c["ward_type"],
            "type_2025": c["type_2025"], "converted_by_nq388": c["converted_by_nq388"] == "True",
            "osm_label_type": osm_type, "osm_id": r["osm_id"],
            "area_km2_official": float(c["area_km2_official"]) if c["area_km2_official"] else None,
            "area_km2_geom": round(geod_area_km2(g), 3), "wikidata": r["tags"].get("wikidata"),
        }

    codes = sorted(wards)
    geoms = [wards[c]["geom"] for c in codes]
    union = shapely.union_all(geoms)
    prov_area = geod_area_km2(province)
    union_area = geod_area_km2(union)
    sum_area = sum(wards[c]["area_km2_geom"] for c in codes)
    overlap = max(0.0, sum_area - union_area)
    gap = geod_area_km2(shapely.difference(province, union))
    outside = geod_area_km2(shapely.difference(union, province))
    qa = {
        "wards_matched": len(wards), "expected": EXPECTED_WARDS, "rejects": rejects,
        "osm_label_type_differs_from_2026_type": [wards[c]["name"] for c in codes
                                                    if wards[c]["osm_label_type"] != wards[c]["ward_type"]],
        "all_valid": all(g.is_valid for g in geoms), "province_area_km2_geom": round(prov_area, 2),
        "union_area_km2": round(union_area, 2), "overlap_km2": round(overlap, 4),
        "gap_km2": round(gap, 4), "outside_km2": round(outside, 4),
        "gap_ratio": round(gap / prov_area, 6), "overlap_ratio": round(overlap / prov_area, 6),
    }
    qa["pass"] = (qa["wards_matched"] == EXPECTED_WARDS and qa["all_valid"]
                  and qa["gap_ratio"] <= 0.001 and qa["overlap_ratio"] <= 0.001)
    write_json(QA / "qa_admin_geometry.json", qa, indent=2)

    write_json(out / "province.geojson", fc([feature(PROVINCE_CODE, province, {
        "province_code": PROVINCE_CODE, "name": PROVINCE_NAME, "admin_version": ADMIN_VERSION,
        "area_km2_official": 4718.60, "area_km2_geom": round(prov_area, 2), "source_id": "SRC-OSM",
        "osm_relation": PROVINCE_REL})]))
    write_json(out / "wards.geojson", fc([feature(c, wards[c]["geom"], {
        "ward_code": c, "province_code": PROVINCE_CODE, "name": wards[c]["name"],
        "ward_type": wards[c]["ward_type"], "type_2025": wards[c]["type_2025"],
        "converted_by_nq388": wards[c]["converted_by_nq388"], "admin_version": ADMIN_VERSION,
        "area_km2_official": wards[c]["area_km2_official"], "area_km2_geom": wards[c]["area_km2_geom"],
        "source_id": "SRC-OSM", "code_source_id": "SRC-ADM-CODES", "osm_relation": wards[c]["osm_id"],
    }) for c in codes]))
    log.set(**{k: v for k, v in qa.items() if k != "rejects"}, rejects=len(rejects))
    log.close()
    return province, wards, codes


# --------------------------------------------------------------------------- ROADS
ROAD_GROUP = {
    "motorway": "expressway", "motorway_link": "expressway",
    "trunk": "arterial", "trunk_link": "arterial", "primary": "arterial", "primary_link": "arterial",
    "secondary": "secondary", "secondary_link": "secondary",
    "tertiary": "tertiary", "tertiary_link": "tertiary",
    "residential": "local", "unclassified": "local", "living_street": "local", "road": "local",
    "service": "alley", "pedestrian": "alley",
    "track": "path", "path": "path", "footway": "path", "cycleway": "path", "steps": "path",
}
MAIN_GROUPS = {"arterial", "secondary"}  # "đường chính" for distance; expressway is not accessible frontage
ALLEY_RE = re.compile(r"^\s*(ngõ|ngách|hẻm|kiệt)\b", re.I)


def build_roads(out, province, wards, codes):
    log = StepLog("transform_roads")
    prov_prepared = province
    shapely.prepare(prov_prepared)
    boundary = province.boundary
    rows, geoms, rejected = [], [], Counter()
    for r in ndjson("roads"):
        t = r["tags"]
        hw = t.get("highway")
        if hw in ("proposed", "construction") or t.get("construction") or t.get("proposed"):
            rejected["construction_or_proposed"] += 1
            continue
        group = ROAD_GROUP.get(hw)
        if not group:
            rejected["unsupported_highway"] += 1
            continue
        name = t.get("name")
        if group == "local" and name and ALLEY_RE.match(name):
            group = "alley"
        g = shapely.LineString(r["coords"])
        if not g.is_valid or g.length == 0:
            rejected["invalid_geometry"] += 1
            continue
        rows.append({"osm_id": r["osm_id"], "name": name, "highway": hw, "road_group": group,
                     "ref": t.get("ref"), "access": t.get("access"), "surface": t.get("surface"),
                     "oneway": t.get("oneway"), "service": t.get("service")})
        geoms.append(g)

    geoms = np.array(geoms, dtype=object)
    inside = shapely.contains_properly(prov_prepared, geoms)
    crossing = ~inside & shapely.intersects(prov_prepared, geoms)
    rejected["outside_city"] += int((~inside & ~crossing).sum())
    clipped = geoms.copy()
    clipped[crossing] = shapely.intersection(geoms[crossing], province)

    ward_geoms = [wards[c]["geom"] for c in codes]
    for wg in ward_geoms:
        shapely.prepare(wg)
    tree = STRtree(ward_geoms)

    features, rwl = [], []
    stats_group = defaultdict(lambda: {"features": 0, "km": 0.0})
    kept_idx = np.nonzero(inside | crossing)[0]
    pairs = tree.query(clipped[kept_idx], predicate="intersects")
    cand = defaultdict(list)
    for i, w in zip(pairs[0], pairs[1]):
        cand[kept_idx[i]].append(w)

    for i in kept_idx:
        g = clipped[i]
        parts = [p for p in shapely.get_parts(g) if p.geom_type in ("LineString", "MultiLineString") and not p.is_empty]
        lines = []
        for p in parts:
            lines.extend(shapely.get_parts(p))
        lines = [ln for ln in lines if ln.geom_type == "LineString" and ln.length > 0]
        if not lines:
            rejected["empty_after_clip"] += 1
            continue
        mg = shapely.MultiLineString(lines)
        row = rows[i]
        road_id = f"w{row['osm_id']}"
        length_m = round(geod_len_m(mg), 1)
        # Per-ward length, deterministic: smallest ward_code takes a shared-boundary segment.
        remaining = mg
        per_ward = {}
        for w in sorted(cand.get(i, []), key=lambda k: codes[k]):
            if remaining.is_empty:
                break
            part = shapely.intersection(remaining, ward_geoms[w])
            lm = geod_len_m(shapely.MultiLineString([x for x in shapely.get_parts(part) if x.geom_type == "LineString"])) \
                if not part.is_empty else 0.0
            if lm > 0.05:
                per_ward[codes[w]] = lm
                remaining = shapely.difference(remaining, ward_geoms[w])
        primary_ward = max(per_ward, key=per_ward.get) if per_ward else None
        for wc, lm in per_ward.items():
            rwl.append({"road_id": road_id, "ward_code": wc, "length_m": round(lm, 1)})
        props = {**{k: v for k, v in row.items() if k != "osm_id"}, "road_id": road_id,
                 "osm_type": "way", "osm_id": row["osm_id"], "length_m": length_m,
                 "ward_code": primary_ward, "is_main": row["road_group"] in MAIN_GROUPS, "source_id": "SRC-OSM"}
        features.append(feature(road_id, mg, props))
        s = stats_group[row["road_group"]]
        s["features"] += 1
        s["km"] += length_m / 1000

    write_json(out / "roads.geojson", fc(features))
    write_csv(out / "road_ward_lengths.csv", rwl, ["road_id", "ward_code", "length_m"])
    total_km = sum(s["km"] for s in stats_group.values())
    rwl_km = sum(r["length_m"] for r in rwl) / 1000
    manifest = {"feature_count": len(features), "total_km": round(total_km, 1),
                "by_group": {k: {"features": v["features"], "km": round(v["km"], 1)} for k, v in sorted(stats_group.items())},
                "named_share": round(sum(1 for f in features if f["properties"]["name"]) / max(1, len(features)), 3),
                "rejected": dict(rejected), "ward_length_km": round(rwl_km, 1),
                "ward_length_vs_total_ratio": round(rwl_km / total_km, 5) if total_km else None,
                "crossed_boundary_clipped": int(crossing.sum())}
    write_json(out / "roads_manifest.json", manifest, indent=2)
    log.set(**{k: v for k, v in manifest.items() if k != "by_group"})
    log.close()
    return features


# --------------------------------------------------------------------------- POI + COMPANIES
POI_RULES = [
    ("education", lambda t: t.get("amenity") in ("school", "college", "university", "kindergarten")),
    ("health", lambda t: t.get("amenity") in ("hospital", "clinic", "doctors", "pharmacy", "dentist") or "healthcare" in t),
    ("retail", lambda t: "shop" in t or t.get("amenity") == "marketplace"),
    ("food", lambda t: t.get("amenity") in ("restaurant", "cafe", "fast_food", "food_court", "bar", "pub", "ice_cream")),
    ("finance", lambda t: t.get("amenity") in ("bank", "atm", "bureau_de_change")),
    ("transport", lambda t: t.get("public_transport") == "station" or t.get("amenity") in ("bus_station", "fuel", "ferry_terminal")
     or t.get("railway") in ("station", "halt")),
    ("public", lambda t: t.get("amenity") in ("townhall", "post_office", "police", "library", "community_centre", "courthouse")
     or t.get("office") == "government" or t.get("tourism") in ("attraction", "museum", "hotel", "viewpoint", "guest_house")
     or t.get("leisure") == "park" or t.get("historic") in ("monument", "memorial", "temple", "archaeological_site")),
]
POI_LABEL = {"education": "Giáo dục", "health": "Y tế", "retail": "Mua sắm", "food": "Ăn uống",
             "finance": "Tài chính", "transport": "Giao thông", "public": "Công cộng/du lịch",
             "industry": "Công nghiệp (KCN)"}
CONVENIENCE = {"convenience", "supermarket", "general", "variety_store", "kiosk", "mall", "department_store",
               "marketplace", "wholesale"}


def poi_category(t):
    for cat, rule in POI_RULES:
        if rule(t):
            sub = t.get("shop") or t.get("amenity") or t.get("healthcare") or t.get("tourism") or \
                t.get("public_transport") or t.get("railway") or t.get("leisure") or t.get("office") or t.get("historic")
            return cat, sub
    return None, None


KCN_RE = re.compile(r"(khu|cụm)\s+công\s+nghiệp|\bkcn\b|\bccn\b|industrial\s+(park|zone|cluster|estate)|khu\s+chế\s+xuất", re.I)
COMPANY_NAME_RE = re.compile(r"công\s*ty|cty|co\.?,?\s*ltd|corporation|corp\b|jsc|inc\b|tnhh|cổ\s*phần|nhà\s*máy|xí\s*nghiệp|"
                             r"factory|company|group|tập\s*đoàn|hợp\s*tác\s*xã|htx", re.I)
SECTORS = [  # (code, VSIC hint, label, keyword regex)
    ("electronics", "C26-27", "Điện tử – linh kiện", r"điện\s*tử|electronic|samsung|canon|foxconn|hon\s*hai|goertek|luxshare|amkor|"
     r"semiconductor|display|pcb|optic|quang\s*học|camera|ab\s*mauri|fushan|wintek|nichia|jinko|solar|pin\b|battery|điện\s*máy|cáp\s*điện|cable|led\b"),
    ("textile", "C13-15", "Dệt may – da giày", r"\bmay\b|may\s*mặc|garment|dệt|textile|fashion|apparel|giầy|giày|shoe|footwear|sợi|yarn|len\b"),
    ("food", "C10-11", "Thực phẩm – đồ uống", r"thực\s*phẩm|food|bia\b|beer|brewery|nước\s*giải\s*khát|beverage|bánh|sữa|milk|dairy|"
     r"thức\s*ăn\s*chăn\s*nuôi|feed|cj\b|masan|acecook|mì\b|noodle|rượu|chè\b|tea\b|vải\s*thiều"),
    ("mechanical", "C24-30", "Cơ khí – kim loại – ô tô", r"cơ\s*khí|thép|steel|kim\s*loại|metal|mechanical|precision|chính\s*xác|đúc|"
     r"casting|auto|ô\s*tô|xe\s*máy|motor|honda|yamaha|piaggio|khuôn|mold|mould|machin|engineering|nhôm|alumin|đồng\b|copper"),
    ("chemical", "C20-22", "Hóa chất – nhựa – bao bì", r"hóa\s*chất|hoá\s*chất|chemical|nhựa|plastic|bao\s*bì|packag|giấy|paper|"
     r"in\s*ấn|printing|sơn\b|paint|cao\s*su|rubber|phân\s*bón|fertili|đạm|dược|pharma"),
    ("construction", "F/C23", "Xây dựng – vật liệu XD", r"xây\s*dựng|construction|vật\s*liệu|gạch|brick|xi\s*măng|cement|bê\s*tông|"
     r"concrete|gốm|ceramic|kính|glass|viglacera|đá\b|stone|cát\b|tôn\b|gạch\s*men"),
    ("wood", "C16/C31", "Gỗ – nội thất", r"\bgỗ\b|wood|furniture|nội\s*thất|đồ\s*mỹ\s*nghệ|mây\s*tre"),
    ("logistics", "H49-52", "Vận tải – kho bãi", r"logistic|kho\b|kho\s*bãi|warehouse|vận\s*tải|transport|express|icd\b|cảng|depot|"
     r"chuyển\s*phát|shipping|bến\s*xe"),
    ("it_services", "J", "CNTT – viễn thông", r"phần\s*mềm|software|công\s*nghệ\s*thông\s*tin|\bit\b|viettel|vnpt|fpt|mobifone|telecom|"
     r"viễn\s*thông|data\s*center"),
    ("energy", "D", "Điện – năng lượng – cấp nước", r"điện\s*lực|evn|trạm\s*biến\s*áp|nhiệt\s*điện|power\s*plant|cấp\s*nước|nước\s*sạch|"
     r"water\s*supply|xử\s*lý\s*nước|môi\s*trường|waste"),
]
SECTOR_RE = [(c, v, l, re.compile(rx, re.I)) for c, v, l, rx in SECTORS]
SECTOR_LABEL = {c: l for c, _, l, _ in SECTORS} | {"craft": "Làng nghề – thủ công", "services": "Dịch vụ doanh nghiệp – văn phòng",
                                                     "other": "Sản xuất – khác (chưa phân ngành)"}
SECTOR_VSIC = {c: v for c, v, _, _ in SECTORS} | {"craft": "C32", "services": "M-N", "other": None}


def sector_of(name: str, t: dict) -> tuple[str, str]:
    text = " ".join(filter(None, [name, t.get("operator"), t.get("industrial"), t.get("product"), t.get("craft"),
                                  t.get("office"), t.get("description")]))
    for code, _, _, rx in SECTOR_RE:
        if rx.search(text):
            return code, "keyword"
    if t.get("building") == "warehouse" or t.get("industrial") == "warehouse":
        return "logistics", "tag"
    if t.get("office") in ("it", "telecommunication"):
        return "it_services", "tag"
    if "craft" in t:
        return "craft", "tag"
    if "office" in t:
        return "services", "tag"
    return "other", "default"


def is_company(t: dict, name: str | None, area_ha: float | None) -> bool:
    if not name:
        return False
    if KCN_RE.search(name):
        return False
    if t.get("office") in ("government", "ngo", "political_party", "religion", "association", "educational_institution",
                           "diplomatic", "quango"):
        return False
    if "amenity" in t or "shop" in t or "tourism" in t or "healthcare" in t:
        return False
    if t.get("man_made") == "works" or "industrial" in t or "company" in t or "craft" in t:
        return True
    if t.get("office") in ("company", "it", "logistics", "telecommunication", "construction_company", "energy_supplier",
                           "industrial", "yes", "estate_agent", "insurance", "financial", "consulting"):
        return bool(COMPANY_NAME_RE.search(name)) or t.get("office") != "yes"
    if t.get("building") in ("industrial", "factory", "warehouse"):
        return True
    if t.get("landuse") == "industrial" and (area_ha or 0) < 150:
        return True
    if t.get("building") in ("office", "commercial") and COMPANY_NAME_RE.search(name):
        return True
    return False


def legal_key(name: str) -> str:
    s = strip_accents(name.lower())
    s = re.sub(r"\b(cong ty|cty|co\.?,?\s*ltd\.?|company|limited|tnhh|co phan|cp|jsc|corp(oration)?|inc|"
               r"mtv|mot thanh vien|vietnam|viet nam|vn|nha may|xi nghiep|factory|chi nhanh|branch)\b", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def build_points(out, province, wards, codes):
    log = StepLog("transform_poi_sites_kcn")
    ward_geoms = [wards[c]["geom"] for c in codes]
    tree = STRtree(ward_geoms)
    shapely.prepare(province)

    raw = []
    for r in ndjson("points"):
        raw.append((r["osm_type"], r["osm_id"], r["tags"], shapely.Point(r["lon"], r["lat"]), None))
    for r in ndjson("areas"):
        g = shapely.from_wkt(r["wkt"])
        if not g.is_valid:
            g = shapely.make_valid(g)
        if g.is_empty:
            continue
        raw.append((r["osm_type"], r["osm_id"], r["tags"], g.point_on_surface(), g))

    pts = np.array([x[3] for x in raw], dtype=object)
    in_city = shapely.covers(province, pts)
    pairs = tree.query(pts, predicate="covered_by")
    covering = defaultdict(list)
    for i, w in zip(pairs[0], pairs[1]):
        covering[i].append(codes[w])

    pois, sites_raw, kcn_raw, rejects = [], [], [], []
    for i, (otype, oid, t, pt, poly) in enumerate(raw):
        name = t.get("name") or t.get("name:vi")
        area_ha = round(geod_area_km2(poly) * 100, 2) if poly is not None and poly.geom_type in ("Polygon", "MultiPolygon") else None
        if not in_city[i]:
            rejects.append({"osm": f"{otype}/{oid}", "name": name, "reason": "outside_city", "lon": pt.x, "lat": pt.y})
            continue
        wc = sorted(covering.get(i, []))
        if not wc:
            rejects.append({"osm": f"{otype}/{oid}", "name": name, "reason": "no_ward_cover", "lon": pt.x, "lat": pt.y})
            continue
        ward_code, ambiguous = wc[0], len(wc) > 1
        if t.get("landuse") == "industrial":
            if name and KCN_RE.search(name):
                kcn_raw.append({"name": name, "geom": poly, "osm": f"{otype}/{oid}", "tags": t})
                continue
        cat, sub = poi_category(t)
        if cat:
            pois.append({"poi_id": f"{otype[0]}{oid}", "osm_type": otype, "osm_id": oid, "name": name, "category": cat,
                         "category_label": POI_LABEL[cat], "subcategory": sub, "is_convenience": (t.get("shop") or t.get("amenity")) in CONVENIENCE,
                         "address": " ".join(filter(None, [t.get("addr:housenumber"), t.get("addr:street")])) or None,
                         "ward_code": ward_code, "boundary_ambiguous": ambiguous, "geom": pt, "source_id": "SRC-OSM",
                         "observed_at": OBSERVED_AT, "coord_precision": "parcel" if poly is not None else "street",
                         "quality_status": "unverified"})
            continue
        if is_company(t, name, area_ha):
            sites_raw.append({"otype": otype, "oid": oid, "name": name, "tags": t, "pt": pt, "poly": poly,
                              "area_ha": area_ha, "ward_code": ward_code, "ambiguous": ambiguous})
        elif t.get("landuse") == "industrial" and name:
            rejects.append({"osm": f"{otype}/{oid}", "name": name, "reason": "industrial_landuse_too_large_unclassified",
                            "lon": pt.x, "lat": pt.y})

    # ---- POI dedup review: same normalised name + category within 30 m -> keep polygon, flag node.
    by_key = defaultdict(list)
    for p in pois:
        if p["name"]:
            by_key[(norm_name(p["name"]), p["category"])].append(p)
    dup_count = 0
    for group in by_key.values():
        if len(group) < 2:
            continue
        group.sort(key=lambda p: (p["osm_type"] == "node", p["poi_id"]))  # polygons first
        for j in range(1, len(group)):
            for k in range(j):
                if group[k]["quality_status"] == "duplicate":
                    continue
                d = GEOD.inv(group[j]["geom"].x, group[j]["geom"].y, group[k]["geom"].x, group[k]["geom"].y)[2]
                if d <= 30:
                    group[j]["quality_status"] = "duplicate"
                    group[j]["duplicate_of"] = group[k]["poi_id"]
                    dup_count += 1
                    break

    # ---- Company sites: merge node+polygon of same legal name within 300 m into one site.
    sites_raw.sort(key=lambda s: (s["poly"] is None, s["otype"], s["oid"]))
    sites, merged = [], 0
    by_legal = defaultdict(list)
    for s in sites_raw:
        k = legal_key(s["name"]) or norm_name(s["name"])
        dup = None
        for e in by_legal[k]:
            if GEOD.inv(s["pt"].x, s["pt"].y, e["pt"].x, e["pt"].y)[2] <= 300:
                dup = e
                break
        if dup:
            merged += 1
            dup.setdefault("merged_osm", []).append(f"{s['otype']}/{s['oid']}")
            continue
        by_legal[k].append(s)
        sites.append(s)

    companies, site_feats = {}, []
    for s in sites:
        k = legal_key(s["name"]) or norm_name(s["name"])
        cid = "C-" + re.sub(r"[^a-z0-9]+", "-", k)[:48].strip("-")
        sector, method = sector_of(s["name"], s["tags"])
        if cid not in companies:
            companies[cid] = {"company_id": cid, "tax_code": s["tags"].get("ref:vatin") or None, "legal_name": s["name"],
                              "sector_code": sector, "vsic_hint": SECTOR_VSIC[sector], "sector_label": SECTOR_LABEL[sector],
                              "sector_method": method, "status": "unknown", "source_id": "SRC-OSM",
                              "source_locator": f"{s['otype']}/{s['oid']}", "verified_at": None, "site_count": 0}
        companies[cid]["site_count"] += 1
        t = s["tags"]
        if s["poly"] is None:
            precision = "street"
        elif (s["area_ha"] or 0) <= 50:
            precision = "parcel"
        else:
            precision = "area"
        site_type = ("factory" if (t.get("man_made") == "works" or t.get("building") in ("industrial", "factory") or "industrial" in t
                                   or t.get("landuse") == "industrial") else
                     "warehouse" if t.get("building") == "warehouse" else "workshop" if "craft" in t else "office")
        sid = f"S-{s['otype'][0]}{s['oid']}"
        site_feats.append(feature(sid, s["pt"], {
            "site_id": sid, "company_id": cid, "site_name": s["name"], "site_type": site_type,
            "address_raw": " ".join(filter(None, [t.get("addr:housenumber"), t.get("addr:street"), t.get("addr:city")])) or None,
            "ward_code": s["ward_code"], "boundary_ambiguous": s["ambiguous"], "sector_code": sector,
            "sector_label": SECTOR_LABEL[sector], "sector_method": method, "coord_method": "osm_point" if s["poly"] is None else "osm_point_on_surface",
            "coord_precision": precision, "footprint_ha": s["area_ha"], "location_source_id": "SRC-OSM", "source_id": "SRC-OSM",
            "osm": f"{s['otype']}/{s['oid']}", "merged_osm": s.get("merged_osm"), "verified_at": None,
            "quality_status": "unverified"}))

    # ---- Industrial zones: merge polygons by normalised name.
    kz = defaultdict(list)
    for z in kcn_raw:
        kz[norm_name(z["name"])].append(z)
    zone_feats = []
    for key, items in sorted(kz.items()):
        geom = shapely.union_all([z["geom"] for z in items])
        zw = sorted({codes[w] for w in tree.query(geom, predicate="intersects")})
        zid = "KCN-" + re.sub(r"[^a-z0-9]+", "-", key)[:40].strip("-")
        nm = items[0]["name"]
        kind = "industrial_cluster" if re.search(r"cụm|ccn", nm, re.I) else "industrial_park"
        zone_feats.append(feature(zid, geom, {"zone_id": zid, "name": nm, "zone_kind": kind, "status": "osm_mapped",
                                              "area_ha": round(geod_area_km2(geom) * 100, 1), "ward_codes": zw,
                                              "osm": [z["osm"] for z in items], "operator": items[0]["tags"].get("operator"),
                                              "source_id": "SRC-OSM"}))

    poi_feats = [feature(p["poi_id"], p.pop("geom"), p) for p in pois]
    write_json(out / "pois.geojson", fc(poi_feats))
    write_json(out / "company_sites.geojson", fc(site_feats))
    write_csv(out / "companies.csv", sorted(companies.values(), key=lambda c: c["company_id"]))
    write_json(out / "industrial_zones.geojson", fc(zone_feats))
    write_csv(REJECTS / "points_rejects.csv", rejects, ["osm", "name", "reason", "lon", "lat"])

    cat_counts = Counter(p["properties"]["category"] for p in poi_feats if p["properties"]["quality_status"] != "duplicate")
    sec_counts = Counter(s["properties"]["sector_code"] for s in site_feats)
    prec_counts = Counter(s["properties"]["coord_precision"] for s in site_feats)
    qa = {"poi_total": len(poi_feats), "poi_duplicates_flagged": dup_count, "poi_by_category": dict(cat_counts),
          "poi_named_share": round(sum(1 for p in poi_feats if p["properties"]["name"]) / max(1, len(poi_feats)), 3),
          "poi_boundary_ambiguous": sum(1 for p in poi_feats if p["properties"]["boundary_ambiguous"]),
          "company_candidates": len(sites_raw), "company_sites": len(site_feats), "site_merges": merged,
          "companies_distinct": len(companies), "sites_by_sector": dict(sec_counts), "sites_by_precision": dict(prec_counts),
          "sites_sector_inferred_share": round(1 - sec_counts.get("other", 0) / max(1, len(site_feats)), 3),
          "industrial_zones": len(zone_feats), "rejects": dict(Counter(r["reason"] for r in rejects))}
    write_json(QA / "qa_points.json", qa, indent=2)
    log.set(**{k: v for k, v in qa.items() if not isinstance(v, dict)})
    log.close()
    return poi_feats, site_feats, zone_feats


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", default=DEFAULT_RELEASE_ID)
    args = ap.parse_args()
    out = PROCESSED / args.release
    out.mkdir(parents=True, exist_ok=True)
    province, wards, codes = build_admin(out)
    build_roads(out, province, wards, codes)
    build_points(out, province, wards, codes)
    # population is copied as-is after FK check against the 99 codes
    pop = read_csv(STAGING / "population.csv")
    assert {p["ward_code"] for p in pop} == set(codes), "population FK mismatch"
    write_csv(out / "population.csv", pop)
    return 0


if __name__ == "__main__":
    sys.exit(main())
