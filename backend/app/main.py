"""Bắc Ninh Market Research – internal REST API (/api/v1). Not the WeMap API.

Contract: BN-MR-TECH-02 §6–7. Every data endpoint (except /health, /meta) requires release_id;
a wrong/unpublished release returns 409. Errors: {"error": {"code", "message", "request_id"}}.
"""
from __future__ import annotations

import csv
import io
import logging
import os
import re
import time
import uuid
from pathlib import Path
from typing import Annotated, Literal

import numpy as np
import shapely
from fastapi import Depends, FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
import orjson
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

from . import analytics as A
from .store import ReleaseStore
from .text import fold

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = Path(os.getenv("DATA_DIR", ROOT / "data" / "processed"))
RELEASE_ID = os.getenv("RELEASE_ID", "bn-2026-12-18")
APP_ENV = os.getenv("APP_ENV", "demo")
CORS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", ROOT / "frontend" / "dist"))

class ORJSONResponse(JSONResponse):
    """orjson renderer (numpy-aware); avoids FastAPI's deprecated ORJSONResponse."""

    def render(self, content) -> bytes:
        return orjson.dumps(content, option=orjson.OPT_SERIALIZE_NUMPY | orjson.OPT_NON_STR_KEYS)


log = logging.getLogger("bnmr")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

app = FastAPI(title="Bắc Ninh Market Research API", version="1.2.0", default_response_class=ORJSONResponse,
              docs_url="/api/docs", openapi_url="/api/v1/openapi.json")
app.add_middleware(GZipMiddleware, minimum_size=1024)
app.add_middleware(CORSMiddleware, allow_origins=CORS, allow_methods=["GET", "POST"], allow_headers=["*"])

_t0 = time.time()
STORE = ReleaseStore(DATA_DIR, RELEASE_ID)
log.info("release %s loaded in %.1fs", RELEASE_ID, time.time() - _t0)

POI_CATS = set(STORE.poi_categories)
SECTORS = {k for k, _ in STORE.sectors}
ROAD_GROUPS = ["expressway", "arterial", "secondary", "tertiary", "local", "alley", "path"]
DEFAULT_POP = (STORE.manifest["default_pop_date"], STORE.manifest["default_pop_type"])


# ------------------------------------------------------------------------- errors & middleware
class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        self.status, self.code, self.message = status, code, message


@app.middleware("http")
async def request_context(request: Request, call_next):
    rid = request.headers.get("x-request-id") or uuid.uuid4().hex[:12]
    request.state.request_id = rid
    t = time.perf_counter()
    response = await call_next(request)
    ms = (time.perf_counter() - t) * 1000
    response.headers["x-request-id"] = rid
    response.headers["server-timing"] = f"app;dur={ms:.1f}"
    if request.url.path.startswith("/api/"):
        log.info("rid=%s %s %s %s %.1fms release=%s", rid, request.method, request.url.path, response.status_code, ms, RELEASE_ID)
    return response


def _err(request: Request, status: int, code: str, message: str):
    return ORJSONResponse({"error": {"code": code, "message": message,
                                     "request_id": getattr(request.state, "request_id", None)}}, status_code=status)


@app.exception_handler(ApiError)
async def api_error(request: Request, exc: ApiError):
    return _err(request, exc.status, exc.code, exc.message)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {}
    loc = ".".join(str(x) for x in first.get("loc", []))
    return _err(request, 422, "INVALID_PARAMS", f"Tham số không hợp lệ: {loc} – {first.get('msg', '')}")


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):
    log.exception("unhandled rid=%s", getattr(request.state, "request_id", None))
    return _err(request, 500, "INTERNAL", "Lỗi nội bộ")


# ------------------------------------------------------------------------- common params
def require_release(release_id: Annotated[str, Query(min_length=1, max_length=64)]) -> ReleaseStore:
    if release_id != STORE.release_id:
        raise ApiError(409, "RELEASE_NOT_AVAILABLE", f"Release '{release_id}' chưa publish hoặc không phải release hiện hành")
    if STORE.admin_version != "2026-09-20":
        raise ApiError(409, "ADMIN_VERSION_MISMATCH", "admin_version phải là 2026-09-20")
    return STORE


Store = Annotated[ReleaseStore, Depends(require_release)]


def check_codes(codes: list[str] | None) -> list[str]:
    codes = codes or []
    bad = [c for c in codes if c not in STORE.ward_props]
    if bad:
        raise ApiError(422, "UNKNOWN_WARD_CODE", f"Mã xã/phường không tồn tại: {', '.join(bad[:5])}")
    return sorted(set(codes))


def check_allow(values: list[str] | None, allowed: set[str], code: str) -> list[str]:
    values = values or []
    bad = [v for v in values if v not in allowed]
    if bad:
        raise ApiError(422, code, f"Giá trị không hợp lệ: {', '.join(bad[:5])}")
    return sorted(set(values))


def pop_period(pop_date: str | None, pop_type: str | None) -> tuple[str, str]:
    d, t = pop_date or DEFAULT_POP[0], pop_type or DEFAULT_POP[1]
    if (d, t) not in STORE.pop_periods:
        raise ApiError(422, "UNKNOWN_POP_PERIOD", f"Không có kỳ dân số {d}/{t}")
    return d, t


def parse_bbox(bbox: str | None) -> tuple[float, float, float, float] | None:
    if bbox is None:
        return None
    try:
        a = [float(x) for x in bbox.split(",")]
    except ValueError:
        raise ApiError(400, "INVALID_BBOX", "Vùng không hợp lệ") from None
    if len(a) != 4 or not (-180 <= a[0] < a[2] <= 180 and -90 <= a[1] < a[3] <= 90):
        raise ApiError(400, "INVALID_BBOX", "Vùng không hợp lệ")
    return a[0], a[1], a[2], a[3]


def geojson(features: list[dict], **extra) -> ORJSONResponse:
    return ORJSONResponse({"type": "FeatureCollection", "features": features, **extra}, media_type="application/geo+json")


# ------------------------------------------------------------------------- meta
@app.get("/api/v1/health")
def health():
    return {"status": "ok", "release_loaded": STORE.release_id, "uptime_s": round(time.time() - _t0)}


@app.get("/api/v1/meta")
def meta():
    m = STORE.manifest
    return {
        "release_id": STORE.release_id, "admin_version": STORE.admin_version, "app_env": APP_ENV,
        "province": {"code": "24", "name": "Thành phố Bắc Ninh"},
        "units": m["units"], "bbox": m["bounds"],
        "default_pop_date": m["default_pop_date"], "default_pop_type": m["default_pop_type"],
        "pop_periods": [{"date": d, "type": t} for d, t in STORE.pop_periods],
        "layers": ["province", "wards", "roads", "pois", "population", "company_sites", "industrial_zones"],
        "poi_categories": STORE.poi_categories,
        "sectors": [{"key": k, "label": lbl} for k, lbl in STORE.sectors],
        "road_groups": ROAD_GROUPS,
        "row_counts": m["row_counts"],
        "road_stats": {
            "segments": {g: int(np.count_nonzero(STORE.road_group == g)) for g in ROAD_GROUPS},
            "named": sum(bool(name) for name in STORE.road_cols["name"]),
        },
        "coverage": {
            "population_wards": f'{m["row_counts"]["population_known"]}/{m["units"]["total"]}',
            "company_sites": m["row_counts"]["company_sites"],
            "company_sites_used": sum(sum(group.values()) for group in STORE.site_counts.values()),
            "company_wards": sum(bool(group) for group in STORE.site_counts.values()),
            "poi_wards": sum(bool(group) for group in STORE.poi_counts.values()),
            "population_sum": sum(STORE.people(code, *DEFAULT_POP)[0] or 0 for code in STORE.ward_codes),
            "company_note": "Mẫu thu thập từ OSM (cơ sở có tên, tọa độ); không đại diện toàn bộ doanh nghiệp.",
            "poi_note": "POI OSM snapshot 2026-12-16; độ phủ không đồng đều giữa đô thị và nông thôn.",
        },
        "cohort": {"ward_codes": m["cohort"]["ward_codes"], "rule": m["cohort"]["rule"], "excluded_count": len(m["cohort"]["excluded"])},
        "sources_summary": [{"source_id": s["source_id"], "title": s["title"], "data_as_of": s["data_as_of"]} for s in STORE.sources],
        "gates": m["gates"], "created_at": m["created_at"], "schema_version": m["schema_version"],
    }


@app.get("/api/v1/sources")
def sources(store: Store):
    return {"items": store.sources, "release_id": store.release_id}


# ------------------------------------------------------------------------- geo
@app.get("/api/v1/geo/province")
def geo_province(store: Store):
    return geojson([store.province_feature])


@app.get("/api/v1/geo/wards")
def geo_wards(store: Store, pop_date: str | None = None, pop_type: str | None = None,
              target: Literal["retail", "convenience"] = "retail",
              categories: Annotated[list[str] | None, Query()] = None,
              sectors: Annotated[list[str] | None, Query()] = None):
    d, t = pop_period(pop_date, pop_type)
    cats = check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY")
    secs = check_allow(sectors, SECTORS, "UNKNOWN_SECTOR")
    feats = []
    for c in store.ward_codes:
        rec = A.ward_record(store, c, d, t, cats, secs, target)
        rec.pop("poi_by_category")
        feats.append({"type": "Feature", "id": c, "geometry": store.ward_geojson_simpl[c],
                      "properties": {**rec, "converted_by_nq388": store.ward_props[c]["converted_by_nq388"],
                                     "type_2025": store.ward_props[c]["type_2025"], "bbox": store.ward_bbox[c],
                                     "source_id": "SRC-OSM", "population_period": f"{d} · {t}"}})
    return geojson(feats, release_id=store.release_id, admin_version=store.admin_version)


@app.get("/api/v1/geo/wards/{code}")
def geo_ward_detail(code: str, store: Store, pop_date: str | None = None, pop_type: str | None = None):
    if code not in store.ward_props:
        raise ApiError(404, "NOT_FOUND", "Không tìm thấy xã/phường")
    d, t = pop_period(pop_date, pop_type)
    rec = A.ward_record(store, code, d, t)
    _, prec = store.people(code, d, t)
    return {"type": "Feature", "id": code, "geometry": store.ward_geojson[code],
            "properties": {**store.ward_props[code], **rec, "population_record": prec,
                           "aliases": store.aliases.get(code, []), "bbox": store.ward_bbox[code]}}


ZOOM_GROUPS = [(0, {"expressway", "arterial"}), (11, {"expressway", "arterial", "secondary", "tertiary"}),
               (13, {"expressway", "arterial", "secondary", "tertiary", "local"}), (15, set(ROAD_GROUPS))]
ROAD_BUDGET = 25000


@app.get("/api/v1/geo/roads")
def geo_roads(store: Store, bbox: str, zoom: Annotated[float, Query(ge=0, le=22)],
              road_groups: Annotated[list[str] | None, Query()] = None):
    b = parse_bbox(bbox)
    groups = check_allow(road_groups, set(ROAD_GROUPS), "UNKNOWN_ROAD_GROUP") or ROAD_GROUPS
    allowed = next(g for z, g in reversed(ZOOM_GROUPS) if zoom >= z)
    groups = [g for g in groups if g in allowed]
    idx = store.road_tree.query(shapely.box(*b))
    if len(idx) and groups:
        idx = idx[np.isin(store.road_group[idx], groups)]
    else:
        idx = np.zeros(0, dtype=int)
    if len(idx) > ROAD_BUDGET:
        raise ApiError(413, "QUERY_TOO_BROAD", f"{len(idx)} đoạn đường trong vùng – hãy phóng to hoặc thu hẹp vùng")
    tol = 0 if zoom >= 15 else 360 / (256 * 2 ** zoom) * 0.6
    geoms = store.road_geoms[np.sort(idx)]
    if tol:
        geoms = shapely.simplify(geoms, tol)
    cols = store.road_cols
    feats = []
    for i, g in zip(np.sort(idx), geoms):
        feats.append({"type": "Feature", "id": cols["road_id"][i], "geometry": shapely.geometry.mapping(g),
                      "properties": {"road_id": cols["road_id"][i], "name": cols["name"][i], "highway": cols["highway"][i],
                                     "road_group": cols["road_group"][i], "ref": cols["ref"][i],
                                     "length_m": cols["length_m"][i], "ward_code": cols["ward_code"][i]}})
    return geojson(feats, groups=groups, zoom_rule="nhóm đường hiển thị theo zoom; hình hiển thị đã đơn giản hóa")


def _point_feature(layer, i, props_keys=None):
    p = layer.props[i]
    return {"type": "Feature", "id": layer.ids[i], "geometry": {"type": "Point", "coordinates": [layer.lon[i], layer.lat[i]]},
            "properties": {k: p.get(k) for k in props_keys} if props_keys else p}


POI_KEYS = ["poi_id", "name", "category", "category_label", "subcategory", "is_convenience", "address", "ward_code",
            "source_id", "coord_precision", "quality_status"]
SITE_KEYS = ["site_id", "company_id", "site_name", "site_type", "sector_code", "sector_label", "ward_code",
             "coord_precision", "footprint_ha", "source_id", "quality_status"]


def _filter_points(layer, bbox, ward_codes, pred):
    idx = layer.tree.query(shapely.box(*bbox)) if bbox else np.arange(len(layer.ids))
    wc = set(ward_codes)
    return [int(i) for i in np.sort(idx) if (not wc or layer.props[i]["ward_code"] in wc) and pred(layer.props[i])]


@app.get("/api/v1/geo/pois")
def geo_pois(store: Store, bbox: str | None = None, zoom: Annotated[float | None, Query(ge=0, le=22)] = None,
             categories: Annotated[list[str] | None, Query()] = None,
             ward_codes: Annotated[list[str] | None, Query()] = None, include_duplicates: bool = False):
    cats = set(check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY"))
    idx = _filter_points(store.pois, parse_bbox(bbox), check_codes(ward_codes),
                         lambda p: (not cats or p["category"] in cats) and (include_duplicates or p["quality_status"] != "duplicate"))
    return geojson([_point_feature(store.pois, i, POI_KEYS) for i in idx], total=len(idx))


@app.get("/api/v1/geo/company-sites")
def geo_sites(store: Store, bbox: str | None = None, zoom: Annotated[float | None, Query(ge=0, le=22)] = None,
              sectors: Annotated[list[str] | None, Query()] = None,
              ward_codes: Annotated[list[str] | None, Query()] = None, include_area_precision: bool = False):
    secs = set(check_allow(sectors, SECTORS, "UNKNOWN_SECTOR"))
    idx = _filter_points(store.sites, parse_bbox(bbox), check_codes(ward_codes),
                         lambda p: (not secs or p["sector_code"] in secs)
                         and (include_area_precision or p["coord_precision"] not in ("area", "unknown")))
    return geojson([_point_feature(store.sites, i, SITE_KEYS) for i in idx], total=len(idx))


@app.get("/api/v1/geo/industrial-zones")
def geo_zones(store: Store):
    return geojson(store.zones)


@app.get("/api/v1/pois/{poi_id}")
def poi_detail(poi_id: str, store: Store):
    i = store.pois.index.get(poi_id)
    if i is None:
        raise ApiError(404, "NOT_FOUND", "Không tìm thấy POI")
    return _point_feature(store.pois, i)


@app.get("/api/v1/companies/sites/{site_id}")
def site_detail(site_id: str, store: Store):
    i = store.sites.index.get(site_id)
    if i is None:
        raise ApiError(404, "NOT_FOUND", "Không tìm thấy cơ sở")
    f = _point_feature(store.sites, i)
    f["properties"] = {**f["properties"], "company": store.companies.get(f["properties"]["company_id"])}
    return f


@app.get("/api/v1/roads/{road_id}")
def road_detail(road_id: str, store: Store):
    i = store.road_index.get(road_id)
    if i is None:
        raise ApiError(404, "NOT_FOUND", "Không tìm thấy đường")
    return {"type": "Feature", "id": road_id, "geometry": shapely.geometry.mapping(store.road_geoms[i]),
            "properties": {k: v[i] for k, v in store.road_cols.items()} | {"source_id": "SRC-OSM"}}


# ------------------------------------------------------------------------- records & search
def _cursor_slice(items: list, cursor: str | None, page_size: int):
    start = 0
    if cursor:
        if not re.fullmatch(r"\d{1,7}", cursor):
            raise ApiError(400, "INVALID_CURSOR", "Cursor không hợp lệ")
        start = int(cursor)
    page = items[start:start + page_size]
    nxt = str(start + page_size) if start + page_size < len(items) else None
    return page, nxt


@app.get("/api/v1/records/{rtype}")
def records(rtype: Literal["pois", "company-sites"], store: Store,
            ward_codes: Annotated[list[str] | None, Query()] = None,
            categories: Annotated[list[str] | None, Query()] = None,
            sectors: Annotated[list[str] | None, Query()] = None, q: str | None = None,
            cursor: str | None = None, page_size: Annotated[int, Query(ge=1, le=200)] = 50):
    codes = check_codes(ward_codes)
    fq = fold(q) if q else None
    if rtype == "pois":
        cats = set(check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY"))
        idx = _filter_points(store.pois, None, codes, lambda p: p["quality_status"] != "duplicate"
                             and (not cats or p["category"] in cats) and (not fq or fq in fold(p["name"] or "")))
        layer, keys = store.pois, POI_KEYS
    else:
        secs = set(check_allow(sectors, SECTORS, "UNKNOWN_SECTOR"))
        idx = _filter_points(store.sites, None, codes, lambda p: p["coord_precision"] not in ("area", "unknown")
                             and (not secs or p["sector_code"] in secs) and (not fq or fq in fold(p["site_name"] or "")))
        layer, keys = store.sites, SITE_KEYS
    idx.sort(key=lambda i: (fold(layer.props[i].get("name") or layer.props[i].get("site_name") or "~"), layer.ids[i]))
    page, nxt = _cursor_slice(idx, cursor, page_size)
    items = [{**{k: layer.props[i].get(k) for k in keys}, "lon": float(layer.lon[i]), "lat": float(layer.lat[i])} for i in page]
    return {"items": items, "next_cursor": nxt, "total": len(idx)}


@app.get("/api/v1/search")
def search(store: Store, q: Annotated[str, Query(min_length=2, max_length=80)],
           types: Annotated[list[Literal["ward", "poi", "site"]] | None, Query()] = None,
           page_size: Annotated[int, Query(ge=1, le=50)] = 20):
    fq = fold(q)
    types = types or ["ward", "poi", "site"]
    out = []
    if "ward" in types:
        for c in store.ward_codes:
            p = store.ward_props[c]
            alias_hit = next((a for a in store.aliases.get(c, []) if fq in fold(a)), None)
            if fq in fold(p["name"]) or fq == c or alias_hit:
                out.append({"id": c, "kind": "ward", "label": ("Phường " if p["ward_type"] == "ward" else "Xã ") + p["name"],
                            "subtitle": f"Mã {c}" + (f", gồm {alias_hit} (cũ)" if alias_hit and fq not in fold(p['name']) else ""),
                            "bbox": store.ward_bbox[c], "score": 0 if fold(p["name"]).startswith(fq) else 1})
    if "poi" in types:
        for i, p in enumerate(store.pois.props):
            if p["name"] and p["quality_status"] != "duplicate" and fq in fold(p["name"]):
                out.append({"id": store.pois.ids[i], "kind": "poi", "label": p["name"],
                            "subtitle": f'{p["category_label"]}, {store.ward_props[p["ward_code"]]["name"]}',
                            "point": [float(store.pois.lon[i]), float(store.pois.lat[i])], "score": 2})
    if "site" in types:
        for i, p in enumerate(store.sites.props):
            if fq in fold(p["site_name"]):
                out.append({"id": store.sites.ids[i], "kind": "site", "label": p["site_name"],
                            "subtitle": f'{p["sector_label"]}, {store.ward_props[p["ward_code"]]["name"]}'
                                        + (", chỉ biết tới khu vực" if p["coord_precision"] in ("area", "unknown") else ""),
                            "point": [float(store.sites.lon[i]), float(store.sites.lat[i])], "score": 2})
    out.sort(key=lambda x: (x["score"], x["kind"] != "ward", fold(x["label"])))
    return {"items": [{k: v for k, v in x.items() if k != "score"} for x in out[:page_size]], "total": len(out)}


# ------------------------------------------------------------------------- stats
@app.get("/api/v1/stats/overview")
def stats_overview(store: Store, ward_codes: Annotated[list[str] | None, Query()] = None,
                   categories: Annotated[list[str] | None, Query()] = None,
                   sectors: Annotated[list[str] | None, Query()] = None,
                   pop_date: str | None = None, pop_type: str | None = None,
                   target: Literal["retail", "convenience"] = "retail"):
    codes = check_codes(ward_codes)
    cats = check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY")
    secs = check_allow(sectors, SECTORS, "UNKNOWN_SECTOR")
    d, t = pop_period(pop_date, pop_type)
    res = A.overview(store, codes, cats, secs, d, t, target)
    return {**res, "filters": {"ward_codes": codes, "categories": cats, "sectors": secs, "pop_date": d, "pop_type": t},
            "release_id": store.release_id}


@app.get("/api/v1/stats/wards")
def stats_wards(store: Store, ward_codes: Annotated[list[str] | None, Query()] = None,
                categories: Annotated[list[str] | None, Query()] = None,
                sectors: Annotated[list[str] | None, Query()] = None,
                pop_date: str | None = None, pop_type: str | None = None,
                target: Literal["retail", "convenience"] = "retail",
                sort: Literal["ward_code", "population", "density", "poi_count", "site_count", "road_density", "target_per_10k"] = "ward_code",
                cursor: str | None = None, page_size: Annotated[int, Query(ge=1, le=200)] = 200):
    codes = check_codes(ward_codes) or store.ward_codes
    cats = check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY")
    secs = check_allow(sectors, SECTORS, "UNKNOWN_SECTOR")
    d, t = pop_period(pop_date, pop_type)
    recs = [A.ward_record(store, c, d, t, cats, secs, target) for c in codes]
    if sort != "ward_code":
        recs.sort(key=lambda x: (x[sort] is None, -(x[sort] or 0), x["ward_code"]))
    page, nxt = _cursor_slice(recs, cursor, page_size)
    return {"records": page, "next_cursor": nxt, "total": len(recs), "release_id": store.release_id,
            "filters": {"pop_date": d, "pop_type": t, "categories": cats, "sectors": secs, "target": target}}


# ------------------------------------------------------------------------- analysis
class RadiusIn(BaseModel):
    release_id: str
    center: tuple[float, float]
    radius_m: int = Field(ge=500, le=5000)
    categories: list[str] = []
    sectors: list[str] = []
    pop_date: str | None = None
    pop_type: str | None = None
    include_pop_estimate: bool = False

    @field_validator("center")
    @classmethod
    def lonlat(cls, v):
        lon, lat = v
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError("center phải là [lon, lat]")
        return v


@app.post("/api/v1/analysis/radius")
def analysis_radius(body: RadiusIn):
    store = require_release(body.release_id)
    lon, lat = body.center
    if not store.province.covers(shapely.Point(lon, lat)):
        raise ApiError(422, "CENTER_OUTSIDE_CITY", "Tâm khảo sát nằm ngoài địa bàn thành phố Bắc Ninh")
    cats = check_allow(body.categories, POI_CATS, "UNKNOWN_CATEGORY")
    secs = check_allow(body.sectors, SECTORS, "UNKNOWN_SECTOR")
    d, t = pop_period(body.pop_date, body.pop_type)
    return {**A.radius(store, lon, lat, body.radius_m, cats, secs, d, t, body.include_pop_estimate),
            "release_id": store.release_id}


class ScoreIn(BaseModel):
    release_id: str
    target_category: Literal["retail", "convenience"] = "retail"
    weights: dict[str, float] = Field(default_factory=lambda: dict(A.DEFAULT_WEIGHTS))
    ward_codes: list[str] = []
    pop_date: str | None = None
    pop_type: str | None = None

    @field_validator("weights")
    @classmethod
    def valid_weights(cls, w):
        if set(w) != set(A.COMPONENTS):
            raise ValueError(f"weights phải có đủ khóa {A.COMPONENTS}")
        if any(v < 0 for v in w.values()):
            raise ValueError("trọng số không âm")
        if abs(sum(w.values()) - 1) > 1e-6:
            raise ValueError("tổng trọng số phải bằng 1")
        return w


@app.post("/api/v1/analysis/score")
def analysis_score(body: ScoreIn):
    store = require_release(body.release_id)
    codes = check_codes(body.ward_codes)
    d, t = pop_period(body.pop_date, body.pop_type)
    return {**A.score(store, d, t, body.target_category, body.weights, codes), "release_id": store.release_id}


@app.get("/api/v1/analysis/quadrant")
def analysis_quadrant(store: Store, target: Literal["retail", "convenience"] = "retail",
                      pop_date: str | None = None, pop_type: str | None = None):
    """Demand (density) × competition (target/10k) for the cohort – data for the 4-quadrant chart."""
    d, t = pop_period(pop_date, pop_type)
    pts = []
    for c in store.cohort:
        x = A.ward_record(store, c, d, t, target=target)
        if x["density"] is None or x["target_per_10k"] is None:
            continue
        pts.append({"ward_code": c, "name": x["name"], "ward_type": x["ward_type"], "density": x["density"],
                    "competition": x["target_per_10k"], "population": x["population"], "target_count": x["target_count"]})
    from statistics import median
    return {"points": pts, "median_density": median([p["density"] for p in pts]) if pts else None,
            "median_competition": median([p["competition"] for p in pts]) if pts else None,
            "target": target, "release_id": store.release_id}


# ------------------------------------------------------------------------- export
def _safe(v):
    s = "" if v is None else str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s


@app.get("/api/v1/export/records")
def export_records(store: Store, type: Literal["pois", "company_sites", "wards"],
                   ward_codes: Annotated[list[str] | None, Query()] = None,
                   categories: Annotated[list[str] | None, Query()] = None,
                   sectors: Annotated[list[str] | None, Query()] = None,
                   pop_date: str | None = None, pop_type: str | None = None,
                   target: Literal["retail", "convenience"] = "retail"):
    codes = check_codes(ward_codes)
    cats = check_allow(categories, POI_CATS, "UNKNOWN_CATEGORY")
    secs = check_allow(sectors, SECTORS, "UNKNOWN_SECTOR")
    d, t = pop_period(pop_date, pop_type)
    meta = {"release_id": store.release_id, "admin_version": store.admin_version, "pop_period": f"{d}/{t}",
            "filters": f"wards={'|'.join(codes) or 'all'};categories={'|'.join(cats) or 'all'};sectors={'|'.join(secs) or 'all'}"}
    if type == "wards":
        rows = [A.ward_record(store, c, d, t, cats, secs, target) for c in (codes or store.ward_codes)]
        for x in rows:
            x.pop("poi_by_category")
        cols = list(rows[0].keys()) if rows else []
    elif type == "pois":
        idx = _filter_points(store.pois, None, codes, lambda p: p["quality_status"] != "duplicate" and (not cats or p["category"] in cats))
        rows = [{**{k: store.pois.props[i].get(k) for k in POI_KEYS}, "lon": store.pois.lon[i], "lat": store.pois.lat[i]} for i in idx]
        cols = POI_KEYS + ["lon", "lat"]
    else:
        idx = _filter_points(store.sites, None, codes, lambda p: p["coord_precision"] not in ("area", "unknown")
                             and (not secs or p["sector_code"] in secs))
        rows = [{**{k: store.sites.props[i].get(k) for k in SITE_KEYS}, "lon": store.sites.lon[i], "lat": store.sites.lat[i]} for i in idx]
        cols = SITE_KEYS + ["lon", "lat"]
    buf = io.StringIO()
    buf.write("\ufeff")
    w = csv.writer(buf)
    w.writerow(cols + list(meta.keys()))
    for x in rows:
        w.writerow([_safe(x.get(c)) for c in cols] + list(meta.values()))
    fname = f"bacninh_{type}_{store.release_id}_admin{store.admin_version}.csv"
    return Response(buf.getvalue(), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{fname}"'})


# ------------------------------------------------------------------------- frontend (demo bundle)
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith("api/"):
            raise ApiError(404, "NOT_FOUND", "Endpoint không tồn tại")
        f = FRONTEND_DIST / path
        if path and f.is_file() and FRONTEND_DIST in f.resolve().parents:
            return FileResponse(f)
        return FileResponse(FRONTEND_DIST / "index.html")
