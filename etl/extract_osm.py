"""Extract raw OSM features for Bắc Ninh from the Geofabrik Vietnam snapshot (one pass).

Writes newline-delimited GeoJSON to data/staging/osm_*.ndjson. Nothing is clipped or
classified definitively here: transform_osm.py does clipping, ward assignment, dedup, QA.
"""
from __future__ import annotations

import json
import sys

import osmium
import shapely
from shapely import wkb

from common import RAW, STAGING, StepLog

PBF = RAW / "osm" / "vietnam-2026-12-16.osm.pbf"
PROVINCE_REL = 1902690  # "Thành phố Bắc Ninh", admin_level 4
BBOX = (105.80, 20.90, 107.10, 21.75)  # loose prefilter; real clip uses the province polygon

ROAD_KEEP = {
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "residential",
    "unclassified", "living_street", "service", "track", "path", "footway", "pedestrian",
    "cycleway", "steps", "road",
}
POI_KEYS = ("amenity", "shop", "tourism", "healthcare", "public_transport", "railway", "leisure",
            "office", "craft", "industrial", "man_made", "building", "company", "landuse", "historic")


def in_bbox(lon: float, lat: float) -> bool:
    return BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]


def interesting(tags) -> bool:
    if "amenity" in tags or "shop" in tags or "tourism" in tags or "healthcare" in tags:
        return True
    if tags.get("public_transport") == "station" or tags.get("railway") == "station":
        return True
    if tags.get("leisure") in ("park",):
        return True
    if "office" in tags or "craft" in tags or "industrial" in tags or "company" in tags:
        return True
    if tags.get("man_made") == "works":
        return True
    if tags.get("historic") in ("monument", "memorial", "temple", "archaeological_site") and "name" in tags:
        return True
    if tags.get("building") in ("industrial", "warehouse", "factory", "office", "commercial") and "name" in tags:
        return True
    return False


def keep_tags(tags) -> dict:
    return {t.k: t.v for t in tags}


def main() -> int:
    log = StepLog("extract_osm")
    wkbf = osmium.geom.WKBFactory()
    out = {k: open(STAGING / f"osm_{k}.ndjson", "w", encoding="utf-8")
           for k in ("admin", "roads", "points", "areas")}
    counts = {k: 0 for k in out}

    area_filter = osmium.filter.KeyFilter("boundary", "landuse", "amenity", "shop", "office", "tourism")
    fp = (osmium.FileProcessor(str(PBF))
          .with_locations()
          .with_areas(area_filter)
          .with_filter(osmium.filter.EmptyTagFilter()))

    for obj in fp:
        tags = obj.tags
        if obj.is_area():
            # Areas: admin boundaries (level 4/6), industrial landuse, and POI polygons from relations.
            is_admin = tags.get("boundary") == "administrative" and tags.get("admin_level") in ("4", "6")
            is_ind = tags.get("landuse") == "industrial"
            is_poi_rel = (not obj.from_way()) and interesting(tags)
            if not (is_admin or is_ind or is_poi_rel):
                continue
            try:
                geom = wkb.loads(wkbf.create_multipolygon(obj), hex=True)
            except Exception:  # broken multipolygon -> skip, counted
                counts.setdefault("broken_areas", 0)
                counts["broken_areas"] += 1
                continue
            c = geom.representative_point()
            if not in_bbox(c.x, c.y):
                continue
            rec = {"osm_type": "way" if obj.from_way() else "relation", "osm_id": obj.orig_id(),
                   "tags": keep_tags(tags), "wkt": shapely.to_wkt(geom, rounding_precision=7)}
            key = "admin" if is_admin else "areas"
            out[key].write(json.dumps(rec, ensure_ascii=False) + "\n")
            counts[key] += 1
            continue

        if isinstance(obj, osmium.osm.Node):
            if not interesting(tags):
                continue
            lon, lat = obj.location.lon, obj.location.lat
            if not in_bbox(lon, lat):
                continue
            out["points"].write(json.dumps({"osm_type": "node", "osm_id": obj.id, "tags": keep_tags(tags),
                                            "lon": round(lon, 7), "lat": round(lat, 7)}, ensure_ascii=False) + "\n")
            counts["points"] += 1
        elif isinstance(obj, osmium.osm.Way):
            hw = tags.get("highway")
            try:
                coords = [(n.lon, n.lat) for n in obj.nodes]
            except osmium.InvalidLocationError:
                continue
            if len(coords) < 2 or not any(in_bbox(x, y) for x, y in coords[:: max(1, len(coords) // 8)] + [coords[-1]]):
                continue
            if hw in ROAD_KEEP and tags.get("area") != "yes":
                out["roads"].write(json.dumps({"osm_id": obj.id, "tags": keep_tags(tags),
                                               "coords": [[round(x, 7), round(y, 7)] for x, y in coords]},
                                              ensure_ascii=False) + "\n")
                counts["roads"] += 1
            elif obj.is_closed() and len(coords) >= 4 and interesting(tags) and tags.get("landuse") != "industrial":
                # Closed-way POI/company polygons -> keep polygon, point-on-surface computed later.
                out["areas"].write(json.dumps({"osm_type": "way", "osm_id": obj.id, "tags": keep_tags(tags),
                                               "wkt": shapely.to_wkt(shapely.Polygon(coords), rounding_precision=7)},
                                              ensure_ascii=False) + "\n")
                counts["areas"] += 1

    for f in out.values():
        f.close()
    log.set(source=PBF.name, **counts)
    log.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
