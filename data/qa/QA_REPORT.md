# Báo cáo QA dữ liệu – release `bn-2026-12-18`

Sinh tự động bởi `etl/qa_report.py` từ log QA (`data/qa/*.json`) và `manifest.json` lúc 2026-12-17T18:32:20+00:00. admin_version = **2026-09-20**.

## 1. Gate phát hành (G2)

| Kiểm tra | Kết quả |
|---|---|
| `wards_99` | ✅ Đạt |
| `communes_54` | ✅ Đạt |
| `urban_wards_45` | ✅ Đạt |
| `admin_version` | ✅ Đạt |
| `population_fk` | ✅ Đạt |
| `poi_ids_unique` | ✅ Đạt |
| `site_ids_unique` | ✅ Đạt |
| `all_have_source` | ✅ Đạt |
| `poi_ward_fk` | ✅ Đạt |
| `site_ward_fk` | ✅ Đạt |

## 2. ADM – địa giới & danh mục

| Tiêu chí | Giá trị | Ngưỡng | Kết quả |
|---|---|---|---|
| Số đơn vị | 99 (45 phường, 54 xã) | 99 (45/54) | ✅ Đạt |
| Mã duy nhất, 5 ký tự | True | true | ✅ Đạt |
| Xã → phường theo NQ 388 | 12 | 12 | ✅ Đạt |
| Dòng ánh xạ cũ → mới (NQ 1658) | 314 | – | – |
| Polygon khớp danh mục | 99/99, reject 0 | 99 | ✅ Đạt |
| Geometry hợp lệ | True | 100% | ✅ Đạt |
| Khe hở (gap) / diện tích TP | 0,0000% (0.0 km²) | ≤ 0,1% | ✅ Đạt |
| Chồng lấn / diện tích TP | 0,0001% (0.0025 km²) | ≤ 0,1% | ✅ Đạt |
| Diện tích hình học TP | 4.711,89 km² | công bố 4.718,60 km² | lệch 0,1% |
| Σ diện tích bảng dự kiến của 99 đơn vị | 4.778,27 km² | – | (CV 2896 – dự kiến) |

## 3. POP – dân số

- Có số liệu: **99/99** đơn vị; Σ = 3.941.342 người (quy mô 2025, `admin_scale`).
- Loại số liệu thống nhất một kỳ/một loại; null giữ là null (không có trường hợp nào trong release này).
- Lưu ý: tổng bảng dự kiến cấp xã (3.941.342) cao hơn quy mô trong [NQ 202/2025/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-202-2025-qh15-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-119250612174148722.htm) (3.619.433) tới 321.909 người. Chưa xác định nguyên nhân. Xem docs/01-AUDIT.md trước khi diễn giải.

## 4. ROADS

- 195.283 đoạn, 29.554,1 km sau clip; tỷ lệ có tên 3,2%.
- Σ chiều dài theo xã / tổng = **1,0000** → không đếm trùng đoạn trùng ranh (quy tắc mã nhỏ hơn).
- Bị loại: {'construction_or_proposed': 43, 'outside_city': 247245}; 297 tuyến cắt theo ranh TP.

| Nhóm | Số đoạn | km |
|---|---|---|
| alley | 89.731 | 5.228,7 |
| arterial | 1.895 | 1.084,0 |
| expressway | 425 | 223,4 |
| local | 78.394 | 17.428,5 |
| path | 20.696 | 2.680,3 |
| secondary | 1.690 | 937,3 |
| tertiary | 2.452 | 1.971,9 |

## 5. POI, doanh nghiệp, KCN

- POI: 4.069 điểm, gắn cờ trùng 93 (cùng tên chuẩn hóa + nhóm, ≤ 30 m – không xóa, loại khỏi đếm); có tên 88,9%; sát ranh mơ hồ 0.
- Theo nhóm: {'transport': 168, 'retail': 826, 'finance': 171, 'public': 1376, 'food': 554, 'education': 619, 'health': 262}
- Cơ sở DN: 250 site / 242 mã DN nội bộ (gộp 3 node+polygon cùng tên ≤ 300 m). Mục tiêu sprint 150–300 site: ✅ Đạt.
- Độ chính xác vị trí: {'area': 4, 'parcel': 146, 'street': 100} – `area` bị loại khỏi phân tích bán kính.
- Ngành suy luận được (≠ other): 71,6%; phân bố {'electronics': 19, 'chemical': 16, 'construction': 21, 'other': 71, 'textile': 3, 'logistics': 13, 'energy': 13, 'services': 71, 'mechanical': 7, 'food': 8, 'it_services': 7, 'wood': 1}.
- KCN/CCN (polygon OSM có tên): 38.
- Rejects điểm: {'outside_city': 22368} (ngoài TP – không dời tọa độ).

## 6. Cohort chấm điểm cơ hội

- Quy tắc: {'population': 'verified > 0', 'area': 'area_km2_official > 0', 'roads': 'road_km > 0', 'poi_coverage_min': 10, 'commercial_poi_per_10k_min': 2.0, 'confidence_high_per_10k': 10.0}
- Đủ điều kiện: **13** vùng; loại 86 (lý do lưu trong manifest, hiển thị N/A trên UI).
- Độ tin cậy dữ liệu cạnh tranh: 07615: medium, 07654: medium, 07777: medium, 09169: high, 09187: high, 09190: high, 09247: high, 09265: high, 09292: high, 09367: high, 09379: medium, 09454: medium, 09496: medium

## 7. Spot-check

`data/qa/spotcheck_sample.csv` – mẫu ngẫu nhiên có seed cố định (15 POI + 15 site tại vùng cohort). Cột `verified`, `actual_name`, `position_error_m`, `checked_by`, `checked_at` để nhóm điền khi đối chiếu ảnh vệ tinh/thực địa. **Chưa có kết quả spot-check thực địa trong release này** – không ghi tỷ lệ đúng khi chưa đo.

## 8. Tái lập

`scripts/build_release.sh` chạy lại toàn bộ pipeline từ `data/raw`; kết quả so khớp checksum SHA-256 các file processed được ghi ở `data/qa/reproducibility.txt`.

## 9. Checksum file release

| File | bytes | sha256 |
|---|---|---|
| companies.csv | 38.783 | `f5f3d7ec3d5a7cf8…` |
| company_sites.geojson | 173.181 | `3ee4dcedd8a28781…` |
| industrial_zones.geojson | 49.548 | `fb1937825bd985b9…` |
| mapping_wards.csv | 33.265 | `b2467bd456b6bd5e…` |
| pois.geojson | 2.070.202 | `b355561d13be2a31…` |
| population.csv | 26.019 | `780c6e59281625f1…` |
| province.geojson | 181.210 | `04812d07611885d4…` |
| road_ward_lengths.csv | 4.658.305 | `d43a65c1a2387ec9…` |
| roads.geojson | 115.593.136 | `195cd71ead21a6c1…` |
| roads_manifest.json | 751 | `8439bba9d95e4f12…` |
| sources.csv | 2.719 | `f744f85e0786b7b6…` |
| wards.geojson | 1.150.784 | `e5bdc9d57071717b…` |
