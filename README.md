# Bắc Ninh Market Research – WebGIS hỗ trợ quyết định khảo sát mặt bằng bán lẻ

Hệ thống Market Research cho **Thành phố Bắc Ninh** (trực thuộc Trung ương, mốc ĐVHC **20/09/2026**: 99 đơn vị = 45 phường + 54 xã).
Sáu lớp dữ liệu (địa giới, xã/phường, đường/ngõ/ngách, POI, dân số, doanh nghiệp) + khu/cụm công nghiệp, dashboard kinh tế và ba bài toán phân tích: **so sánh vùng**, **khảo sát bán kính**, **xếp hạng cơ hội mở cửa hàng tiện lợi**.

Thực hiện theo `BN-MR-SRS-01 v1.2` (đặc tả yêu cầu & dữ liệu) và `BN-MR-TECH-02 v1.2` (đặc tả kỹ thuật).

---

## 1. Chạy demo (1 lệnh)

Yêu cầu: Python ≥ 3.11 + [uv](https://docs.astral.sh/uv/), Node ≥ 20. Release dữ liệu đã có sẵn trong `data/processed/bn-2026-12-18/`.

```bash
scripts/run_demo.sh            # cài deps, build frontend nếu chưa có, chạy API + UI
# mở http://127.0.0.1:8000      (API docs: http://127.0.0.1:8000/api/docs)
```

Chế độ phát triển (hot reload):

```bash
cd backend && uv sync && uv run uvicorn app.main:app --reload --port 8000
cd frontend && npm ci && npm run dev          # http://localhost:5173 (proxy /api → :8000)
```

Docker (tùy chọn, xem `compose.yaml`): `docker compose up --build` → http://localhost:8000.

### Bản đồ nền WeMap

Bản đồ dùng **WeMap GL JS** (gói npm `wemap-gl-js` của FIMO – ĐH Công nghệ, ĐHQGHN), cần access token:

```bash
cd frontend && cp .env.example .env      # điền VITE_WEMAP_ACCESS_TOKEN=<token giảng viên/FIMO cấp>
npm run build && cd .. && scripts/run_demo.sh
```

Nhãn trên bản đồ cho biết engine đang chạy: **“Bản đồ: WeMap GL JS”**; hoặc **“Nền dự phòng (chưa có token WeMap)”** / **“(WeMap lỗi token/mạng)”** – khi đó app tự chuyển sang MapLibre + CARTO, 6 lớp dữ liệu vẫn đầy đủ. Xin token: giảng viên hoặc contact@fimo.vn. Chi tiết: [`docs/sdk/sdk-spike.md`](docs/sdk/sdk-spike.md).

### Kịch bản demo 5–6 phút

Bấm **▶ Kịch bản demo** trên header: 7 bước tự đặt trạng thái (lớp, tab, vùng so sánh, điểm A/B, trọng số) theo `frontend/public/demo-presets.json` – preset chỉ chứa tham số, mọi con số lấy live từ API. Lời thoại + câu hỏi phản biện: [`docs/demo/kich_ban_demo.md`](docs/demo/kich_ban_demo.md). Phím ← → chuyển bước.

---

## 2. Kiến trúc

```
data/raw (OSM PBF, văn bản pháp lý, danh mục mã, bảng dân số)  ── không chỉnh sửa, có checksum
   │  etl/build_admin_catalog.py   99 mã, loại 20/09/2026, ánh xạ NQ 1658, dân số
   │  etl/extract_osm.py           1 lượt đọc PBF (pyosmium): ranh, đường, POI, DN, KCN
   │  etl/transform_osm.py         clip, gán xã (covers), độ dài đường theo xã, phân loại, dedup
   │  etl/publish_release.py       gate G2, cohort chấm điểm, sources.csv, manifest + checksum
   │  etl/qa_report.py             QA_REPORT.md, mẫu spot-check
   ▼
data/processed/<release_id>  (GeoJSON RFC 7946 · CSV · manifest)  ── bất biến sau publish
   ▼
backend/app  FastAPI /api/v1 – ReleaseStore (shapely/GEOS + STRtree, geodesic WGS84)
   ▼
frontend  React + TypeScript + Vite · MapAdapter (WeMap/GL) · ECharts · Zustand
```

- **Một release bất biến**, API chỉ phục vụ release đã publish; sai `release_id` → 409.
- **Tính toán ở server** (không đếm marker trên client); KPI, bản đồ, biểu đồ, danh sách dùng chung một bộ lọc.
- **Missing ≠ 0**: thiếu số liệu trả `null`, UI hiện `N/A` / màu xám “Chưa có dữ liệu”.
- Quyết định dùng engine không gian trong bộ nhớ thay cho PostGIS ở bản demo: [`docs/architecture/ADR-001-compute-engine.md`](docs/architecture/ADR-001-compute-engine.md); DDL PostGIS theo TECH §4: [`db/schema.sql`](db/schema.sql).

## 3. Dữ liệu (release `bn-2026-12-18`)

| Lớp | Nguồn | Kết quả |
|---|---|---|
| Địa giới TP + 99 xã/phường | OSM relation 1902690 + admin_level 6; mã 5 ký tự (danh mục 24); loại theo NQ 388 | 99/99 khớp, gap 0%, overlap 0,0001% |
| Đường/ngõ/ngách | Geofabrik Vietnam 16/12/2026 | 195.283 đoạn · 29.554 km · 7 nhóm |
| POI | OSM, 7 nhóm theo SRS §6 | 4.069 (93 gắn cờ trùng) |
| Dân số | CV 2896/BNV-CQĐP (quy mô 2025) | 99/99 đơn vị · 3.941.342 người |
| Doanh nghiệp | OSM (works/office/industrial/craft có tên) | 250 site · 242 pháp nhân · 12 ngành |
| KCN/CCN | OSM landuse=industrial có tên | 38 |

Lớp đường trong repo là `roads.geojson.gz` (file gốc 111 MB vượt giới hạn GitHub; giải nén: `gunzip -k data/processed/bn-2026-12-18/roads.geojson.gz`). API không cần file này – dùng `api_roads.pkl`. File OSM gốc (321 MB) không đưa lên repo: tải lại từ Geofabrik.

Nguồn đầy đủ: `data/metadata/sources.csv` · QA: [`data/qa/QA_REPORT.md`](data/qa/QA_REPORT.md) · Từ điển dữ liệu: [`docs/data/data_dictionary.md`](docs/data/data_dictionary.md) · Pipeline: [`docs/data/pipeline.md`](docs/data/pipeline.md).

Tái lập toàn bộ release từ `data/raw` (≈ 2,5 phút):

```bash
# tải snapshot OSM (MD5 aaf74f5d08effd2d339c665270e5a56d) vào data/raw/osm/vietnam-2026-12-16.osm.pbf
scripts/build_release.sh bn-2026-12-18
```

## 4. Kiểm thử

```bash
cd backend && uv run pytest -q                 # 28 test unit + tích hợp (công thức, null, radius brute-force, score…)
scripts/run_demo.sh & cd frontend && npx playwright test   # 7 test E2E (TC01–TC11)
backend/.venv/bin/python scripts/perf.py       # NFR-02: 100 request × 5 luồng/kịch bản
```

Ma trận kiểm thử có bằng chứng: [`docs/testing/test_matrix.md`](docs/testing/test_matrix.md) · Hiệu năng đo thực: [`docs/testing/performance.md`](docs/testing/performance.md).

## 5. Cấu trúc thư mục

```
backend/app/        main.py (API), store.py (release store), analytics.py (KPI/radius/score), text.py
backend/tests/      pytest
etl/                các bước ETL + QA (dùng chung venv backend)
frontend/src/       map/ (MapAdapter, GLMapAdapter, layerConfig) · features/{overview,compare,analysis,opportunity}
                    components/ · store/ · api/ · lib/
frontend/e2e/       Playwright
data/raw|staging|processed|rejects|metadata|qa
docs/               sdk/ architecture/ data/ testing/ demo/ report/ api/
db/schema.sql       DDL PostGIS (tham chiếu TECH §4)
scripts/            run_demo.sh, build_release.sh, perf.py
```

## 6. Giấy phép & ghi công

Dữ liệu OSM © OpenStreetMap contributors, ODbL 1.0 (ghi công trên bản đồ và báo cáo). Bảng dân số trích từ Wikipedia (CC BY-SA 4.0), nguồn gốc CV 2896/BNV-CQĐP. Văn bản QPPL công khai. Đây là **prototype học thuật** – điểm cơ hội là công cụ *sàng lọc khảo sát*, không phải dự báo doanh thu.
