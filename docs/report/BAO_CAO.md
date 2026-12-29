# BÁO CÁO HỌC THUẬT
## Hệ thống WebGIS Market Research hỗ trợ quyết định khảo sát mặt bằng bán lẻ – Thành phố Bắc Ninh

*Release dữ liệu `bn-2026-12-18` · mốc ĐVHC 20/09/2026 · kiểm tra bổ sung ngày 21/12/2026*

**Trạng thái nghiệm thu.** Xem [đối chiếu từng dòng đề](../01-AUDIT.md). Nhóm đã triển khai sáu lớp. Các ảnh kiểm thử dùng MapLibre trong lúc chờ khóa WeMap.

---

## Tóm tắt

Đề tài xây dựng hệ thống thông tin địa lý trên web (WebGIS) để hỗ trợ nghiên cứu thị trường bán lẻ và dịch vụ tại thành phố Bắc Ninh. Hệ thống giúp người kinh doanh tìm hiểu khách hàng tiềm năng tập trung ở đâu, những loại hình kinh doanh nào đã hiện diện và các địa điểm dự kiến có thuận lợi cho việc mua hàng, giao hàng hoặc nhận hàng đã đặt trực tuyến hay không.

Nhóm tích hợp dữ liệu địa giới, mạng đường, dân số, điểm quan tâm và cơ sở doanh nghiệp trên phạm vi 99 xã, phường. Trong 3.976 điểm quan tâm sau khi lọc trùng, nhóm ghi nhận 826 điểm mua sắm, 554 điểm ăn uống và 619 địa điểm giáo dục. Người dùng có thể lọc các nhóm này trên bản đồ, so sánh từ hai đến năm địa bàn và khảo sát khu vực quanh hai vị trí với cùng bán kính.

Kết quả phân tích cho thấy 45 phường chiếm 28,7% diện tích, tập trung 59,5% dân số theo bảng quy mô năm 2025 và 205 trong số 246 cơ sở doanh nghiệp đủ điều kiện phân tích. Để đánh giá một địa điểm cụ thể, người dùng có thể đối chiếu sự phân bố này với các cơ sở cùng ngành và mạng đường xung quanh. Với bài toán bán lẻ, hệ thống còn cho phép điều chỉnh trọng số của từng tiêu chí và xem thứ hạng địa bàn thay đổi như thế nào.

Dữ liệu điểm quan tâm có độ phủ khác nhau giữa các xã, phường. Vì vậy, kết quả phân tích giúp xác định những nơi cần khảo sát và thông tin cần bổ sung, như lượng khách theo giờ, giá thuê và tình trạng hoạt động của các cơ sở lân cận.

---

## 1. Nghiên cứu thị trường theo địa bàn

### 1.1 Bài toán kinh doanh

Một mặt bằng cạnh cổng trường có thể thu hút học sinh mua văn phòng phẩm vào giờ tan học. Nếu đường hẹp và thiếu chỗ dừng xe, chính mặt bằng ấy lại gây khó khăn cho khách đến nhận hàng đã đặt trực tuyến.

Đề tài nghiên cứu cách sử dụng dữ liệu địa lý để lựa chọn địa bàn phù hợp với từng mô hình kinh doanh. Người dùng xác định nhóm khách hàng và loại hình dịch vụ, so sánh các xã, phường rồi khảo sát từng vị trí trên bản đồ.

### 1.2 Phạm vi nghiên cứu tại Bắc Ninh

Bắc Ninh sau hợp nhất với Bắc Giang có cả khu dân cư đô thị, khu công nghiệp và vùng thưa dân. Nhóm chọn mốc hành chính 20/09/2026 theo đặc tả để đối chiếu dữ liệu trên cùng danh mục 45 phường và 54 xã. Kỳ dân số và ngày trích xuất bản đồ được ghi riêng để người đọc có thể kiểm tra nguồn của từng chỉ tiêu.

### 1.3 Ứng dụng theo loại hình kinh doanh

| Loại hình | Dữ liệu cần đối chiếu | Câu hỏi tại hiện trường |
|---|---|---|
| Cửa hàng văn phòng phẩm | Đối chiếu vị trí trường học, điểm mua sắm và đường vào khu dân cư. | Trường nào có lối ra gần mặt bằng? Những cửa hàng nào bán cùng mặt hàng? |
| Quán ăn | Xem các điểm ăn uống quanh văn phòng, nhà máy và khu dân cư. | Khách tập trung vào giờ nào? Các quán lân cận phục vụ nhóm khách nào? |
| Điểm nhận hàng trực tuyến | So sánh mật độ dân, mạng đường và khoảng cách tới đường chính tại hai vị trí. | Xe giao hàng có thể dừng ở đâu? Khách đến lấy hàng có thuận tiện không? |

Người dùng có thể lọc bảy nhóm điểm quan tâm và khảo sát trong bán kính từ 0,5 đến 5 km. Khi xếp hạng địa bàn bán lẻ, người dùng chọn nhóm cửa hàng để đánh giá cạnh tranh rồi điều chỉnh trọng số cho mật độ dân cư, mức cạnh tranh, mật độ đường và mật độ cơ sở doanh nghiệp.

## 2. Cơ sở lý thuyết

| Khái niệm | Vận dụng trong hệ thống |
|---|---|
| Lý thuyết vị trí trung tâm (Christaller) và vùng phục vụ (trade area) | Phân tích bán kính 0,5–5 km quanh vị trí ứng viên; cửa hàng tiện lợi có vùng phục vụ nhỏ (đi bộ/xe máy 5–10 phút) |
| Chỉ số bão hòa bán lẻ (Index of Retail Saturation) | Đại diện bằng *dân trên 1 cửa hàng* và *cửa hàng trên 10.000 dân* (thiếu dữ liệu doanh thu nên không tính chi tiêu) |
| Mô hình chấm điểm đa tiêu chí (MCDA, weighted linear combination) | Điểm cơ hội = Σ trọng số × chỉ số chuẩn hóa min-max |
| Phân tích độ nhạy, độ bền | Lấy mẫu Dirichlet 400 bộ trọng số quanh bộ mặc định; tỉ lệ vùng giữ trong top 5 |
| Chiến lược cạnh tranh (Porter: khác biệt hóa hay chi phí) | Ma trận Nhu cầu × Cạnh tranh → gợi ý *Mở mới / Khác biệt hóa / Mô hình nhỏ / Tránh* |

## 3. Phạm vi và nguồn dữ liệu

### 3.1 Bảng nguồn và chất lượng (chi tiết: `sources.csv`, `data/qa/QA_REPORT.md`)

| Lớp | Nguồn | Mốc dữ liệu | Độ phủ thực tế | Chất lượng |
|---|---|---|---|---|
| Danh mục 99 mã | provinces.open-api.vn v2 (tổng hợp danh mục mã ĐVHC), đối chiếu NQ 388 | 20/09/2026 | 99/99 | mã duy nhất, 5 ký tự |
| Ranh giới | OpenStreetMap (relation 1902690, admin_level 6), Geofabrik 16/12/2026 | 12/2026 | 99/99 khớp tên | hợp lệ 100%; gap 0%; overlap 0,0001%; diện tích TP lệch 0,14% so với số công bố |
| Dân số | CV 2896/BNV-CQĐP (27/05/2025), trích qua bảng Wikipedia rev. 75883113 | quy mô 2025 | 99/99 (3.941.342 người) | `admin_scale`, nguồn thứ cấp; không trộn với dân số trung bình |
| Ánh xạ lịch sử | NQ 1658/NQ-UBTVQH15 | 16/06/2025 | 314 dòng → 99 mã hiện hành | dùng cho tìm kiếm tên cũ |
| Đường | OSM | 16/12/2026 | 195.283 đoạn, 29.554 km | 3,2% có tên; 7 nhóm |
| POI | OSM | 16/12/2026 | 4.069 (93 trùng) | 88,9% có tên; độ phủ **không đều** |
| Doanh nghiệp | OSM (nhà máy, văn phòng có tên) | 16/12/2026 | 250 địa điểm / 242 mã nội bộ | ngành suy luận 71,6%; chưa có mã số thuế |
| KCN/CCN | OSM | 16/12/2026 | 38 | polygon có tên |

### 3.2 Ánh xạ dữ liệu lịch sử sang 54 xã, 45 phường
1. Danh mục 2025 (99 đơn vị sau NQ 1658) được lấy theo mã. Áp dụng **NQ 388**: 12 xã (Yên Phong, Tiên Du, Chi Lăng, Phù Lãng, Lương Tài, Gia Bình, Nhân Thắng, Hiệp Hòa, Bố Hạ, Lạng Giang, Kép, Lục Nam) đổi `ward_type` sang phường. **Mã và ranh giới giữ nguyên**, nên dân số và diện tích kế thừa trực tiếp mà không phải tách gộp. Kết quả: 45 phường, 54 xã. Trường `type_2025` và `converted_by_nq388` lưu vết thay đổi.
2. Ranh giới OSM được nối theo tên đã chuẩn hóa: bỏ tiền tố “phường/xã” trước khi bỏ dấu, nhằm không cắt nhầm tên thật như “Phương Liễu”. Kết quả khớp 99/99 và không có reject.
3. 314 dòng ánh xạ theo NQ 1658 gồm cả diện tích Trường bắn TB1 và xã Tuấn Đạo giữ nguyên. Ví dụ, người dùng tìm “thị trấn Lim” sẽ được dẫn tới Phường Tiên Du.
4. Mẫu số là diện tích trong bảng dự kiến cấp xã trích qua Wikipedia. Tại Vân Sơn, Nam Dương, Kiên Lao và Chũ, số này lệch hơn 10% so với hình học OSM. Cả bốn đơn vị đều ngoài tập chấm điểm.

### 3.3 Tính nhất quán của các nguồn

[Nghị quyết 202/2025/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-202-2025-qh15-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-119250612174148722.htm) ghi quy mô 3.619.433 người trên 4.718,60 km² khi hợp nhất. Tổng bảng 99 đơn vị là 3.941.342 người trên 4.778,27 km², cao hơn 321.909 người và 59,67 km². Chưa xác định được nguyên nhân. Tất cả tính toán dưới đây sử dụng nhất quán bảng dự kiến. Chưa hoàn tất đối chiếu phụ lục gốc Công văn 2896.

Sau lọc, mẫu còn 3.976 POI ở 80 đơn vị và 246 cơ sở ở 33 đơn vị. Có 239 mã doanh nghiệp nội bộ trong mẫu này. Bốn địa điểm chỉ định vị được cấp khu vực vẫn tra cứu được. Một số đối tượng như Chợ Lục Nam còn cần đối soát đơn vị vận hành. [Audit dữ liệu](../01-AUDIT.md) trình bày các trường hợp cần xác minh.

## 4. Kiến trúc hệ thống

```
data/raw ──ETL (Python, pyosmium, shapely/GEOS, pyproj)──► release bất biến (GeoJSON/CSV + manifest SHA-256)
                                                              │
                                    FastAPI /api/v1 (21 endpoint, OpenAPI) – tính toán không gian phía server
                                                              │
                       React + TypeScript · MapAdapter (WeMap SDK / GL) · ECharts · Zustand (một bộ lọc chung)
```

- **WeMap SDK:** khi có khóa hợp lệ, ứng dụng yêu cầu **WeMap GL JS** (gói `wemap-gl-js` của FIMO – ĐH Công nghệ, ĐHQGHN): `new wemapgl.Map({ accessToken, style })`. Sáu lớp nghiệp vụ được thêm vào bản đồ WeMap dưới dạng nguồn GeoJSON và style layer (`addSource`, `addLayer`); tô chọn bằng `setFeatureState`; popup, cluster và điều khiển đều của SDK. Mọi lời gọi đi qua giao diện `MapAdapter`. Nếu token bị từ chối hoặc mất mạng, hệ thống tự chuyển sang nền dự phòng (MapLibre + CARTO) và ghi rõ lý do trên bản đồ. Xem `docs/sdk/sdk-spike.md`.
- **PostGIS:** thiết kế lược đồ theo TECH §4 nằm ở `db/schema.sql`. Bản demo dùng **engine trong bộ nhớ cùng lõi GEOS** với PostGIS, xem ADR-001:
  - STRtree đóng vai chỉ mục GiST;
  - khoảng cách geodesic WGS84 thay cho `geography`;
  - phép `covers` tương đương `ST_Covers`.

  Kết quả tương đương được kiểm bằng test brute-force. Lý do chọn cách này: chạy được bằng một lệnh trên mọi máy chấm (gate G4).
- **Nhất quán số liệu:** Số POI và cơ sở trong tổng quan dùng bộ lọc nhóm, ngành và xã/phường. Bản đồ tô màu toàn địa bàn để giữ vùng đối chiếu. So sánh dùng danh sách vùng riêng, bán kính dùng vòng tròn và bộ lọc nhóm, điểm cơ hội dùng tập 13 vùng cố định.
- **Missing ≠ 0:** thiếu mẫu số trả `null`, giao diện hiển thị *N/A* với màu xám.

## 5. Sáu lớp dữ liệu và xử lý

| Lớp | Xử lý chính |
|---|---|
| Địa giới TP | Hợp ranh 99 đơn vị; dùng để clip mọi lớp |
| Xã/phường | Nối mã ↔ ranh ↔ dân số ↔ alias; kiểm tra gap/overlap |
| Đường | Clip theo TP; phân 7 nhóm (cao tốc → lối đi; nhóm alley gồm đường dịch vụ, phố đi bộ và đường dân sinh có tên ngõ, ngách, hẻm hoặc kiệt); cắt theo xã tuần tự theo mã nên **không đếm đôi** (Σ theo xã / tổng = 1,0000); tải theo bbox + zoom, tối đa 25.000 đoạn mỗi khung |
| POI | 7 nhóm (mua sắm, ăn uống, tài chính, giáo dục, y tế, giao thông, công cộng); tập “tiện lợi & bán lẻ thiết yếu” làm đối thủ; gắn cờ trùng khi cùng tên và nhóm trong 30 m |
| Dân số | Liên kết bằng mã; choropleth số dân và mật độ; không tạo điểm cư dân giả trong dữ liệu. Hình người trên giao diện là ký hiệu mật độ, đứng ngẫu nhiên trong địa bàn và không tham gia phép tính |
| Doanh nghiệp | Nhận diện theo tên và thẻ OSM; suy luận 12 ngành bằng từ khóa (gợi ý VSIC); gộp node và polygon trong 300 m; gắn độ chính xác tọa độ (parcel/street/area). Tọa độ cấp *area* không dùng trong bán kính |
| KCN/CCN (mở rộng) | Polygon có tên; diện tích ha; danh sách xã giao cắt |

Pipeline gồm 5 bước, mỗi bước có log và reject, xem `docs/data/pipeline.md`. Nhật ký cũ ghi nhận lần tái lập từ dữ liệu thô có **12/12 file trùng checksum SHA-256** (`data/qa/reproducibility.txt`).

## 6. Chức năng

| Nhóm | Chức năng |
|---|---|
| Hành trình | Sáu lớp tách rời trên màn mở đầu; bảy điểm dừng, mỗi lớp một chuyển động riêng; tuyến di sản; tự khám phá từng xã, phường |
| Mạnh, yếu | Tỷ trọng của 45 phường, ba nhóm nhận định kèm bản đồ nhỏ, xếp hạng 99 địa bàn, độ tin cậy của sáu lớp |
| Cơ hội trực quan | Kéo thanh trọng số để đổi thứ hạng 13 địa bàn; so hai điểm khảo sát trong 1 km và 2 km |
| Bản đồ | Bật/tắt 6 lớp + KCN; choropleth (mật độ, dân số, cửa hàng/10k dân, mật độ đường, điểm cơ hội); popup; highlight; chú giải; xuất PNG |
| Tìm kiếm & lọc | Tìm không dấu theo tên mới/cũ, POI, doanh nghiệp; lọc loại đơn vị, nhóm POI, ngành, xã |
| Dashboard | Thanh tỷ trọng, biểu đồ Pareto, lưới 99 địa bàn, cơ cấu POI, ngành và so sánh phường/xã. Chọn cột để định vị hoặc so sánh ba vùng dẫn đầu. |
| Thứ hạng từng vùng | Mặt mạnh, mặt yếu và hạng trong 99 địa bàn theo bốn chỉ số; bấm một chỉ số để tô bản đồ |
| So sánh 2–5 vùng | Số kèm thanh so sánh; ô tốt nhất theo hướng chỉ số; nhận định tự động; bản đồ bay tới các vùng đang so |
| Bán kính | 0,5–5 km, 2 vị trí A/B; đối thủ, POI, DN, đường chính gần nhất, cờ vượt ranh, dân ước tính (gắn nhãn) |
| Cơ hội | Top 5, đóng góp từng thành phần, 4 kịch bản trọng số, ▲▼ đổi hạng, độ bền, dư địa so với trung vị, ma trận chiến lược, độ tin cậy dữ liệu |
| Điều hướng trực quan | Đổi lớp bằng hiệu ứng quét, định vị địa bàn khi rê chuột hoặc dùng phím Tab trên bảng xếp hạng, hai vùng quét theo bán kính A/B và chuyển hàng khi thay trọng số |
| Minh bạch | Ngăn “Nguồn và phương pháp”; xuất CSV kèm `release_id`, `admin_version`, nguồn; kịch bản demo dẫn dắt 7 bước |

## 7. Phân tích thực nghiệm

> Mọi số dưới đây là đầu ra của API trên release `bn-2026-12-18`. Phần **giả thuyết** và **kết luận thực nghiệm** được tách riêng.

### 7.1 Bức tranh tổng quan: kinh tế tập trung
- 45 phường chiếm **28,7% diện tích nhưng 59,5% dân số**. Mật độ phường là 1.709 người/km², gấp 3,6 lần xã (469).
- Cửa hàng tiện lợi: **0,98 / 10.000 dân ở phường, 0,14 ở xã**. **205/246** cơ sở doanh nghiệp nằm ở phường.
- Mật độ dân giữa các đơn vị chênh gần **100 lần**: Bắc Giang 5.612, Phương Liễu 5.535, so với Biên Sơn 57, An Lạc 62.
- Cơ cấu doanh nghiệp thu thập được:
  - dịch vụ văn phòng 71;
  - sản xuất (chưa phân ngành) 70;
  - xây dựng, vật liệu 21;
  - điện tử, linh kiện 17;
  - hóa chất, nhựa 15;
  - vận tải, kho bãi 13.

### 7.2 So sánh ba địa bàn tương phản

| | Kinh Bắc | Phương Liễu | Lương Tài |
|---|--:|--:|--:|
| Dân số | 88.064 | 74.000 | 32.955 |
| Mật độ (ng/km²) | 4.434 | 5.535 | 1.335 |
| Cửa hàng tiện lợi / 10k dân | 4,77 | 2,70 | 0,61 |
| Dân / 1 cửa hàng | 2.097 | 3.700 | 16.478 |
| Mật độ đường (km/km²) | 23,7 | 19,3 | 8,6 |
| Cơ sở DN / km² | 2,12 | 2,32 | 0,04 |

**Diễn giải:**
- Kinh Bắc có số điểm bán mục tiêu ghi nhận trên 10.000 dân cao nhất trong ba phường.
- Phương Liễu có mật độ dân cao nhất trong ba vùng. Tỷ lệ điểm bán ghi nhận theo dân số bằng khoảng 57% Kinh Bắc. Cần đo sức mua tại chỗ.
- Lương Tài có mật độ dân, mật độ đường và tỷ lệ điểm bán thấp nhất trong ba vùng.

### 7.3 Khảo sát hai vị trí ứng viên

| | A – trung tâm Kinh Bắc | B – Phương Liễu |
|---|--:|--:|
| Đối thủ trực tiếp trong 1 km / 2 km | 22 / 53 | 7 / 19 |
| POI trong 1 km | 507 | 109 |
| Cơ sở DN trong 1 km | 23 | 7 |
| Đường chính gần nhất | 69 m | 298 m |
| Dân ước tính 1 km / 2 km (phân bổ theo diện tích) | ~12.600 / ~49.900 | ~15.900 / ~54.300 |
| Dân ước tính / 1 đối thủ (1 km) | ~570 | ~2.270 |

- A gần đường chính hơn B. Số đối thủ ghi nhận tại A gấp khoảng 3,14 lần B trong bán kính 1 km. Chưa có số đo mặt tiền hoặc lưu lượng khách.
- Thứ tự hai vị trí **không đổi về số đối thủ khi tăng bán kính từ 1 lên 2 km**. Hai lần đo chưa cho phép suy rộng sang mọi bán kính.

### 7.4 Chỉ số cơ hội

**Cohort.** 13 vùng được chấm. Điều kiện vào cohort:
- có số dân trong bảng 2025, có diện tích và đường;
- ít nhất 10 POI;
- ít nhất 2 POI thương mại trên 10.000 dân.

Có 86 vùng chưa đủ điều kiện. Khi OSM thiếu điểm bán, việc xếp hạng theo số đối thủ thấp có thể đẩy vùng ít được lập bản đồ lên đầu danh sách. Các vùng đó vẫn xem được trên bản đồ. Ngưỡng lọc là giả định phương pháp và có thể thiên về đô thị.

**Công thức** (đối thủ = cửa hàng tiện lợi và bán lẻ thiết yếu):

`Điểm = 100 × [0,4·N(mật độ) + 0,3·(1 − N(đối thủ/10k dân)) + 0,2·N(km đường/km²) + 0,1·N(cơ sở DN/km²)]`

| Hạng | Vùng | Điểm | Độ bền top 5 | Ô ma trận → chiến lược | Dư địa vs trung vị |
|--:|---|--:|--:|---|--:|
| 1 | Phương Liễu | 80,4 | 100% | Cầu cao, cạnh tranh cao → Khác biệt hóa | −8,4 |
| 2 | Võ Cường | 65,5 | 98,5% | Khác biệt hóa | −21,2 |
| 3 | Vũ Ninh | 64,7 | 100% | Khác biệt hóa | −1,6 |
| 4 | Kinh Bắc | 64,2 | 97,3% | Khác biệt hóa | −28,2 |
| 5 | Phù Khê | 58,1 | 95,8% | Cầu cao, cạnh tranh thấp → **Mở mới** (tin cậy: trung bình) | 0,0 |
| 6 | Từ Sơn | 47,1 | 4,3% | Khác biệt hóa | −30,5 |

**Độ nhạy theo kịch bản:**

| Kịch bản (mật độ/cạnh tranh/đường/DN) | Top 5 |
|---|---|
| Cơ sở (0,4/0,3/0,2/0,1) | Phương Liễu, Võ Cường, Vũ Ninh, Kinh Bắc, Phù Khê |
| Ưu tiên cầu (0,6/0,2/0,1/0,1) | Phương Liễu, Kinh Bắc, Võ Cường, Vũ Ninh, Phù Khê |
| Ưu tiên doanh nghiệp (0,3/0,2/0,15/0,35) | Phương Liễu, Kinh Bắc, Võ Cường, Vũ Ninh, Phù Khê |
| **Tránh cạnh tranh** (0,25/0,5/0,15/0,1) | Phương Liễu, Vũ Ninh, **Phù Khê, Việt Yên, Lương Tài** |

### 7.5 Kết luận thực nghiệm và giả thuyết

**Kết luận thực nghiệm** (trên dữ liệu release):
1. Phương Liễu đứng đầu ở **cả 4 kịch bản** và có độ bền 100%. Đây là ứng viên khảo sát số 1.
2. Vũ Ninh ở top 5 trong mọi kịch bản; độ bền 100% ở kịch bản cơ sở.
3. Kinh Bắc và Từ Sơn có số điểm bán quy đổi cao hơn trung vị. Dữ liệu hiện có chưa chứng minh thị trường bão hòa.
4. Khi coi trọng việc tránh cạnh tranh, nhóm vùng ít đối thủ (Phù Khê, Việt Yên, Lương Tài) vào top 5. Lựa chọn tối ưu vì vậy **phụ thuộc năng lực vốn và chiến lược** của nhà đầu tư.

**Giả thuyết cần khảo sát thực địa để kiểm chứng:**
- Nhu cầu ở Phương Liễu và Phù Khê đến từ lao động KCN và khu dân cư mới, nên cần kiểm chứng giờ cao điểm và luồng đi lại.
- Độ phủ POI OSM ở các vùng “ít đối thủ” có thể thấp hơn thực tế. Đây là lý do gắn nhãn độ tin cậy *trung bình* cho Phù Khê, Việt Yên, Lương Tài.

**Khuyến nghị khảo sát:**
- Chuỗi có vốn lớn: Phương Liễu → Vũ Ninh, theo mô hình khác biệt hóa (24/7, đồ ăn sẵn cho công nhân, dịch vụ bổ sung).
- Nhà đầu tư nhỏ: Phù Khê, theo mô hình mở mới.
- Kinh Bắc: chỉ vào khi có lợi thế khác biệt rõ.

## 8. Đánh giá chất lượng

| Hạng mục | Kết quả |
|---|---|
| Gate G2 (99/54/45, khóa ngoại, id duy nhất, có nguồn) | 10/10 đạt |
| Kiểm thử backend (pytest) | **37/37 đạt** ngày 24/12/2026: công thức, null, nhất quán KPI–bản đồ, radius khớp brute-force geodesic, chấm điểm, alias, phân trang, CSV injection |
| Kiểm thử E2E (Playwright, Chrome thật) | **41/41 đạt** ngày 24/12/2026, gồm cả ba màn trình bày, dashboard, chuyển cảnh, trình chiếu tự động, bốn cỡ màn hình, nền cục bộ và xuất PNG |
| Hiệu năng ghi ngày 18/12 trước khi đổi UI (i7-11800H, 16 luồng, localhost, 100 request × 5 luồng) | p95: tổng quan 10 ms; thống kê xã 28 ms; lớp xã 65 ms; POI 107 ms; đường z13 189 ms; bán kính 1 km 36 ms; 5 km kèm dân số 58 ms; chấm điểm 33 ms; tìm kiếm 147 ms. Tất cả < ngưỡng 500 ms. Bản đồ sẵn sàng khoảng 4,5 s |
| Tái lập | Ngày 21/12 kiểm tra lại 12/12 checksum của manifest. Nhật ký 18/12 ghi ETL khoảng 2,5 phút |
| Thiết bị, phiên bản | Linux, Python 3.12.3, Node 22.16, Chrome, FastAPI, shapely 2, React 19, MapLibre GL 6, ECharts 6 |

Ma trận đầy đủ: `docs/testing/test_matrix.md`; số đo gốc: `docs/testing/performance.json`.

## 9. Hạn chế
1. **Độ phủ POI và doanh nghiệp OSM không đều.** Đã kiểm soát bằng cohort và nhãn độ tin cậy, nhưng không khử được hoàn toàn. Chưa đối soát mã số thuế và đăng ký kinh doanh.
2. **Dân số** là quy mô 2025 trong hồ sơ sắp xếp ĐVHC, trích qua nguồn thứ cấp. Đây không phải dân số trung bình thống kê, cũng không chia được theo độ tuổi hay thu nhập.
3. **Bán kính đường chim bay**; dân trong bán kính là ước tính phân bổ đều theo diện tích.
4. **Trọng số** là giả định của nhóm. Độ bền giảm rủi ro chủ quan nhưng không thay thế được hiệu chỉnh bằng doanh thu thật.
5. **Chưa spot-check thực địa**: mẫu 30 bản ghi đã chuẩn bị nhưng chưa có kết quả, và báo cáo không ghi tỉ lệ đúng khi chưa đo.
6. **WeMap**: đã tích hợp WeMap GL JS nhưng cần access token do FIMO cấp (không có trang tự đăng ký); khi chưa có token, bản demo chạy nền dự phòng có nhãn. Engine trong bộ nhớ phù hợp quy mô một thành phố; dữ liệu cấp quốc gia sẽ cần PostGIS kèm vector tile.

## 10. Hướng phát triển
- Isochrone theo mạng đường (đã có 195 nghìn đoạn) thay cho bán kính tròn.
- Mô hình Huff (xác suất khách chọn cửa hàng theo khoảng cách và quy mô) để ước lượng thị phần.
- Bổ sung dữ liệu sức mua (thu nhập, lao động KCN theo ca) và dân số theo lưới.
- Hiệu chỉnh trọng số bằng doanh thu cửa hàng thực (hồi quy hoặc AHP); kiểm định chéo.
- Chuyển sang PostGIS + MVT khi mở rộng sang nhiều tỉnh.

## 11. Kết luận
Phương Liễu là ứng viên khảo sát đầu tiên trong tập 13 vùng. Điểm B có ít đối thủ ghi nhận hơn A trong cả hai bán kính nhưng xa đường chính hơn. Cần kiểm tra sức mua theo ca, chi phí thuê và cửa hàng chưa có trên OSM. Để nghiệm thu phần bản đồ của đề, nhóm còn phải chụp và kiểm tra đủ sáu lớp trên WeMap với khóa thật.

## Tài liệu tham khảo
1. Quốc hội (2026). [Nghị quyết 39/2026/QH16](https://chinhphu.vn/?classid=1&docid=219328&orggroupid=1&pageid=27160).
2. Ủy ban Thường vụ Quốc hội (2026). [Nghị quyết 388/NQ-UBTVQH16](https://vanban.chinhphu.vn/?docid=219223&pageid=27160).
3. Ủy ban Thường vụ Quốc hội (2025). [Nghị quyết 1658/NQ-UBTVQH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1658-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-bac-ninh-nam-2025-119250616193651987.htm).
4. [Bảng Wikipedia, phiên bản 75883113](https://vi.wikipedia.org/w/index.php?oldid=75883113) dẫn Công văn 2896/BNV-CQĐP ngày 27/05/2025.
5. Quốc hội (2025). [Nghị quyết 202/2025/QH15](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/6/45050/56708-1-2025773-774202-2025-qh15.pdf#page=2).
6. provinces.open-api.vn – Danh mục mã ĐVHC Việt Nam, API v2, tỉnh 24. Truy cập 18/12/2026.
7. OpenStreetMap contributors (2026). Bản trích Việt Nam, Geofabrik, 16/12/2026. ODbL 1.0.
8. Christaller, W. (1933). *Die zentralen Orte in Süddeutschland*. Jena: Fischer.
9. Huff, D. L. (1964). Defining and estimating a trading area. *Journal of Marketing*, 28(3), 34–38.
10. Malczewski, J. (1999). *GIS and Multicriteria Decision Analysis*. New York: Wiley.
11. Porter, M. E. (1985). *Competitive Advantage*. New York: Free Press.

---

## Phụ lục · Minh chứng theo đề

- [Đối chiếu từng yêu cầu, mức đáp ứng và việc còn lại](../01-AUDIT.md)
- [Ma trận kiểm thử](../testing/test_matrix.md)
- [Video đi qua cả bốn màn hình ngày 24/12/2026](../testing/evidence/hanh-trinh/hanh-trinh.mp4)
- [Dashboard tương tác, giao diện ngày 21/12/2026](../testing/evidence/dashboard/dashboard.mp4)
- [Thao tác trên bản đồ, giao diện ngày 21/12/2026](../testing/evidence/motion/bac-ninh.mp4)
- [Ảnh giao diện và kết quả ngày 21/12/2026](../testing/evidence/audit/)
- [Ảnh các màn trình bày ngày 24/12/2026](../testing/evidence/hanh-trinh/)
- [Ảnh màn Phân tích ngày 24/12/2026](../testing/evidence/phan-tich/)
- [Kịch bản thuyết trình và phản biện](../demo/kich_ban_demo.md)
