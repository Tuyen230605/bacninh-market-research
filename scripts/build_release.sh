#!/usr/bin/env bash
# Rebuild the whole release from data/raw (idempotent). Usage: scripts/build_release.sh [release_id]
set -euo pipefail
cd "$(dirname "$0")/.."
REL="${1:-bn-2026-12-18}"
PY="backend/.venv/bin/python"
[ -x "$PY" ] || (cd backend && uv sync)
test -f data/raw/osm/vietnam-2026-12-16.osm.pbf || { echo "Thiếu data/raw/osm/vietnam-2026-12-16.osm.pbf – xem README › Dữ liệu"; exit 1; }
$PY etl/build_admin_catalog.py
$PY etl/extract_osm.py
$PY etl/transform_osm.py --release "$REL"
$PY etl/publish_release.py --release "$REL"
$PY etl/qa_report.py "$REL"
# roads.geojson > 100 MB (GitHub limit): keep a deterministic gzip copy for the repo; the API uses api_roads.pkl
gzip -n -9 -c "data/processed/$REL/roads.geojson" > "data/processed/$REL/roads.geojson.gz"
echo "Release $REL OK → data/processed/$REL"
