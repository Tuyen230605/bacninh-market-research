# Từ điển dữ liệu – release `bn-2026-12-18` (schema 1.2.0)

Tất cả hình học: GeoJSON RFC 7946, EPSG:4326, thứ tự [lon, lat]. Diện tích/độ dài tính geodesic WGS84. Khóa không gian dùng chung: `ward_code` (5 ký tự, chuỗi, giữ số 0 đầu). Mọi bản ghi mang `source_id` → `sources.csv`.
Quy ước **missing ≠ 0**: giá trị không biết là rỗng/`null`, kèm `quality_status`.

## wards.geojson (99 Feature, id = ward_code)
| Trường | Kiểu | Mô tả |
|---|---|---|
| ward_code | str(5) | mã ĐVHC cấp xã (danh mục, tỉnh 24) |
| province_code | str | `24` |
| name | str | tên không tiền tố (“Kinh Bắc”) |
| ward_type | `ward`/`commune` | phân loại **tại 20/09/2026** (sau NQ 388) |
| type_2025 | str | phân loại trước NQ 388 |
| converted_by_nq388 | bool | 12 đơn vị xã → phường |
| admin_version | date | `2026-09-20` |
| area_km2_official | float | tên trường kế thừa, thực tế lấy từ bảng dự kiến 2025 qua Wikipedia, cần đối chiếu bản gốc |
| area_km2_geom | float | diện tích hình học OSM (đối chiếu, chênh trung vị < 1%) |
| source_id / code_source_id | str | SRC-OSM / SRC-ADM-CODES |

## population.csv (99 dòng)
| ward_code | admin_version | reference_date | population_type | population | quality_status | source_id | source_locator | method | notes |
|---|---|---|---|---|---|---|---|---|---|
| FK wards | 2026-09-20 | 2025-05-27 | `admin_scale` | int ≥ 0 hoặc rỗng | verified/estimated/missing/disputed | SRC-POP-2896 | dòng trong bảng nguồn | direct | |

`admin_scale` = quy mô dân số dự kiến trong bảng cấp xã. Nhãn `verified` trong bản này chỉ cho biết đọc được giá trị từ bảng. [Xem chênh lệch nguồn](../01-AUDIT.md).

## roads.geojson · road_ward_lengths.csv
| Trường | Mô tả |
|---|---|
| road_id | `w<osm_id>` |
| name, ref | tên/số hiệu (ĐT.295B…) – null nếu OSM không có |
| highway | thẻ OSM gốc |
| road_group | expressway · arterial · secondary · tertiary · local · alley (service, pedestrian, đường local có tên bắt đầu bằng ngõ/ngách/hẻm/kiệt) · path (gồm track) |
| is_main | arterial hoặc secondary → “đường chính” cho bài toán bán kính |
| length_m | geodesic, sau khi clip theo TP |
| ward_code | xã chứa phần dài nhất |
`road_ward_lengths.csv`: (road_id, ward_code, length_m) – mỗi mét đường thuộc đúng 1 xã; trên ranh chung → mã nhỏ nhất. Σ = tổng độ dài.

## pois.geojson (4.069; 93 `duplicate` không tính vào chỉ số)
| Trường | Mô tả |
|---|---|
| poi_id | `n…`/`w…` (OSM) |
| category | retail · food · finance · education · health · transport · public (7 nhóm SRS §6) |
| subcategory | thẻ OSM (convenience, supermarket, bank, school…) |
| is_convenience | thuộc tập “cửa hàng tiện lợi & bán lẻ thiết yếu” dùng làm đối thủ khi chấm điểm |
| ward_code, boundary_ambiguous | gán bằng `covers`; điểm trên ranh → cờ true |
| coord_precision | parcel (đối tượng vẽ dạng vùng – tâm trong vùng) · street (điểm OSM) |
| quality_status | unverified · duplicate (`duplicate_of`) |
| observed_at | ngày snapshot OSM 2026-12-16 |

## companies.csv · company_sites.geojson
`companies` = nhóm theo mã nội bộ (company_id từ tên chuẩn hóa; `tax_code` rỗng – chưa đối soát ĐKKD), `sector_code`/`sector_label` 12 ngành, `sector_method` keyword/default, `vsic_hint`.
`company_sites` = địa điểm: site_type (factory/office/warehouse…), `coord_precision` **parcel** (tâm thửa/nhà xưởng) · **street** · **area** (polygon > 50 ha, tâm khu) – `area` không dùng trong bán kính, loại khỏi KPI và CSV mặc định, tra cứu được theo tên; `footprint_ha`; `merged_osm` khi gộp node+polygon cùng tên chuẩn hóa trong 300 m.

## industrial_zones.geojson (38)
zone_id, name, zone_kind (industrial_park/industrial_cluster), status `osm_mapped`, area_ha, ward_codes[], osm[].

## sources.csv · manifest.json · mapping_wards.csv
- `sources.csv`: source_id, dataset, organization, title, url, access_date, data_as_of, license, permitted_use, locator, file_hash (SHA-256 file thô), notes.
- `manifest.json`: release_id, admin_version, schema_version, bounds, default_pop_*, row_counts, gates, cohort (đơn vị được chấm điểm + lý do loại), files{path: sha256, bytes}.
- `mapping_wards.csv`: 314 dòng đơn vị cũ → mới (NQ 1658) – nguồn cho tìm kiếm theo tên cũ.

## Chỉ số dẫn xuất (tính ở API, không lưu)
| Chỉ số | Công thức | Mẫu số thiếu |
|---|---|---|
| density | Σpopulation / Σarea_km2_official | null |
| target_per_10k | Σtarget / Σpopulation × 10.000 | null |
| people_per_target | Σpopulation / Σtarget | null (target = 0 → null + ghi chú) |
| road_density | Σroad_km / Σarea | null |
| site_density | Σsite (trừ precision area/unknown) / Σarea | null |
| score | 100 × Σ w·norm, norm = min-max trên cohort cố định; competition = 1 − norm | đơn vị ngoài cohort không chấm |
