"""Release-scoped, immutable in-memory spatial store.

Loads one published release (data/processed/<release_id>) and pre-aggregates per-ward baselines
(TECH §9: aggregate each layer per ward_code first, then join — never a cross join).
Spatial predicates use shapely 2 (GEOS, same engine as PostGIS) and geodesic distances (pyproj WGS84).
"""
from __future__ import annotations

import csv
import pickle
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import orjson
import shapely
from pyproj import Geod
from shapely import STRtree

GEOD = Geod(ellps="WGS84")


def _fc(path: Path) -> list[dict]:
    return orjson.loads(path.read_bytes())["features"]


def _csv(path: Path) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


@dataclass
class PointLayer:
    ids: list[str]
    props: list[dict]
    geoms: np.ndarray
    lon: np.ndarray
    lat: np.ndarray
    tree: STRtree
    index: dict[str, int] = field(default_factory=dict)

    @classmethod
    def build(cls, feats: list[dict]) -> "PointLayer":
        ids = [f["id"] for f in feats]
        props = [f["properties"] for f in feats]
        geoms = np.array([shapely.Point(f["geometry"]["coordinates"]) for f in feats], dtype=object)
        lon = np.array([g.x for g in geoms]) if len(geoms) else np.zeros(0)
        lat = np.array([g.y for g in geoms]) if len(geoms) else np.zeros(0)
        return cls(ids, props, geoms, lon, lat, STRtree(geoms), {i: k for k, i in enumerate(ids)})


class ReleaseStore:
    def __init__(self, root: Path, release_id: str):
        self.dir = root / release_id
        if not (self.dir / "manifest.json").exists():
            raise FileNotFoundError(f"Release {release_id} not published at {self.dir}")
        self.manifest = orjson.loads((self.dir / "manifest.json").read_bytes())
        self.release_id = release_id
        self.admin_version = self.manifest["admin_version"]
        self.sources = _csv(self.dir / "sources.csv")

        prov = _fc(self.dir / "province.geojson")[0]
        self.province_feature = prov
        self.province = shapely.from_geojson(orjson.dumps(prov["geometry"]))
        shapely.prepare(self.province)

        wf = _fc(self.dir / "wards.geojson")
        wf.sort(key=lambda f: f["id"])
        self.ward_codes = [f["id"] for f in wf]
        self.ward_props = {f["id"]: f["properties"] for f in wf}
        self.ward_geom = {f["id"]: shapely.from_geojson(orjson.dumps(f["geometry"])) for f in wf}
        self.ward_geojson = {f["id"]: f["geometry"] for f in wf}
        self.ward_tree = STRtree([self.ward_geom[c] for c in self.ward_codes])
        for g in self.ward_geom.values():
            shapely.prepare(g)
        # Display geometry: simplified ~20 m, never used for computation (TECH §5).
        self.ward_geojson_simpl = {
            c: shapely.geometry.mapping(shapely.simplify(self.ward_geom[c], 0.0002, preserve_topology=True))
            for c in self.ward_codes}
        self.ward_bbox = {c: list(shapely.bounds(self.ward_geom[c])) for c in self.ward_codes}

        self.population = {}
        for p in _csv(self.dir / "population.csv"):
            self.population[(p["ward_code"], p["reference_date"], p["population_type"])] = p
        self.pop_periods = sorted({(k[1], k[2]) for k in self.population})

        self.pois = PointLayer.build(_fc(self.dir / "pois.geojson"))
        self.sites = PointLayer.build(_fc(self.dir / "company_sites.geojson"))
        self.companies = {c["company_id"]: c for c in _csv(self.dir / "companies.csv")}
        self.zones = _fc(self.dir / "industrial_zones.geojson")

        rc = pickle.loads((self.dir / "api_roads.pkl").read_bytes())
        self.road_geoms = shapely.from_wkb(rc["wkb"])
        self.road_cols = rc["cols"]
        self.road_index = {rid: i for i, rid in enumerate(self.road_cols["road_id"])}
        self.road_tree = STRtree(self.road_geoms)
        self.road_group = np.array(self.road_cols["road_group"])
        main_mask = np.array(self.road_cols["is_main"], dtype=bool)
        self.main_road_idx = np.nonzero(main_mask)[0]
        self.main_road_tree = STRtree(self.road_geoms[self.main_road_idx])

        self.road_km = defaultdict(float)
        for r in _csv(self.dir / "road_ward_lengths.csv"):
            self.road_km[r["ward_code"]] += float(r["length_m"]) / 1000.0

        # per-ward counts (exclude duplicate-flagged POIs from counts; they remain visible on request)
        self.poi_counts = defaultdict(Counter)          # ward -> category -> n
        self.conv_counts = Counter()                    # ward -> convenience-type n
        for p in self.pois.props:
            if p["quality_status"] == "duplicate":
                continue
            self.poi_counts[p["ward_code"]][p["category"]] += 1
            if p.get("is_convenience"):
                self.conv_counts[p["ward_code"]] += 1
        self.site_counts = defaultdict(Counter)         # ward -> sector -> n (eligible precision only)
        self.site_area_counts = Counter()
        self.company_by_ward_sector = defaultdict(lambda: defaultdict(set))
        for p in self.sites.props:
            if p["coord_precision"] in ("area", "unknown"):
                self.site_area_counts[p["ward_code"]] += 1
                continue
            self.site_counts[p["ward_code"]][p["sector_code"]] += 1
            self.company_by_ward_sector[p["ward_code"]][p["sector_code"]].add(p["company_id"])

        self.cohort = list(self.manifest["cohort"]["ward_codes"])
        self.cohort_excluded = self.manifest["cohort"]["excluded"]
        self.cohort_confidence = self.manifest["cohort"].get("confidence", {})
        self.poi_categories = sorted({p["category"] for p in self.pois.props})
        self.sectors = sorted({(p["sector_code"], p["sector_label"]) for p in self.sites.props})
        self.bbox = self.manifest["bounds"]
        # old (pre-2025) unit names -> current code, used only for search (never replaces codes)
        self.aliases = defaultdict(list)
        mp = self.dir / "mapping_wards.csv"
        if mp.exists():
            for m in _csv(mp):
                self.aliases[m["ward_code"]].append(m["old_unit"])

    # ------------------------------------------------------------------ helpers
    def area_km2(self, code: str) -> tuple[float | None, str]:
        a = self.ward_props[code].get("area_km2_official")
        if a:
            return float(a), "official"
        return None, "official"

    def people(self, code: str, pop_date: str, pop_type: str) -> tuple[int | None, dict | None]:
        rec = self.population.get((code, pop_date, pop_type))
        if not rec or not rec.get("population"):
            return None, rec
        return int(rec["population"]), rec

    def wards_covering(self, lon: float, lat: float) -> list[str]:
        pt = shapely.Point(lon, lat)
        idx = self.ward_tree.query(pt, predicate="covered_by")
        return sorted(self.ward_codes[i] for i in idx)
