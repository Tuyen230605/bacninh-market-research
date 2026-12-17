# BÁO CÁO HỌC THUẬT
## Hệ thống WebGIS Market Research hỗ trợ quyết định khảo sát mặt bằng bán lẻ – Thành phố Bắc Ninh

*Release dữ liệu `bn-2026-12-18` · mốc ĐVHC 20/09/2026 · Theo BN-MR-SRS-01 v1.2 và BN-MR-TECH-02 v1.2*

---

## Tóm tắt

Báo cáo trình bày một prototype WebGIS nghiên cứu thị trường cho Thành phố Bắc Ninh. Đây là đô thị trực thuộc Trung ương, gồm 99 đơn vị hành chính cấp xã (45 phường, 54 xã) theo mốc 20/09/2026. Hệ thống tích hợp sáu lớp dữ liệu:
- địa giới;
- xã/phường;
- 29.554 km đường;
- 3.976 POI;
- dân số 99/99 đơn vị;
- 246 cơ sở doanh nghiệp, kèm 38 khu/cụm công nghiệp.

Ba công cụ phân tích kinh tế được xây trên một API thống nhất:
- so sánh vùng;
- khảo sát bán kính quanh vị trí ứng viên;
- chỉ số cơ hội cho cửa hàng tiện lợi, kèm kiểm định độ bền trọng số.

Kết quả thực nghiệm cho thấy **mật độ dân không đồng nghĩa với cơ hội**. Phường Kinh Bắc (lõi đô thị cũ) có khoảng 2.100 dân trên một cửa hàng tiện lợi, tức đã gần bão hòa. Phường Phương Liễu có mật độ cao nhất cohort và nhiều cơ sở công nghiệp, với khoảng 3.700 dân trên một cửa hàng. Phương Liễu xếp hạng 1 với độ bền 100% qua 400 bộ trọng số ngẫu nhiên.

Hệ thống là công cụ *sàng lọc nơi cần khảo sát*, không dự báo doanh thu.

---

## 1. Đặt vấn đề

### 1.1 Bài toán kinh doanh
Một chuỗi cửa hàng tiện lợi cần quyết định **khảo sát mặt bằng ở đâu trước**. Nếu khảo sát dàn trải trên 99 đơn vị thì tốn kém. Nếu chỉ chọn nơi đông dân thì dễ rơi vào thị trường bão hòa. Hệ thống cần trả lời ba câu hỏi:
1. **Cầu** ở đâu lớn? (dân cư, lao động công nghiệp)
2. **Cung hiện hữu** đã đáp ứng đến đâu? (đối thủ trên 10.000 dân)
3. **Chi phí tiếp cận** ra sao? (mạng đường, hoạt động doanh nghiệp)

### 1.2 Vì sao chọn Bắc Ninh và mốc 20/09/2026
- Bắc Ninh mới (hợp nhất Bắc Ninh và Bắc Giang từ 01/07/2025) là **một trong những trung tâm công nghiệp điện tử lớn nhất cả nước**. Dữ liệu của release có Samsung, Canon, Foxconn, Goertek, Amkor… Thị trường bán lẻ ở đây phân hóa mạnh giữa lõi đô thị, vành đai KCN và vùng nông thôn, miền núi. Đây là bối cảnh lý tưởng để minh họa phân tích vị trí.
- **20/09/2026** là ngày Thành phố Bắc Ninh trực thuộc Trung ương được thành lập (NQ 39/2026/QH16). Đồng thời 12 xã được thành lập thành phường theo NQ 388/NQ-UBTVQH16. Kết quả là cơ cấu **45 phường + 54 xã = 99**. Mọi dữ liệu được quy về mốc này, ghi trong `admin_version` của từng bản ghi.

### 1.3 Câu hỏi nghiên cứu
- Hệ thống cho phép so sánh cầu, cạnh tranh và kết nối giữa các xã/phường như thế nào?
- Có thể xếp hạng vùng ưu tiên khảo sát một cách minh bạch và bền vững trước giả định chủ quan không?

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
| Ánh xạ lịch sử | NQ 1658/NQ-UBTVQH15 | 16/06/2025 | 314 đơn vị cũ → 99 | dùng cho tìm kiếm tên cũ |
| Đường | OSM | 16/12/2026 | 195.283 đoạn, 29.554 km | 3,2% có tên; 7 nhóm |
| POI | OSM | 16/12/2026 | 4.069 (93 trùng) | 88,9% có tên; độ phủ **không đều** |
| Doanh nghiệp | OSM (nhà máy, văn phòng có tên pháp nhân) | 16/12/2026 | 250 site / 242 pháp nhân | ngành suy luận 71,6%; chưa có mã số thuế |
| KCN/CCN | OSM | 16/12/2026 | 38 | polygon có tên |

### 3.2 Ánh xạ dữ liệu lịch sử sang 54 xã, 45 phường
1. Danh mục 2025 (99 đơn vị sau NQ 1658) được lấy theo mã. Áp dụng **NQ 388**: 12 xã (Yên Phong, Tiên Du, Chi Lăng, Phù Lãng, Lương Tài, Gia Bình, Nhân Thắng, Hiệp Hòa, Bố Hạ, Lạng Giang, Kép, Lục Nam) đổi `ward_type` sang phường. **Mã và ranh giới giữ nguyên**, nên dân số và diện tích kế thừa trực tiếp mà không phải tách gộp. Kết quả: 45 phường, 54 xã. Trường `type_2025` và `converted_by_nq388` lưu vết thay đổi.
2. Ranh giới OSM được nối theo tên đã chuẩn hóa: bỏ tiền tố “phường/xã” trước khi bỏ dấu, nhằm không cắt nhầm tên thật như “Phương Liễu”. Kết quả khớp 99/99 và không có reject.
3. 314 đơn vị cũ được ánh xạ theo NQ 1658. Ví dụ, người dùng tìm “thị trấn Lim” sẽ được dẫn tới Phường Tiên Du.
4. Diện tích dùng làm mẫu số là **diện tích chính thức** theo CV 2896. Diện tích hình học chỉ dùng để đối chiếu.

## 4. Kiến trúc hệ thống

```
data/raw ──ETL (Python, pyosmium, shapely/GEOS, pyproj)──► release bất biến (GeoJSON/CSV + manifest SHA-256)
                                                              │
                                    FastAPI /api/v1 (21 endpoint, OpenAPI) – tính toán không gian phía server
                                                              │
                       React + TypeScript · MapAdapter (WeMap SDK / GL) · ECharts · Zustand (một bộ lọc chung)
```

- **WeMap SDK:** bản đồ được dựng bằng **WeMap GL JS** (gói `wemap-gl-js` của FIMO – ĐH Công nghệ, ĐHQGHN): `new wemapgl.Map({ accessToken, style })`. Sáu lớp nghiệp vụ được thêm vào bản đồ WeMap dưới dạng nguồn GeoJSON và style layer (`addSource`, `addLayer`); tô chọn bằng `setFeatureState`; popup, cluster và điều khiển đều của SDK. Mọi lời gọi đi qua giao diện `MapAdapter`. Nếu token bị từ chối hoặc mất mạng, hệ thống tự chuyển sang nền dự phòng (MapLibre + CARTO) và ghi rõ lý do trên bản đồ. Xem `docs/sdk/sdk-spike.md`.
- **PostGIS:** thiết kế lược đồ theo TECH §4 nằm ở `db/schema.sql`. Bản demo dùng **engine trong bộ nhớ cùng lõi GEOS** với PostGIS, xem ADR-001:
  - STRtree đóng vai chỉ mục GiST;
  - khoảng cách geodesic WGS84 thay cho `geography`;
  - phép `covers` tương đương `ST_Covers`.

  Kết quả tương đương được kiểm bằng test brute-force. Lý do chọn cách này: chạy được bằng một lệnh trên mọi máy chấm (gate G4).
- **Nhất quán số liệu:** KPI, choropleth, biểu đồ và bảng đều gọi cùng một API với cùng bộ lọc. Test tự động khẳng định tổng KPI = Σ theo xã = số đối tượng trên lớp bản đồ.
- **Missing ≠ 0:** thiếu mẫu số trả `null`, giao diện hiển thị *N/A* với màu xám.

## 5. Sáu lớp dữ liệu và xử lý

| Lớp | Xử lý chính |
|---|---|
| Địa giới TP | Hợp ranh 99 đơn vị; dùng để clip mọi lớp |
| Xã/phường | Nối mã ↔ ranh ↔ dân số ↔ alias; kiểm tra gap/overlap |
| Đường | Clip theo TP; phân 7 nhóm (cao tốc → lối đi; ngõ/ngách = alley); cắt theo xã tuần tự theo mã nên **không đếm đôi** (Σ theo xã / tổng = 1,0000); tải theo bbox + zoom, tối đa 25.000 đoạn mỗi khung |
| POI | 7 nhóm (mua sắm, ăn uống, tài chính, giáo dục, y tế, giao thông, công cộng); tập “tiện lợi & bán lẻ thiết yếu” làm đối thủ; gắn cờ trùng khi cùng tên và nhóm trong 30 m |
| Dân số | Liên kết bằng mã; choropleth số dân và mật độ; không tạo điểm cư dân giả |
| Doanh nghiệp | Nhận diện theo tên pháp nhân; suy luận 12 ngành bằng từ khóa (gợi ý VSIC); gộp node và polygon trong 300 m; gắn độ chính xác tọa độ (parcel/street/area). Tọa độ cấp *area* không dùng trong bán kính |
| KCN/CCN (mở rộng) | Polygon có tên; diện tích ha; danh sách xã giao cắt |

Pipeline gồm 5 bước, mỗi bước có log và reject, xem `docs/data/pipeline.md`. Chạy lại toàn bộ từ dữ liệu thô cho **12/12 file trùng checksum SHA-256** (`data/qa/reproducibility.txt`).

## 6. Chức năng

| Nhóm | Chức năng |
|---|---|
| Bản đồ | Bật/tắt 6 lớp + KCN; choropleth (mật độ, dân số, cửa hàng/10k dân, mật độ đường, điểm cơ hội); popup; highlight; chú giải; xuất PNG |
| Tìm kiếm & lọc | Tìm không dấu theo tên mới/cũ, POI, doanh nghiệp; lọc loại đơn vị, nhóm POI, ngành, xã |
| Dashboard | KPI (dân, mật độ, POI, cơ sở DN, km đường); top xã; so sánh phường/xã; cơ cấu ngành |
| So sánh 2–5 vùng | Small multiples; ô tốt nhất theo hướng chỉ số; nhận định tự động |
| Bán kính | 0,5–5 km, 2 vị trí A/B; đối thủ, POI, DN, đường chính gần nhất, cờ vượt ranh, dân ước tính (gắn nhãn) |
| Cơ hội | Top 5, đóng góp từng thành phần, 4 kịch bản trọng số, ▲▼ đổi hạng, độ bền, dư địa so với trung vị, ma trận chiến lược, độ tin cậy dữ liệu |
| Minh bạch | Ngăn “Nguồn & PP”; xuất CSV kèm `release_id`, `admin_version`, nguồn; kịch bản demo dẫn dắt 7 bước |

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
- Kinh Bắc là thị trường đã chín: cửa hàng dày nhất, mỗi cửa hàng chỉ còn khoảng 2.100 dân.
- Phương Liễu có cầu lớn hơn (mật độ và hoạt động công nghiệp cao nhất), nhưng cung mới bằng 57% Kinh Bắc trên mỗi 10.000 dân, tức **cầu đi trước cung**.
- Lương Tài có cung thấp nhất, nhưng cầu nhỏ và phân tán, kết nối kém.

### 7.3 Khảo sát hai vị trí ứng viên

| | A – trung tâm Kinh Bắc | B – Phương Liễu |
|---|--:|--:|
| Đối thủ trực tiếp trong 1 km / 2 km | 22 / 53 | 7 / 19 |
| POI trong 1 km | 507 | 109 |
| Cơ sở DN trong 1 km | 23 | 7 |
| Đường chính gần nhất | 69 m | 298 m |
| Dân ước tính 1 km / 2 km (phân bổ theo diện tích) | ~12.600 / ~49.900 | ~15.900 / ~54.300 |
| Dân ước tính / 1 đối thủ (1 km) | ~570 | ~2.270 |

- A có lợi thế mặt tiền và lưu lượng nhưng chịu cạnh tranh gấp khoảng 4 lần.
- Thứ tự hai vị trí **không đổi khi tăng bán kính từ 1 lên 2 km**, nên kết luận ổn định theo quy mô vùng phục vụ.

### 7.4 Chỉ số cơ hội

**Cohort.** 13 vùng được chấm. Điều kiện vào cohort:
- dân số đã xác minh, có diện tích và đường;
- ít nhất 10 POI;
- ít nhất 2 POI thương mại trên 10.000 dân.

Bước lọc này là **quyết định phương pháp quan trọng**. Ở 86 vùng còn lại, bản đồ mở gần như không có POI thương mại. Nếu đưa chúng vào, “0 đối thủ” (thực chất là thiếu dữ liệu) sẽ bị hiểu là “không có cạnh tranh”, và vùng thiếu dữ liệu sẽ bị đẩy lên đầu bảng. Ở phiên bản thử nghiệm với cohort 51 vùng, đúng hiện tượng này đã xảy ra và đã được loại bỏ.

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
| Gần lao động công nghiệp (0,3/0,2/0,15/0,35) | Phương Liễu, Kinh Bắc, Võ Cường, Vũ Ninh, Phù Khê |
| **Tránh cạnh tranh** (0,25/0,5/0,15/0,1) | Phương Liễu, Vũ Ninh, **Phù Khê, Việt Yên, Lương Tài** |

### 7.5 Kết luận thực nghiệm và giả thuyết

**Kết luận thực nghiệm** (trên dữ liệu release):
1. Phương Liễu đứng đầu ở **cả 4 kịch bản** và có độ bền 100%. Đây là ứng viên khảo sát số 1.
2. Vũ Ninh ở top 5 trong mọi kịch bản; độ bền 100% ở kịch bản cơ sở.
3. Kinh Bắc và Từ Sơn có dư địa âm lớn nhất: thị trường bão hòa so với trung vị cohort.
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
| Kiểm thử backend (pytest) | **28/28 đạt**: công thức, null, nhất quán KPI–bản đồ, radius khớp brute-force geodesic, chấm điểm, alias, phân trang, CSV injection |
| Kiểm thử E2E (Playwright, Chrome thật) | **7/7 đạt** (TC01–TC11) |
| Hiệu năng (i7-11800H, 16 luồng, localhost, 100 request × 5 luồng) | p95: tổng quan 10 ms; thống kê xã 28 ms; lớp xã 65 ms; POI 107 ms; đường z13 189 ms; bán kính 1 km 36 ms; 5 km kèm dân số 58 ms; chấm điểm 33 ms; tìm kiếm 147 ms. Tất cả < ngưỡng 500 ms. Bản đồ sẵn sàng khoảng 4,5 s |
| Tái lập | Chạy lại pipeline: 12/12 file trùng SHA-256; ETL khoảng 2,5 phút |
| Thiết bị, phiên bản | Linux 7.0, Python 3.13, Node 22, Chrome; FastAPI, shapely 2, React 19, MapLibre GL 6, ECharts 6 |

Ma trận đầy đủ: `docs/testing/test_matrix.md`; số đo gốc: `docs/testing/performance.json`.

## 9. Hạn chế
1. **Độ phủ POI và doanh nghiệp OSM không đều.** Đã kiểm soát bằng cohort và nhãn độ tin cậy, nhưng không khử được hoàn toàn. Chưa đối soát mã số thuế và đăng ký kinh doanh.
2. **Dân số** là quy mô 2025 trong hồ sơ sắp xếp ĐVHC, trích qua nguồn thứ cấp. Đây không phải dân số trung bình thống kê, cũng không chia được theo độ tuổi hay thu nhập.
3. **Bán kính đường chim bay**; dân trong bán kính là ước tính phân bổ đều theo diện tích.
4. **Trọng số** là giả định chuyên gia. Độ bền giảm rủi ro chủ quan nhưng không thay thế được hiệu chỉnh bằng doanh thu thật.
5. **Chưa spot-check thực địa**: mẫu 30 bản ghi đã chuẩn bị nhưng chưa có kết quả, và báo cáo không ghi tỉ lệ đúng khi chưa đo.
6. **WeMap**: đã tích hợp WeMap GL JS nhưng cần access token do FIMO cấp (không có trang tự đăng ký); khi chưa có token, bản demo chạy nền dự phòng có nhãn. Engine trong bộ nhớ phù hợp quy mô một thành phố; dữ liệu cấp quốc gia sẽ cần PostGIS kèm vector tile.

## 10. Hướng phát triển
- Isochrone theo mạng đường (đã có 195 nghìn đoạn) thay cho bán kính tròn.
- Mô hình Huff (xác suất khách chọn cửa hàng theo khoảng cách và quy mô) để ước lượng thị phần.
- Bổ sung dữ liệu sức mua (thu nhập, lao động KCN theo ca) và dân số theo lưới.
- Hiệu chỉnh trọng số bằng doanh thu cửa hàng thực (hồi quy hoặc AHP); kiểm định chéo.
- Chuyển sang PostGIS + MVT khi mở rộng sang nhiều tỉnh.

## 11. Kết luận
Hệ thống đã biến dữ liệu GIS mở thành **một quyết định kinh doanh giải thích được**: khảo sát ở đâu, vì sao, với chiến lược gì, và quyết định ấy bền đến mức nào khi giả định thay đổi. Hệ thống đáp ứng toàn bộ yêu cầu MUST của SRS:
- 99 đơn vị đúng mốc;
- 6 lớp dữ liệu;
- thống kê nhất quán;
- ba bài toán kinh tế;
- nguồn, QA và khả năng tái lập.

Mọi hạn chế về dữ liệu đều được công bố ngay trên giao diện.

## Tài liệu tham khảo
1. Quốc hội (2026). Nghị quyết 39/2026/QH16 thành lập thành phố Bắc Ninh trực thuộc Trung ương. Công báo Chính phủ.
2. Ủy ban Thường vụ Quốc hội (2026). Nghị quyết 388/NQ-UBTVQH16 thành lập 12 phường thuộc tỉnh Bắc Ninh. Đưa tin: Báo Tin tức – TTXVN, 17/08/2026, https://baotintuc.vn/thoi-su/thanh-lap-12-phuong-thuoc-tinh-bac-ninh-20260817201704199.htm
3. Ủy ban Thường vụ Quốc hội (2025). Nghị quyết 1658/NQ-UBTVQH15 sắp xếp các ĐVHC cấp xã của tỉnh Bắc Ninh. https://thuvienphapluat.vn/van-ban/Bo-may-hanh-chinh/Nghi-quyet-1658-NQ-UBTVQH15-2025-sap-xep-cac-don-vi-hanh-chinh-cap-xa-cua-tinh-Bac-Ninh-660530.aspx ; https://luatvietnam.vn/hanh-chinh/nghi-quyet-1658-nq-ubtvqh15-2025-sap-xep-don-vi-hanh-chinh-cap-xa-tinh-bac-ninh-403014-d1.html
4. Bộ Nội vụ (2025). Công văn 2896/BNV-CQĐP ngày 27/05/2025, qua: Wikipedia tiếng Việt, “Danh sách đơn vị hành chính thuộc thành phố Bắc Ninh”, phiên bản 75883113.
5. VietnamPlus (2026). Bắc Ninh hoàn thiện mô hình 99 đơn vị hành chính cấp xã. https://www.vietnamplus.vn/bac-ninh-hoan-thien-mo-hinh-99-don-vi-hanh-chinh-cap-xa-post1130745.vnp
6. provinces.open-api.vn – Danh mục mã ĐVHC Việt Nam, API v2, tỉnh 24. Truy cập 18/12/2026.
7. OpenStreetMap contributors (2026). Bản trích Việt Nam, Geofabrik, 16/12/2026. ODbL 1.0.
8. Christaller, W. (1933). *Die zentralen Orte in Süddeutschland*. Jena: Fischer.
9. Huff, D. L. (1964). Defining and estimating a trading area. *Journal of Marketing*, 28(3), 34–38.
10. Malczewski, J. (1999). *GIS and Multicriteria Decision Analysis*. New York: Wiley.
11. Porter, M. E. (1985). *Competitive Advantage*. New York: Free Press.

---

## Phụ lục A – Tự đánh giá theo SRS §14 (thang nội bộ do nhóm đề xuất)

| Hạng mục | Tối đa | Tự chấm | Bằng chứng | Còn thiếu |
|---|--:|--:|---|---|
| Đúng đề, địa giới | 15 | 14 | 99/54/45, mốc 20/09/2026, 6 lớp + KCN, MapAdapter WeMap | chụp minh chứng với token WeMap thật |
| Dữ liệu, nguồn | 15 | 13 | sources.csv, manifest, QA, tái lập 12/12 checksum | spot-check thực địa; dân số nguồn thứ cấp; DN chưa có MST |
| Chức năng GIS | 15 | 15 | 6 lớp, tìm (tên cũ, không dấu), lọc, popup, choropleth, nhất quán có test | – |
| Nghiên cứu thị trường | 30 | 29 | so sánh, bán kính A/B, top 5 + giải thích, kịch bản, độ bền, ma trận chiến lược | – |
| Kỹ thuật, UX | 15 | 14 | p95 < 200 ms, lỗi chuẩn hóa, 409/413/422, responsive, 28 + 7 test | Docker chưa chạy thử trên máy có Docker |
| Báo cáo, demo | 10 | 9 | kịch bản dẫn dắt 7 bước, Q&A, ảnh minh chứng | quay video 3–5 phút, slide |
| **Tổng** | **100** | **94** | | hoàn thành 3 mục “còn thiếu” → 96–97 |

## Phụ lục B – Ảnh minh chứng
`docs/testing/evidence/`: tổng quan 6 lớp (01), so sánh (02), bán kính (03), cơ hội (04–06), 7 bước demo (demo_1…7), mobile, tìm kiếm tên cũ.
