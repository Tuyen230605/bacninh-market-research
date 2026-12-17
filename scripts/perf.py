"""NFR-02 load test: 100 requests per case, 5 concurrent clients, p50/p95/max + error rate.

Usage (API running):  backend/.venv/bin/python scripts/perf.py [--base http://127.0.0.1:8000]
Writes docs/testing/performance.json (raw numbers) – do not hand-edit.
"""
from __future__ import annotations

import argparse
import json
import platform
import statistics
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]


def pct(v, p):
    v = sorted(v)
    return v[min(len(v) - 1, int(round(p / 100 * (len(v) - 1))))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8000")
    ap.add_argument("-n", type=int, default=100)
    ap.add_argument("-c", type=int, default=5)
    a = ap.parse_args()
    meta = httpx.get(f"{a.base}/api/v1/meta").json()
    R = meta["release_id"]
    cases = {
        "overview": ("GET", "/api/v1/stats/overview", {"release_id": R}, None, 500),
        "overview_filtered": ("GET", "/api/v1/stats/overview", {"release_id": R, "categories": "retail", "ward_codes": meta["cohort"]["ward_codes"][:3]}, None, 500),
        "stats_wards": ("GET", "/api/v1/stats/wards", {"release_id": R}, None, 500),
        "layer_wards": ("GET", "/api/v1/geo/wards", {"release_id": R}, None, 1500),
        "layer_pois": ("GET", "/api/v1/geo/pois", {"release_id": R}, None, 1500),
        "layer_roads_z13": ("GET", "/api/v1/geo/roads", {"release_id": R, "bbox": "106.03,21.15,106.11,21.21", "zoom": 13}, None, 1500),
        "radius_1km": ("POST", "/api/v1/analysis/radius", None, {"release_id": R, "center": [106.0763, 21.1861], "radius_m": 1000}, 1500),
        "radius_5km_pop": ("POST", "/api/v1/analysis/radius", None, {"release_id": R, "center": [106.0763, 21.1861], "radius_m": 5000, "include_pop_estimate": True}, 1500),
        "score": ("POST", "/api/v1/analysis/score", None, {"release_id": R}, 1500),
        "search": ("GET", "/api/v1/search", {"release_id": R, "q": "kinh bac"}, None, 500),
    }
    results = {}
    with httpx.Client(base_url=a.base, timeout=30, headers={"accept-encoding": "gzip"}) as cl:
        for name, (m, path, params, body, target) in cases.items():
            def one(_):
                t = time.perf_counter()
                r = cl.request(m, path, params=params, json=body)
                return (time.perf_counter() - t) * 1000, r.status_code, len(r.content), r.headers.get("content-length")
            cold = one(0)
            with ThreadPoolExecutor(a.c) as ex:
                rows = list(ex.map(one, range(a.n)))
            lat = [x[0] for x in rows]
            errs = sum(1 for x in rows if x[1] >= 400)
            results[name] = {"method": m, "path": path, "n": a.n, "concurrency": a.c, "cold_ms": round(cold[0], 1),
                             "p50_ms": round(pct(lat, 50), 1), "p95_ms": round(pct(lat, 95), 1), "max_ms": round(max(lat), 1),
                             "mean_ms": round(statistics.mean(lat), 1), "error_rate": errs / a.n,
                             "payload_bytes_wire": int(rows[0][3]) if rows[0][3] else rows[0][2], "target_p95_ms": target,
                             "pass": pct(lat, 95) <= target and errs == 0}
            print(f"{name:20s} p50={results[name]['p50_ms']:7.1f} p95={results[name]['p95_ms']:7.1f} max={results[name]['max_ms']:7.1f} "
                  f"cold={results[name]['cold_ms']:7.1f} bytes={results[name]['payload_bytes_wire']:>9} {'PASS' if results[name]['pass'] else 'FAIL'}")
    out = {"measured_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "release_id": R, "base": a.base,
           "machine": {"platform": platform.platform(), "python": platform.python_version(), "cpu_count": __import__("os").cpu_count()},
           "note": "API và client chạy cùng máy (localhost); số đo phía client, gồm tuần tự hóa JSON + gzip.", "cases": results}
    p = ROOT / "docs" / "testing" / "performance.json"
    p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print("saved", p)


if __name__ == "__main__":
    main()
