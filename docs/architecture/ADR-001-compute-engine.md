# ADR-001 – Engine tính toán không gian cho bản demo

- Trạng thái: **Chấp nhận** (18/12/2026) · Liên quan: TECH §1, §4, §5, §9, NFR-02/07

## Bối cảnh
TECH đề xuất PostgreSQL + PostGIS. Máy demo/máy chấm không bảo đảm có Docker/PostgreSQL; G4 yêu cầu chạy từ repo sạch trên máy thứ hai. Quy mô dữ liệu nhỏ: 99 polygon, ~195 nghìn đoạn đường, ~4 nghìn POI, ~250 site.

## Quyết định
Bản demo dùng **ReleaseStore trong bộ nhớ** (`backend/app/store.py`): shapely 2 (thư viện **GEOS – cùng lõi hình học với PostGIS**) + `STRtree` (chỉ mục R-tree, tương đương GiST) + `pyproj.Geod` (khoảng cách/diện tích geodesic WGS84, tương đương `::geography`).

| PostGIS (TECH) | Hiện thực | Ghi chú |
|---|---|---|
| `ST_Covers(ward, point)` | `STRtree.query(pt, 'covered_by')` | điểm trên ranh → nhiều xã → chọn mã nhỏ nhất, gắn cờ |
| `ST_DWithin(geog, geog, r)` | lọc bbox + `Geod.inv` ≤ r | test brute-force khớp 100% |
| `ST_Distance(geog)` tới đường chính | UTM 48N (EPSG:32648) | sai số < 0,1% ở phạm vi TP |
| `ST_Intersection` + độ dài theo xã | ETL, `difference` tuần tự theo mã | Σ theo xã / tổng = 1,0000 |
| GiST/B-tree | STRtree + dict theo `ward_code` | |
| Release bất biến, `release_id` | thư mục `data/processed/<release_id>` + manifest checksum | 409 nếu sai release |

## Hệ quả
- (+) Chạy bằng 1 lệnh, không cần DB; khởi động ~1,3 s; p95 mọi endpoint < 200 ms (performance.md).
- (+) Cùng predicate GEOS → chuyển sang PostGIS không đổi kết quả. `db/schema.sql` giữ DDL theo TECH §4 làm đích chuyển đổi.
- (−) Không có truy vấn ad-hoc SQL; dữ liệu lớn hơn (toàn quốc) sẽ cần PostGIS + MVT → hướng phát triển.
