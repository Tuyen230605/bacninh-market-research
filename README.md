# Bắc Ninh Market Research – WebGIS hỗ trợ quyết định khảo sát mặt bằng bán lẻ

Hệ thống Market Research cho **Thành phố Bắc Ninh** (trực thuộc Trung ương, mốc ĐVHC **20/09/2026**: 99 đơn vị = 45 phường + 54 xã).
Sáu lớp dữ liệu (địa giới, xã/phường, đường/ngõ/ngách, POI, dân số, doanh nghiệp) + khu/cụm công nghiệp, dashboard kinh tế và ba bài toán phân tích: **so sánh vùng**, **khảo sát bán kính**, **xếp hạng cơ hội mở cửa hàng tiện lợi**.

**Đọc theo thứ tự** [Kế hoạch trước audit](docs/00-KE-HOACH.md) → [Kết quả đối chiếu đề và nguồn dữ liệu](docs/01-AUDIT.md) → [Kịch bản bảo vệ](docs/demo/kich_ban_demo.md).

[Xem video đi qua cả bốn màn hình](docs/testing/evidence/hanh-trinh/hanh-trinh.mp4) · **Trình chiếu → Tự chạy** để xem nhanh ngay trong ứng dụng.

![Màn mở đầu với sáu lớp dữ liệu tách rời, lớp Dân số đang được chọn](docs/testing/evidence/hanh-trinh/mo-dau.png)

[Dân số trên bản đồ](docs/testing/evidence/hanh-trinh/dan-so.png) · [Mạnh, yếu](docs/testing/evidence/hanh-trinh/manh-yeu.png) · [Cơ hội](docs/testing/evidence/hanh-trinh/co-hoi.png) · [So hai điểm](docs/testing/evidence/hanh-trinh/hai-diem.png) · [Điện thoại](docs/testing/evidence/hanh-trinh/dien-thoai.png)

Màn Phân tích: [Tổng quan](docs/testing/evidence/phan-tich/tong-quan.png) · [Đứng thứ mấy](docs/testing/evidence/phan-tich/dung-thu-may.png) · [So sánh](docs/testing/evidence/phan-tich/so-sanh.png) · [Khảo sát vị trí](docs/testing/evidence/phan-tich/khao-sat.png) · [Cơ hội](docs/testing/evidence/phan-tich/co-hoi.png) · [Đủ bảy lớp](docs/testing/evidence/phan-tich/tat-ca-lop.png) · [Trình chiếu](docs/testing/evidence/phan-tich/trinh-chieu.png) · [Dashboard](docs/testing/evidence/phan-tich/dashboard.png) · [Cơ cấu ngành](docs/testing/evidence/phan-tich/dashboard-nganh.png) · [Điện thoại](docs/testing/evidence/phan-tich/dien-thoai.png)

Giao diện ngày 21/12, giữ để đối chiếu: [video thao tác](docs/testing/evidence/motion/bac-ninh.mp4) · [video dashboard](docs/testing/evidence/dashboard/dashboard.mp4)

**Tình trạng nghiệm thu ngày 21/12/2026.** Có đủ sáu lớp dữ liệu. Cần khóa thật để xác nhận WeMap GL JS. Tổng bảng dân số dự kiến 2025 cao hơn quy mô trong Nghị quyết 202/2025/QH15 là 321.909 người. Xem [đối chiếu chi tiết](docs/01-AUDIT.md) trước khi trích dẫn.

---

## 1. Chạy demo (1 lệnh)

Yêu cầu: Python ≥ 3.11 + [uv](https://docs.astral.sh/uv/), Node 22.16+ và npm. Release dữ liệu đã có sẵn trong `data/processed/bn-2026-12-18/`.

```bash
scripts/run_demo.sh            # cài deps, build frontend khi thiếu hoặc có thay đổi, chạy API + UI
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
cd frontend && cp -n .env.example .env      # điền VITE_WEMAP_ACCESS_TOKEN=<token giảng viên/FIMO cấp>
npm run build && cd .. && scripts/run_demo.sh
```

Nhãn trên bản đồ cho biết engine đang chạy: **“WeMap GL JS”** hoặc nhãn **“Dự phòng”** – khi đó app tự chuyển sang MapLibre + CARTO, 6 lớp dữ liệu vẫn đầy đủ. Xin token: giảng viên hoặc contact@fimo.vn. Chi tiết: [`docs/sdk/sdk-spike.md`](docs/sdk/sdk-spike.md).

### Bốn màn hình

| Màn hình | Địa chỉ | Nội dung |
|---|---|---|
| **Hành trình** | `/` | Sáu lớp dữ liệu tách rời. Mở bản đồ để chọn từng điểm dừng của tuyến Thị trường hoặc Di sản, đổi điểm giữ nguyên góc nhìn bản đồ. Có thêm tuyến **Phim đặc sản** tự chạy |
| **Mạnh, yếu** | `/#/manh-yeu` | 45 phường giữ bao nhiêu phần đất, dân và công ty, ba nhóm Mạnh, Yếu, Còn thiếu, xếp hạng 99 địa bàn, độ tin cậy của từng lớp |
| **Cơ hội** | `/#/co-hoi` | Kéo thanh trọng số để đổi thứ hạng 13 địa bàn, so Kinh Bắc với Phương Liễu trong 1 km và 2 km |
| **Phân tích** | `/#/phan-tich` | Không gian làm việc đầy đủ: bật tắt lớp, bộ lọc, thứ hạng của từng địa bàn, so sánh, bán kính, dashboard, xuất CSV và PNG |

Mỗi lớp có một chuyển động riêng: ánh sáng chạy dọc địa giới, xã phường nổi lên, người đứng dậy ở lớp Dân số, xe chạy trên đường, ghim rơi xuống, khối công ty mọc lên. Hình người là ký hiệu mật độ và đứng ngẫu nhiên trong địa bàn, không phải nơi ở thật và không tham gia phép tính nào. Biểu tượng sóng ở góc phải tắt toàn bộ chuyển động.

### Phim đặc sản

Bấm **Phim đặc sản** ở màn đầu, hoặc chọn **Đặc sản** trên thanh Hành trình. Mười hai món ngon và nghề cũ hiện thành tranh in kiểu Đông Hồ, đứng trên đúng xã, phường làm ra chúng. Phim tự chạy khoảng 100 giây. Mỗi lần đổi món là một chuyển cảnh riêng: sóng nước, bản khắc, thính gạo, lá gói bánh, rượu rót, mặt trời, bánh đa vỡ…

- Tạm dừng hoặc đi tiếp bằng thanh dưới, phím ← →, hoặc bấm thẳng vào một bức tranh. Trên điện thoại, vuốt ngang dải tranh để chọn món. Kéo bản đồ cũng dừng phim.
- Phim được vẽ trực tiếp trên bản đồ, không phải tệp video. Khi tắt chuyển động, từng món hiện ngay và không có chuyển cảnh.
- Lời giới thiệu lấy từ báo, cổng thông tin tỉnh và một trang du lịch (rượu làng Vân). Nguồn của từng món nằm dưới tên món và trong bảng **Nguồn và phương pháp**. Vị trí trên bản đồ là gần đúng trong địa bàn, chỉ để giới thiệu và không tham gia phép tính nào.
- Thêm hoặc sửa món ở `frontend/src/features/taste/dishes.ts`, tranh ở `frontend/src/features/taste/art/`.

### Khám phá dashboard

Trong **Phân tích**, chọn **Dashboard** trên thanh đầu trang hoặc **Khám phá dashboard** ở tab Tổng quan. Bốn thẻ chỉ số điều khiển câu mở đầu, biểu đồ xếp hạng và lưới địa bàn. Dải cột nhỏ trên mỗi thẻ biểu diễn giá trị của tối đa 10 địa bàn đứng đầu, xếp từ cao xuống thấp.

- Với **Công ty (mẫu)**, 45 phường có 205/246 cơ sở trong mẫu (83,3%) và 59,5% dân số dự kiến. Bốn phường Kinh Bắc, Võ Cường, Phương Liễu và Nam Sơn cộng lại có 123 cơ sở. Chỉ 33/99 địa bàn có cơ sở đủ điều kiện trong mẫu. Cần kiểm chứng thực địa trước khi suy luận mức độ cạnh tranh.
- Rê chuột qua từng cột để xem số liệu và vị trí trên lưới. Dùng Tab và phím mũi tên để chọn ô. Nhấn Enter hoặc bấm một địa bàn để mở bản đồ. **So sánh 3 vùng đầu** chuyển ba mã địa bàn và bộ lọc sang tab So sánh.
- Chọn nhóm POI hoặc ngành trên biểu đồ để lọc. Chọn lại để bỏ lọc. Khi chỉ xem một địa bàn, hai biểu đồ xếp hạng và phân bố giữ phạm vi toàn thành phố để đối chiếu. Dùng **Về bản đồ** hoặc Esc để đóng dashboard.

### Kịch bản demo 5–6 phút

Mở đầu bằng **Hành trình** (khoảng 90 giây), rồi chuyển sang **Phân tích** để đi vào chi tiết. Mở **Dân cư** để xem ranh và dân số. Chọn **Giao thông → Tới ngõ 215** để kiểm tra ngõ, **Kinh doanh** để xem cụm POI và doanh nghiệp, **Tất cả** để bật đồng thời bảy lớp. Nhấn `/` để tìm nhanh. Nút quyển sách ở góc phải mở bảng **Nguồn và phương pháp** với căn cứ và giới hạn. Chọn một xã, phường để xem nơi đó đứng thứ mấy trong 99 địa bàn.

Trong **Phân tích**, bấm **Trình chiếu** trên thanh đầu trang để chạy 7 bước tự đặt trạng thái (lớp, tab, vùng so sánh, điểm A/B, trọng số) theo `frontend/public/demo-presets.json` – preset chỉ chứa tham số, mọi con số lấy live từ API. Lời thoại + câu hỏi phản biện: [`docs/demo/kich_ban_demo.md`](docs/demo/kich_ban_demo.md). Phím ← → chuyển bước.

Chọn **Tự chạy** để thu gọn lời dẫn và chuyển bước sau mỗi 9 giây. Dùng **Tạm dừng** để phân tích lâu hơn. Rê chuột lên bảng xếp hạng để định vị xã/phường. Biểu tượng sóng ở góc phải bật tắt chuyển động và ghi nhớ lựa chọn trên trình duyệt. Ứng dụng ưu tiên cài đặt giảm chuyển động của thiết bị.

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
- **Tính toán ở server** (không đếm marker trên client); Tổng quan dùng xã/phường và bộ lọc nhóm. So sánh dùng các vùng được chọn riêng. Bán kính dùng hình tròn với bộ lọc nhóm. Điểm cơ hội dùng 13 vùng cố định.
- **Missing ≠ 0**: thiếu số liệu trả `null`, UI hiện `N/A` / màu xám “Chưa có dữ liệu”.
- Quyết định dùng engine không gian trong bộ nhớ thay cho PostGIS ở bản demo: [`docs/architecture/ADR-001-compute-engine.md`](docs/architecture/ADR-001-compute-engine.md); DDL PostGIS theo TECH §4: [`db/schema.sql`](db/schema.sql).

## 3. Dữ liệu (release `bn-2026-12-18`)

| Lớp | Nguồn | Kết quả |
|---|---|---|
| Địa giới TP + 99 xã/phường | OSM relation 1902690 + admin_level 6; mã 5 ký tự (danh mục 24); loại theo NQ 388 | 99/99 khớp, gap 0%, overlap 0,0001% |
| Đường/ngõ/ngách | Geofabrik Vietnam 16/12/2026 | 195.283 đoạn · 29.554 km · 7 nhóm |
| POI | OSM, 7 nhóm theo SRS §6 | 3.976 điểm dùng tại 80 đơn vị, loại 93 nghi trùng |
| Dân số | Bảng dự kiến 2025 qua Wikipedia, dẫn CV 2896 | 99/99 đơn vị · tổng bảng 3.941.342 người |
| Doanh nghiệp | OSM (works/office/industrial/craft có tên) | 250 điểm, 242 mã nội bộ · dùng 246 điểm tại 33 đơn vị |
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
(cd backend && uv run --frozen pytest -q)    # 37 test, bao gồm kiểm tra release
(cd frontend && npm ci && npm run lint && npm run build && npm run e2e -- --workers=1)
(cd frontend && npm exec -- vitest run tests)      # 49 test cho phép tính, phần chuyển động và phim đặc sản
# 48 test E2E. Playwright tự mở API nếu cổng 8000 đang trống.
# Đặt CHROME_PATH nếu Chrome không ở /usr/bin/google-chrome.
backend/.venv/bin/python scripts/perf.py       # NFR-02: 100 request × 5 luồng/kịch bản
```

Ma trận kiểm thử có bằng chứng: [`docs/testing/test_matrix.md`](docs/testing/test_matrix.md) · Hiệu năng đo thực: [`docs/testing/performance.md`](docs/testing/performance.md).

## 5. Cấu trúc thư mục

```
backend/app/        main.py (API), store.py (release store), analytics.py (KPI/radius/score), text.py
backend/tests/      pytest
etl/                các bước ETL + QA (dùng chung venv backend)
frontend/src/       map/ (MapAdapter, GLMapAdapter, TourScene) · stage/ (phối cảnh, hình vẽ và chuyển động của từng lớp)
                    features/{tour,review,chance,story} ba màn trình bày · {overview,compare,analysis,opportunity,dashboard} màn Phân tích
                    components/ · store/ · api/ · lib/
frontend/e2e/       Playwright
data/raw|staging|processed|rejects|metadata|qa
docs/               sdk/ architecture/ data/ testing/ demo/ report/ api/
db/schema.sql       DDL PostGIS (tham chiếu TECH §4)
scripts/            run_demo.sh, build_release.sh, perf.py
```

## 6. Giấy phép & ghi công

Dữ liệu OSM © OpenStreetMap contributors, ODbL 1.0 (ghi công trên bản đồ và báo cáo). Bảng dân số trích từ Wikipedia (CC BY-SA 4.0), nguồn gốc CV 2896/BNV-CQĐP. Văn bản QPPL công khai. Đây là **prototype học thuật** – điểm cơ hội là công cụ *sàng lọc khảo sát*, không phải dự báo doanh thu.
