# Pipeline dữ liệu (TECH §5)

```
scripts/build_release.sh [release_id]       # mặc định bn-2026-12-18
```

| Bước | Script | Vào | Ra | Kiểm tra (gate) |
|---|---|---|---|---|
| 1 Danh mục ĐVHC | `etl/build_admin_catalog.py` | `data/raw/legal/*` (API danh mục mã, bảng CV 2896, NQ 1658) | `data/metadata/wards_catalog.csv`, `mapping_wards.csv`, `data/staging/population.csv`, `data/qa/qa_admin_catalog.json` | 99 = 45 + 54; 12 đơn vị NQ 388; mã duy nhất 5 ký tự; Σ dân/diện tích khớp bảng |
| 2 Trích OSM | `etl/extract_osm.py` | `data/raw/osm/vietnam-2026-12-16.osm.pbf` (MD5 kiểm) | `data/staging/osm_{admin,roads,points,areas}.ndjson` | đếm theo loại |
| 3 Biến đổi | `etl/transform_osm.py` | staging + catalog | `data/processed/<rel>/*.geojson|csv`, `data/rejects/*` | 99/99 ranh khớp tên; valid; gap/overlap; Σ độ dài theo xã = tổng; POI/site trong TP; trùng lặp |
| 4 Phát hành | `etl/publish_release.py` | processed | `sources.csv`, `manifest.json`, cohort, cache API | toàn bộ gate G2 = true mới đổi `status=published` |
| 5 QA | `etl/qa_report.py` | QA json + manifest | `data/qa/QA_REPORT.md`, `spotcheck_sample.csv` | – |

Nguyên tắc: `data/raw` chỉ đọc; mỗi bước ghi `data/qa/etl_log.jsonl` (bước, thời gian, số dòng vào/ra/loại); bản ghi lỗi đi `data/rejects/` kèm lý do, **không sửa tay** trong processed; chạy lại cho cùng checksum (`data/qa/reproducibility.txt`).

## Quy tắc nghiệp vụ chính
- **Gán xã**: `covers` (điểm trên ranh thuộc cả hai) → chọn mã nhỏ nhất + `boundary_ambiguous`.
- **Đường**: clip theo ranh TP; cắt theo xã tuần tự theo mã (`difference` phần đã gán) → không đếm đôi.
- **Trùng POI**: cùng tên chuẩn hóa + cùng nhóm trong 30 m → giữ bản dạng vùng (polygon) trước, bản còn lại `duplicate` + `duplicate_of`.
- **Doanh nghiệp**: chỉ đối tượng có tên dạng pháp nhân/nhà máy; ngành từ từ khóa tên (gắn `sector_method`); gộp node+polygon cùng tên chuẩn hóa trong 300 m; polygon > 50 ha → precision `area`.
- **Cohort chấm điểm** (cố định theo release): dân số có số liệu trong bảng thứ cấp, diện tích > 0, có đường, ≥ 10 POI và ≥ 2 POI thương mại (retail+food+finance)/10.000 dân – loại vùng *thiếu dữ liệu bản đồ* để “ít đối thủ” không bị hiểu nhầm là “ít cạnh tranh”. Kết quả 13/99 đơn vị; 86 còn lại vẫn hiển thị đủ trên bản đồ/dashboard với nhãn “ngoài phạm vi chấm điểm” + lý do.
