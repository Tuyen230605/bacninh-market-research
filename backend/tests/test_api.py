"""Unit + integration tests (TECH §12). Run: cd backend && uv run pytest -q"""
from __future__ import annotations

import csv
import io
import math

import pytest
import shapely
from fastapi.testclient import TestClient

from app import analytics as A
from app.main import STORE, app

R = STORE.release_id
c = TestClient(app)


def get(path, **params):
    return c.get(path, params={"release_id": R, **params})


# ----------------------------------------------------------------------------- unit
def test_norm_equal_values_returns_half():
    n, lo, hi = A._norm({"a": 3.0, "b": 3.0})
    assert n == {"a": 0.5, "b": 0.5} and lo == hi == 3.0


def test_score_formula_matches_spec_example():
    # TECH §10 worked example: N1=0.8, N2=0.2, N3=0.6, N4=0.5 -> 73
    w = A.DEFAULT_WEIGHTS
    s = 100 * (w["density"] * 0.8 + w["competition"] * (1 - 0.2) + w["road"] * 0.6 + w["business"] * 0.5)
    assert round(s) == 73


def test_aggregate_density_is_ratio_of_sums_not_mean_of_ratios():
    recs = [
        {"population": 1000, "area_km2": 1.0, "target_count": 1, "poi_count": 1, "site_count": 0, "road_km": 1.0},
        {"population": 1000, "area_km2": 9.0, "target_count": 1, "poi_count": 1, "site_count": 0, "road_km": 1.0},
    ]
    agg = A.aggregate(recs)
    assert agg["density"] == 200.0  # 2000/10, not mean(1000, 111.1)


def test_aggregate_missing_population_is_none_not_zero():
    recs = [{"population": None, "area_km2": 5.0, "target_count": 0, "poi_count": 3, "site_count": 1, "road_km": 2.0}]
    agg = A.aggregate(recs)
    assert agg["sum_pop_known"] is None and agg["density"] is None and agg["population_covered_wards"] == 0


def test_geodesic_circle_radius():
    circ = A.geodesic_circle(106.07, 21.18, 1000)
    lon, lat = shapely.get_coordinates(circ)[0]
    _, _, d = A.GEOD.inv(106.07, 21.18, lon, lat)
    assert abs(d - 1000) < 0.5


# ----------------------------------------------------------------------------- data contract
def test_meta_99_units_and_admin_version():
    m = c.get("/api/v1/meta").json()
    assert m["admin_version"] == "2026-09-20"
    assert m["units"] == {"total": 99, "commune": 54, "ward": 45}
    assert all(m["gates"].values())


def test_wards_geojson_codes_unique_and_5_chars():
    fc = get("/api/v1/geo/wards").json()
    codes = [f["id"] for f in fc["features"]]
    assert len(codes) == 99 == len(set(codes)) and all(len(x) == 5 and x.isdigit() for x in codes)
    types = [f["properties"]["ward_type"] for f in fc["features"]]
    assert types.count("ward") == 45 and types.count("commune") == 54


def test_release_mismatch_returns_409():
    r = c.get("/api/v1/stats/overview", params={"release_id": "nope"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "RELEASE_NOT_AVAILABLE"


def test_bad_bbox_400_and_broad_roads_413():
    assert get("/api/v1/geo/roads", bbox="1,2,3", zoom=12).status_code == 400
    r = get("/api/v1/geo/roads", bbox="105.8,20.9,107.1,21.7", zoom=16)
    assert r.status_code == 413 and r.json()["error"]["code"] == "QUERY_TOO_BROAD"


def test_unknown_category_422():
    assert get("/api/v1/stats/overview", categories="nope").status_code == 422


# ----------------------------------------------------------------------------- consistency
def test_overview_equals_sum_of_ward_records():
    ov = get("/api/v1/stats/overview").json()["metrics"]
    wr = get("/api/v1/stats/wards").json()["records"]
    assert ov["poi_count"] == sum(x["poi_count"] for x in wr)
    assert ov["site_count"] == sum(x["site_count"] for x in wr)
    assert ov["sum_pop_known"] == sum(x["population"] for x in wr if x["population"])
    assert math.isclose(ov["road_km"], sum(x["road_km"] for x in wr), rel_tol=1e-3)


def test_map_layer_counts_match_stats():
    pois = get("/api/v1/geo/pois", categories="retail").json()
    ov = get("/api/v1/stats/overview", categories="retail").json()
    assert pois["total"] == ov["metrics"]["poi_count"]
    sites = get("/api/v1/geo/company-sites").json()
    assert sites["total"] == get("/api/v1/stats/overview").json()["metrics"]["site_count"]


def test_category_filter_does_not_change_population():
    a = get("/api/v1/stats/overview").json()["metrics"]
    b = get("/api/v1/stats/overview", categories="food", sectors="electronics").json()["metrics"]
    assert a["sum_pop_known"] == b["sum_pop_known"] and a["road_km"] == b["road_km"]


def test_road_ward_lengths_no_double_count():
    total = STORE.manifest["row_counts"]["road_km"]
    assert math.isclose(sum(STORE.road_km.values()), total, rel_tol=1e-4)


def test_ward_filter_narrows_everything():
    code = STORE.cohort[0]
    m = get("/api/v1/stats/overview", ward_codes=code).json()["metrics"]
    rec = get("/api/v1/stats/wards", ward_codes=code).json()["records"][0]
    assert m["poi_count"] == rec["poi_count"] and m["sum_pop_known"] == rec["population"]


# ----------------------------------------------------------------------------- radius
CENTER = [106.0763, 21.1861]  # central Kinh Bắc area


def test_radius_bounds_validated():
    for bad in (499, 5001):
        assert c.post("/api/v1/analysis/radius", json={"release_id": R, "center": CENTER, "radius_m": bad}).status_code == 422


def test_radius_center_outside_city_422():
    r = c.post("/api/v1/analysis/radius", json={"release_id": R, "center": [105.85, 21.03], "radius_m": 1000})
    assert r.status_code == 422 and r.json()["error"]["code"] == "CENTER_OUTSIDE_CITY"


def test_radius_monotonic_and_distances_within():
    a = c.post("/api/v1/analysis/radius", json={"release_id": R, "center": CENTER, "radius_m": 1000}).json()
    b = c.post("/api/v1/analysis/radius", json={"release_id": R, "center": CENTER, "radius_m": 2000}).json()
    assert b["totals"]["poi"] >= a["totals"]["poi"] and b["totals"]["site"] >= a["totals"]["site"]
    assert all(x["distance_m"] <= 1000 for x in a["items"])
    assert a["nearest_main_road"]["distance_m"] >= 0


def test_radius_matches_bruteforce_geodesic():
    res = c.post("/api/v1/analysis/radius", json={"release_id": R, "center": CENTER, "radius_m": 1500}).json()
    n = 0
    for i, p in enumerate(STORE.pois.props):
        if p["quality_status"] == "duplicate":
            continue
        _, _, d = A.GEOD.inv(CENTER[0], CENTER[1], STORE.pois.lon[i], STORE.pois.lat[i])
        n += d <= 1500
    assert res["totals"]["poi"] == n


def test_radius_near_boundary_flags_crossing():
    # a point just inside the western city boundary
    minx = STORE.province.bounds[0]
    pts = [(x, y) for x, y in shapely.get_coordinates(STORE.province.exterior if hasattr(STORE.province, "exterior")
                                                         else STORE.province.geoms[0].exterior) if x - minx < 0.02]
    x, y = pts[0]
    p = shapely.Point(x + 0.003, y)
    if not STORE.province.covers(p):
        pytest.skip("sampled point not inside")
    res = c.post("/api/v1/analysis/radius", json={"release_id": R, "center": [p.x, p.y], "radius_m": 2000}).json()
    assert res["crosses_boundary"] is True


# ----------------------------------------------------------------------------- score
def test_score_weights_validation():
    bad = {"density": 0.5, "competition": 0.5, "road": 0.5, "business": 0}
    assert c.post("/api/v1/analysis/score", json={"release_id": R, "weights": bad}).status_code == 422
    neg = {"density": 1.2, "competition": -0.2, "road": 0, "business": 0}
    assert c.post("/api/v1/analysis/score", json={"release_id": R, "weights": neg}).status_code == 422


def test_score_manual_recompute_and_order():
    res = c.post("/api/v1/analysis/score", json={"release_id": R}).json()
    w = res["weights"]
    for x in res["ranked"]:
        n = x["norm"]
        manual = 100 * (w["density"] * n["density"] + w["competition"] * (1 - n["competition"])
                        + w["road"] * n["road"] + w["business"] * n["business"])
        assert abs(manual - x["score"]) < 0.06
    scores = [x["score"] for x in res["ranked"]]
    assert scores == sorted(scores, reverse=True)
    assert set(x["ward_code"] for x in res["ranked"]) <= set(res["cohort_ward_codes"])


def test_score_filter_narrows_but_does_not_renormalise():
    full = c.post("/api/v1/analysis/score", json={"release_id": R}).json()
    pick = [x["ward_code"] for x in full["ranked"][5:8]]
    part = c.post("/api/v1/analysis/score", json={"release_id": R, "ward_codes": pick}).json()
    fmap = {x["ward_code"]: (x["score"], x["rank"]) for x in full["ranked"]}
    assert all(fmap[x["ward_code"]] == (x["score"], x["rank"]) for x in part["ranked"])


def test_score_excluded_wards_not_ranked():
    res = c.post("/api/v1/analysis/score", json={"release_id": R}).json()
    ex = {e["ward_code"] for e in res["excluded"]}
    assert not ex & {x["ward_code"] for x in res["ranked"]}
    assert len(ex) + res["scored_count"] == 99


# ----------------------------------------------------------------------------- search / export
def test_search_accent_insensitive_and_alias():
    r = get("/api/v1/search", q="bac giang").json()
    assert any(x["kind"] == "ward" and "Bắc Giang" in x["label"] for x in r["items"])
    r2 = get("/api/v1/search", q="thi tran lim", types="ward").json()  # old unit -> phường/xã Tiên Du
    assert any("Tiên Du" in x["label"] for x in r2["items"])


def test_records_paging_no_overlap():
    a = get("/api/v1/records/pois", page_size=50).json()
    b = get("/api/v1/records/pois", page_size=50, cursor=a["next_cursor"]).json()
    ids_a, ids_b = {x["poi_id"] for x in a["items"]}, {x["poi_id"] for x in b["items"]}
    assert not ids_a & ids_b and len(ids_a) == 50


def test_export_csv_bom_metadata_and_injection_safe():
    r = get("/api/v1/export/records", type="wards")
    assert r.status_code == 200 and r.text.startswith("\ufeff")
    rows = list(csv.DictReader(io.StringIO(r.text.lstrip("\ufeff"))))
    assert len(rows) == 99 and rows[0]["admin_version"] == "2026-09-20" and rows[0]["release_id"] == R
    from app.main import _safe
    assert _safe("=HYPERLINK(1)").startswith("'")


def test_score_quadrant_strategy_consistent_with_medians():
    res = c.post("/api/v1/analysis/score", json={"release_id": R, "target_category": "convenience"}).json()
    st = res["normalization"]["stats"]
    for x in res["ranked"]:
        hi = x["raw"]["density"] >= st["density"]["median"]
        lo = x["raw"]["competition"] <= st["competition"]["median"]
        assert x["quadrant"] == {(True, True): "demand_high_comp_low", (True, False): "demand_high_comp_high",
                                 (False, True): "demand_low_comp_low", (False, False): "demand_low_comp_high"}[(hi, lo)]
        assert all(s["position"] >= 0.5 for s in x["strengths"]) and all(w["position"] < 0.5 for w in x["weaknesses"])
        assert x["data_confidence"]["level"] in ("high", "medium")


def test_meta_road_stats_add_up_to_the_release():
    meta = c.get("/api/v1/meta").json()
    stats = meta["road_stats"]
    assert set(stats["segments"]) == set(meta["road_groups"])
    assert sum(stats["segments"].values()) == meta["row_counts"]["roads"]
    assert 0 < stats["named"] < meta["row_counts"]["roads"]
    # The published report rounds this share to 3.2%.
    assert round(stats["named"] / meta["row_counts"]["roads"] * 100, 1) == 3.2


def test_meta_coverage_describes_filtered_points_not_source_size():
    coverage = c.get("/api/v1/meta").json()["coverage"]
    assert coverage["company_sites"] == 250
    assert coverage["company_sites_used"] == 246
    assert coverage["company_wards"] == 33 and coverage["poi_wards"] == 80
    assert coverage["population_sum"] == 3941342


def test_aggregate_missing_area_omits_that_wards_population_from_density_only():
    base = dict(target_count=0, poi_count=0, site_count=0, road_km=1)
    agg = A.aggregate([dict(base, population=1000, area_km2=None), dict(base, population=300, area_km2=3)])
    assert agg["density"] == 100 and agg["sum_pop_known"] == 1300


def test_reading_site_details_does_not_mutate_store():
    site = STORE.sites.ids[0]
    before = dict(STORE.sites.props[0])
    data = get("/api/v1/companies/sites/" + site).json()
    assert data["properties"]["company"]["company_id"] == before["company_id"]
    assert STORE.sites.props[0] == before
