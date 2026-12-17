# Hiệu năng (NFR-02) – số đo thực

Đo lúc 2026-12-18T01:29:13+0700 · release `bn-2026-12-18` · Linux-7.0.0-44-generic-x86_64-with-glibc2.39 · Python 3.13.15 · 16 luồng CPU.

API và client chạy cùng máy (localhost); số đo phía client, gồm tuần tự hóa JSON + gzip.

Mỗi kịch bản: 1 request lạnh + 100 request, 5 luồng đồng thời (`scripts/perf.py`). Ngưỡng theo TECH §9.

| Kịch bản | Endpoint | Lạnh (ms) | p50 | p95 | max | Lỗi | Payload (gzip) | Ngưỡng p95 | Kết quả |
|---|---|--:|--:|--:|--:|--:|--:|--:|:-:|
| overview | `GET /api/v1/stats/overview` | 2.6 | 8.2 | **10.4** | 12.4 | 0% | 1.3 KB | 500 | ✅ |
| overview_filtered | `GET /api/v1/stats/overview` | 1.5 | 3.8 | **4.6** | 5.2 | 0% | 0.6 KB | 500 | ✅ |
| stats_wards | `GET /api/v1/stats/wards` | 5.3 | 22.9 | **27.5** | 32.2 | 0% | 6.1 KB | 500 | ✅ |
| layer_wards | `GET /api/v1/geo/wards` | 52.3 | 59.6 | **65.0** | 68.6 | 0% | 116.3 KB | 1500 | ✅ |
| layer_pois | `GET /api/v1/geo/pois` | 91.4 | 65.8 | **106.5** | 118.2 | 0% | 159.0 KB | 1500 | ✅ |
| layer_roads_z13 | `GET /api/v1/geo/roads` | 60.0 | 126.3 | **188.6** | 231.0 | 0% | 110.5 KB | 1500 | ✅ |
| radius_1km | `POST /api/v1/analysis/radius` | 15.3 | 27.9 | **36.3** | 48.9 | 0% | 4.6 KB | 1500 | ✅ |
| radius_5km_pop | `POST /api/v1/analysis/radius` | 19.3 | 48.5 | **57.5** | 72.1 | 0% | 5.2 KB | 1500 | ✅ |
| score | `POST /api/v1/analysis/score` | 6.7 | 28.5 | **33.3** | 37.8 | 0% | 4.2 KB | 1500 | ✅ |
| search | `GET /api/v1/search` | 21.3 | 105.7 | **147.4** | 206.8 | 0% | 1.0 KB | 500 | ✅ |

Phía trình duyệt (Playwright, Chrome, 1366×768, cùng máy): bản đồ + 6 lớp sẵn sàng tương tác ≈ 4,5 s sau tải trang lạnh (mục tiêu ≤ 5 s). Lớp đường tải theo bbox + zoom (≤ 25.000 đoạn/khung, vượt → 413 kèm gợi ý zoom), không tải toàn bộ 195 nghìn đoạn.

Giới hạn: số đo localhost, chưa tính độ trễ mạng; máy demo yếu hơn có thể chậm hơn tuyến tính theo CPU.
