# Ma trận kiểm thử (TECH §10 – TC01…TC12)

Tự động: `backend/tests/test_api.py` (28 pytest, unit + tích hợp) · `frontend/e2e/demo.spec.ts` (7 Playwright E2E, Chrome thật) · `scripts/perf.py`. Ảnh: `docs/testing/evidence/`.
Lần chạy gần nhất: 18/12/2026 – **28/28 pytest đạt, 7/7 E2E đạt, 10/10 kịch bản hiệu năng đạt**.

| TC | Nội dung | Cách kiểm | Bằng chứng | Kết quả |
|---|---|---|---|:-:|
| TC01 | Mở app, bản đồ + toàn TP | E2E `TC01/TC02`; không lỗi console | evidence/01_overview.png | ✅ |
| TC02 | 99 đơn vị, 54 xã, 45 phường, đúng release/admin_version | pytest `test_meta_99_units_and_admin_version`, `test_wards_geojson_codes_unique_and_5_chars`, gate ETL; E2E đọc header | data/qa/QA_REPORT.md §1 | ✅ |
| TC03 | Tìm theo tên mới, tên cũ, không dấu | pytest `test_search_accent_insensitive_and_alias`; E2E “thi tran lim” → Phường Tiên Du | evidence/search_ward.png | ✅ |
| TC04 | Lọc POI → KPI, bản đồ, biểu đồ, bảng cùng số | E2E `TC04/TC07` so khớp KPI với số trên lớp; pytest `test_overview_equals_sum_of_ward_records`, `test_map_layer_counts_match_stats`, `test_ward_filter_narrows_everything` | evidence/02_compare.png | ✅ |
| TC05 | Dân số thiếu → N/A, không thành 0 | pytest `test_aggregate_missing_population_is_none_not_zero`, `test_category_filter_does_not_change_population`; UI hiện N/A + xám | – | ✅ |
| TC06 | Đường tải theo zoom/bbox, có độ dài | pytest `test_bad_bbox_400_and_broad_roads_413`, `test_road_ward_lengths_no_double_count` (Σ theo xã / tổng = 1,0000) | QA_REPORT §3 | ✅ |
| TC07 | Doanh nghiệp: ngành, popup, precision | E2E popup; `area` precision bị loại khỏi bán kính và được đếm riêng | evidence/03_radius.png | ✅ |
| TC08 | So sánh 3 vùng tương phản | E2E `TC08` (Kinh Bắc · Phương Liễu · Lương Tài) | evidence/02_compare.png | ✅ |
| TC09 | Bán kính 1 km, A/B, đường chính gần nhất | E2E `TC09`; pytest `test_radius_matches_bruteforce_geodesic`, `test_radius_monotonic_and_distances_within`, `test_radius_near_boundary_flags_crossing`, `test_radius_bounds_validated`, `test_radius_center_outside_city_422` | evidence/03_radius.png | ✅ |
| TC10 | Top 5, trọng số tổng 1, đổi kịch bản thay hạng | E2E `TC10`; pytest `test_score_formula_matches_spec_example`, `test_score_manual_recompute_and_order`, `test_score_filter_narrows_but_does_not_renormalise`, `test_score_excluded_wards_not_ranked`, `test_score_quadrant_strategy_consistent_with_medians` | evidence/04_opportunity.png, 06_weights.png | ✅ |
| TC11 | Xuất CSV có release_id, admin_version, nguồn | E2E `TC11`; pytest `test_export_csv_bom_metadata_and_injection_safe`, `test_records_paging_no_overlap` | – | ✅ |
| TC12 | Repo sạch chạy được; dữ liệu tái lập | `scripts/run_demo.sh` trên thư mục sạch; `scripts/build_release.sh` chạy lại từ `data/raw`, so SHA-256 | data/qa/reproducibility.txt | ✅ (máy thứ hai: ☐ cần nhóm chạy) |

## Kiểm thử công thức (SRS §8, phụ lục B)
| Chỉ số | Kiểm thử | Ghi chú |
|---|---|---|
| Mật độ dân số = Σdân / Σdiện tích chính thức | `test_aggregate_density_is_ratio_of_sums_not_mean_of_ratios` | không lấy trung bình của tỉ lệ |
| POI/10.000 dân | `test_aggregate_missing_population_is_none_not_zero` | mẫu số thiếu → null |
| Mật độ đường km/km² | `test_road_ward_lengths_no_double_count` | đoạn trên ranh gán 1 xã, không đếm đôi |
| Min-max khi max = min | `test_norm_equal_values_returns_half` | trả 0,5 cho mọi đơn vị, ghi chú |
| Trọng số | `test_score_weights_validation` | thiếu khóa / âm / tổng ≠ 1 → 422 |

## Kiểm tra thủ công còn lại (trước bảo vệ)
- ☐ Chạy lại trên máy thứ hai (G4) – ghi thời gian, OS.
- ☐ Spot-check thực địa/ảnh vệ tinh 30 bản ghi trong `data/qa/spotcheck_sample.csv` (cột verified để trống – chưa có kết quả, không điền giả).
- ☐ Chụp lại 01_overview.png với nền WeMap khi có token.
