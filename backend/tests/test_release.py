"""Read-only audit of the shipped Bắc Ninh snapshot, including the compressed road layer."""
import csv
import gzip
import hashlib
import re
from collections import Counter
from pathlib import Path

import numpy as np
import orjson
import shapely

from app.main import STORE as store

DATA = Path(__file__).resolve().parents[2] / "data"


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def test_manifest_and_source_files():
    assert len(store.manifest["files"]) == 12
    for name, info in store.manifest["files"].items():
        path = store.dir / name
        stream = gzip.open(str(path) + ".gz") if name == "roads.geojson" else path.open("rb")
        with stream:
            assert hashlib.file_digest(stream, "sha256").hexdigest() == info["sha256"], name
    for name in ("manifest.json", "sources.csv", "mapping_wards.csv"):
        assert (DATA / "metadata" / name).read_bytes() == (store.dir / name).read_bytes()
    hashes = {x["file_hash"] for x in store.sources}
    for path in (DATA / "raw/legal").iterdir():
        if path.is_file() and path.suffix in (".json", ".psv"):
            assert "sha256:" + hashlib.sha256(path.read_bytes()).hexdigest() in hashes


def test_catalog_population_and_aliases():
    catalog = rows(DATA / "metadata/wards_catalog.csv")
    population = rows(store.dir / "population.csv")
    mapping = rows(store.dir / "mapping_wards.csv")
    codes = set(store.ward_codes)
    assert len(codes) == len(catalog) == len(population) == 99
    assert codes == {r["ward_code"] for r in population} == {r["ward_code"] for r in catalog}
    assert sum(int(r["population"]) for r in population) == 3_941_342
    assert all((r["reference_date"], r["population_type"]) == ("2025-05-27", "admin_scale") for r in population)
    assert {r["name"] for r in catalog if r["converted_by_nq388"] == "True"} == {
        "Yên Phong", "Tiên Du", "Chi Lăng", "Phù Lãng", "Lương Tài", "Gia Bình",
        "Nhân Thắng", "Hiệp Hòa", "Bố Hạ", "Lạng Giang", "Kép", "Lục Nam",
    }
    for r in catalog:
        assert r["province_code"] == "24" and re.fullmatch(r"\d{5}", r["ward_code"])
        assert all(store.ward_props[r["ward_code"]][k] == r[k] for k in ("name", "ward_type", "admin_version"))
    assert len(mapping) == 314 and {r["ward_code"] for r in mapping} == codes
    assert all(store.ward_props[r["ward_code"]]["name"] == r["new_name"] for r in mapping)


def test_polygons_and_outliers_to_review():
    polygons = list(store.ward_geom.values())
    assert store.province.is_valid and shapely.is_valid(polygons).all()
    union = shapely.union_all(polygons)
    assert union.symmetric_difference(store.province).area < 1e-6 * union.area
    assert sum(p.area for p in polygons) - union.area < 1e-5 * union.area
    assert all(shapely.from_geojson(orjson.dumps(z["geometry"])).is_valid for z in store.zones)
    # Flagged, not corrected. The denominator is the measured OSM area.
    assert {w["name"] for w in store.ward_props.values()
            if abs(w["area_km2_official"] / w["area_km2_geom"] - 1) > .1} == {
                "Vân Sơn", "Nam Dương", "Kiên Lao", "Chũ"}


def test_point_coverage_and_company_join():
    for layer in (store.pois, store.sites):
        assert len(layer.ids) == len(set(layer.ids))
        assert np.isfinite(shapely.get_coordinates(layer.geoms)).all()
        assert shapely.covers(store.province, layer.geoms).all()
        for p, point in zip(layer.props, layer.geoms):
            assert store.ward_geom[p["ward_code"]].covers(point)
            assert p["source_id"] == "SRC-OSM"
    sites = [s for s in store.sites.props if s["coord_precision"] in {"parcel", "street"}]
    pois = [p for p in store.pois.props if p["quality_status"] != "duplicate"]
    assert {s["company_id"] for s in store.sites.props} == set(store.companies)
    assert (len(sites), len({s["company_id"] for s in sites}), len({s["ward_code"] for s in sites})) == (246, 239, 33)
    assert (len(pois), len({p["ward_code"] for p in pois})) == (3976, 80)


def test_road_cache_matches_published_counts_and_lengths():
    data = orjson.loads((store.dir / "roads_manifest.json").read_bytes())
    assert len(store.road_index) == len(store.road_geoms) == data["feature_count"]
    assert shapely.is_valid(store.road_geoms).all() and not shapely.is_empty(store.road_geoms).any()
    assert Counter(store.road_group) == {g: v["features"] for g, v in data["by_group"].items()}
    assert set(store.road_km) == set(store.ward_codes)
    assert round(sum(store.road_km.values()), 1) == data["total_km"]
    assert round(sum(store.road_cols["length_m"]) / 1000, 1) == data["total_km"]
