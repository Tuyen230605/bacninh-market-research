# Ma trận kiểm thử (TECH §10 – TC01…TC12)

## Kiểm tra ngày 24/12/2026 (giao diện bốn màn hình)

- **37/37 pytest**, **41/41 Playwright** và **34/34 Vitest**. `npm run lint` không có lỗi hay cảnh báo, `npm run build` hoàn tất.
- 21 bài E2E cũ mở thẳng `/#/phan-tich` và giữ nguyên các phép so. 20 bài mới nằm trong `tour.spec.ts`, `story.spec.ts`, `phone.spec.ts` và `analysis.spec.ts`.
- Trên Chrome dùng card Intel Raptor Lake-P, 1440 × 900, năm chuyến bay giữa các điểm dừng có khoảng cách khung hình trung bình 17 ms, dài nhất 67 ms.
- Nền thật của WeMap chưa kiểm được bằng máy vì dịch vụ từ chối Chrome tự động. Engine `wemap-gl-js` đã chạy với style trống: đủ sáu lớp, các hiệu ứng và số đếm trên cụm.

| Nhóm kiểm tra | Bằng chứng |
|---|---|
| Đi liền mạch qua bốn màn hình trên Chrome, 1440 × 900 | [Video](evidence/hanh-trinh/hanh-trinh.mp4) |
| Rê và bấm lớp Dân số, số hình người khớp mật độ | [Mở đầu](evidence/hanh-trinh/mo-dau.png) · [Dân số](evidence/hanh-trinh/dan-so.png) và `tour.spec.ts` |
| Bảy điểm dừng và bốn cách tính khớp API, đúng lớp được bật | `tour.spec.ts` |
| Tự chạy, bàn phím, tự khám phá, quay lại đúng địa bàn, mở tiếp trong Phân tích | `tour.spec.ts` |
| Tỷ trọng, ô thiếu dữ liệu, xếp hạng theo bốn chỉ số khớp API | [Mạnh, yếu](evidence/hanh-trinh/manh-yeu.png) và `story.spec.ts` |
| Kéo trọng số bằng chuột và phím, 13 thứ hạng khớp API, khung bản đồ đứng yên khi rê địa bàn sát mép, giữ trọng số sang Phân tích | [Cơ hội](evidence/hanh-trinh/co-hoi.png) và `story.spec.ts` |
| Hai điểm khảo sát ở 1 km và 2 km khớp API | [So hai điểm](evidence/hanh-trinh/hai-diem.png) và `story.spec.ts` |
| Chạm trên điện thoại, không tràn ngang, nút từ 44 px, giảm chuyển động | [Điện thoại](evidence/hanh-trinh/dien-thoai.png) và `phone.spec.ts` |
| Thanh điều hướng đứng yên trên bốn màn, đổi màn liên tiếp và thu nhỏ cửa sổ không phát sinh lỗi | `analysis.spec.ts` |
| Hình người trên bản đồ Phân tích, thẻ tên khi rê chuột, thứ hạng trong 99 địa bàn khớp API | [Tổng quan](evidence/phan-tich/tong-quan.png) · [Đứng thứ mấy](evidence/phan-tich/dung-thu-may.png) và `analysis.spec.ts` |
| Bảy lớp cùng bật, số trên cụm viết theo kiểu Việt, tên địa bàn không đè lên số | [Đủ bảy lớp](evidence/phan-tich/tat-ca-lop.png), xem trên cả hai engine |
| Chú giải và lời dẫn không che thành phố ở bốn cỡ màn hình | [Trình chiếu](evidence/phan-tich/trinh-chieu.png) và `analysis.spec.ts` |
| So sánh bay tới đủ các địa bàn, ba màn nói cùng một điều về nơi dẫn đầu | [So sánh](evidence/phan-tich/so-sanh.png) · [Cơ hội](evidence/phan-tich/co-hoi.png) và `analysis.spec.ts` |
| Mở rộng phân tích trên điện thoại vẫn thấy bản đồ, bảng ba địa bàn vừa màn | [Điện thoại](evidence/phan-tich/dien-thoai.png) và `phone.spec.ts` |
| Phối cảnh, số người theo dân số, nối tuyến đường, kéo trọng số, câu nhận xét điểm bán | `tests/stage.test.ts` |

## Kiểm tra ngày 21/12/2026

- **36/36 pytest** trong `backend/tests` trên Python 3.12.3, gồm kiểm tra cấu trúc, tính toàn vẹn, phạm vi tọa độ, dữ liệu điểm và các phép tính.
- **21/21 Playwright** trong `frontend/e2e` trên Chrome, 1 worker, Node 22.16.0. Đã thử khởi động bằng `scripts/run_demo.sh`. Lệnh `npm run build` và `npm run lint` hoàn tất. JavaScript chính giảm từ 2.554 kB xuống 1.495 kB trước nén nhờ tách biểu đồ, chưa đo lại thời gian khởi động.
- **3/3 Vitest** trong `frontend/tests/dashboard.test.ts` kiểm tra mẫu số và chênh lệch điểm phần trăm, thứ tự xếp hạng, tỷ lệ lũy kế, dữ liệu thiếu và giá trị 0.
- Ảnh mới trong [evidence/audit](evidence/audit). Ảnh ở thư mục cha và các phép đo hiệu năng cũ thuộc phiên bản 18/12/2026. Chưa chạy lại ETL từ PBF, Docker hoặc WeMap thật trong đợt này.

| Nhóm kiểm tra bổ sung | Bằng chứng |
|---|---|
| Dashboard, tỷ trọng, Top 5/10 và liên kết lưới địa bàn | [Video](evidence/dashboard/dashboard.mp4) · [Laptop](evidence/dashboard/laptop.png) · [Lưới trên điện thoại](evidence/dashboard/mobile-charts.png) |
| Lọc trực tiếp và chuyển ba vùng đứng đầu sang so sánh | [Cơ cấu](evidence/dashboard/mix.png) · [Lọc mua sắm](evidence/dashboard/retail.png) và `dashboard.spec.ts` |
| Bố cục co giãn, chuyển lớp, phóng đến ngõ | [Toàn cảnh](evidence/audit/desktop.png) · [7 lớp](evidence/audit/all-layers.png) · [Ngõ](evidence/audit/alley.png) |
| Vị trí gốc, độ chính xác cấp khu vực, liên kết OSM, reset | [Samsung Display Vietnam](evidence/audit/company.png) |
| Đổi chỉ số trực tiếp, tính điểm và khôi phục lớp | [Top 5](evidence/audit/score.png) |
| Điện thoại 390 × 844, bàn phím, giảm chuyển động, chú giải và ghi công | [Di động](evidence/audit/mobile.png) |
| Mất kết nối CARTO lúc khởi tạo | [Nền cục bộ](evidence/audit/local.png) |
| Chuyển thẳng bước trình chiếu, bán kính và số liệu nguồn | [A/B](evidence/audit/radius.png) · [Nguồn](evidence/audit/sources.png) |
| Đổi lớp, liên kết bảng với bản đồ, lưu thiết lập chuyển động | [Bản ghi Chrome](evidence/motion/bac-ninh.mp4) và phép kiểm tra thay đổi vị trí nét sáng trong `workspace.spec.ts` |
| Tự chạy, tạm dừng, chuyển bước và đổi bán kính | Kiểm tra thanh tiến độ, bước hiện hành, hai vùng quét và bảng số liệu |
| Thu màn hình xuống 375 × 812, đổi bán kính từ 1 km lên 2 km | [Hai điểm A/B trên điện thoại](evidence/audit/mobile-radius.png) và kiểm tra hình bao hai vùng quét trong `workspace.spec.ts` |
| Cảnh báo Vân Sơn và xuất PNG | `workspace.spec.ts` kiểm tra chênh lệch, tên và dung lượng tệp tải xuống |

## Ma trận gốc ngày 18/12/2026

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
| Mật độ dân số = Σdân / Σdiện tích bảng 2025 | `test_aggregate_density_is_ratio_of_sums_not_mean_of_ratios` | không lấy trung bình của tỉ lệ |
| POI/10.000 dân | `test_aggregate_missing_population_is_none_not_zero` | mẫu số thiếu → null |
| Mật độ đường km/km² | `test_road_ward_lengths_no_double_count` | đoạn trên ranh gán 1 xã, không đếm đôi |
| Min-max khi max = min | `test_norm_equal_values_returns_half` | trả 0,5 cho mọi đơn vị, ghi chú |
| Trọng số | `test_score_weights_validation` | thiếu khóa / âm / tổng ≠ 1 → 422 |

## Kiểm tra thủ công còn lại (trước bảo vệ)
- ☐ Chạy lại trên máy thứ hai (G4) – ghi thời gian, OS.
- ☐ Spot-check thực địa/ảnh vệ tinh 30 bản ghi trong `data/qa/spotcheck_sample.csv` (cột verified để trống – chưa có kết quả, không điền giả).
- ☐ Chụp lại 01_overview.png với nền WeMap khi có token.
