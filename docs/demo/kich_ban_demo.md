# Kịch bản demo 5–6 phút + chuẩn bị phản biện

> Chạy `scripts/run_demo.sh` → mở http://127.0.0.1:8000 → bấm **▶ Kịch bản demo**. Mỗi bước tự đặt trạng thái; người nói chỉ cần kể chuyện. Số liệu dưới đây là số **live của release `bn-2026-12-18`** tại 18/12/2026 (để người nói thuộc), không cài sẵn trong app.
> Màn hình ≥ 1366 px; trình duyệt Chrome; đã mở app 1 lần trước để “làm nóng”.

## Thông điệp xuyên suốt (nói ở đầu và cuối)

**“Đông dân chưa chắc là cơ hội. Cơ hội là nơi cầu lớn mà cung chưa theo kịp – và quyết định phải bền khi thay đổi giả định.”**

Ba lớp lập luận kinh tế mà mọi bước demo phục vụ:
1. **Cầu** (demand) – mật độ dân, dân trong vùng phục vụ (catchment).
2. **Cung hiện hữu / cạnh tranh** (supply) – số cửa hàng tiện lợi /10.000 dân, *dân trên 1 cửa hàng* → độ bão hòa.
3. **Chi phí tiếp cận & sức mua gián tiếp** – mật độ đường (logistics, lưu lượng), cơ sở doanh nghiệp (lao động, chi tiêu ban ngày).

---

## Bước 1 · 0:00–0:40 — Bài toán & 6 lớp
- “Một chuỗi cửa hàng tiện lợi muốn mở rộng tại **Thành phố Bắc Ninh** – đô thị trực thuộc TƯ từ **20/09/2026**, 99 đơn vị, gần **3,94 triệu dân** trên **4.778 km²**. Câu hỏi: *nên đi khảo sát mặt bằng ở đâu trước?*”
- Bật lần lượt 6 lớp (cột trái có số lượng): 99 xã/phường, **29.554 km đường**, **3.976 POI**, **246 cơ sở doanh nghiệp**, dân số 99/99, **38 KCN/CCN**.
- Chỉ nhãn header: release, mốc ĐVHC, mốc dân số → “mọi con số đều truy được nguồn”.

## Bước 2 · 0:40–1:40 — Dashboard: bức tranh kinh tế không đồng đều
- Choropleth mật độ: cao nhất **Bắc Giang 5.612**, **Phương Liễu 5.535** người/km²; thấp nhất **Biên Sơn 57**, **An Lạc 62** → chênh ~**100 lần**.
- Bảng Phường vs Xã: 45 phường chiếm **29% diện tích nhưng 60% dân**, mật độ **1.709 vs 469**; cửa hàng tiện lợi **0,98 vs 0,14 /10.000 dân**; **205/246** cơ sở DN nằm ở phường.
  → *“Kinh tế đô thị – công nghiệp tập trung rất mạnh: đó là lý do chuỗi bán lẻ hiện đại mới chỉ phủ phường.”*
- Lọc “Mua sắm”: KPI, bản đồ, biểu đồ cùng đổi (một bộ lọc). Biểu đồ ngành DN: dịch vụ văn phòng, sản xuất, điện tử… → cấu trúc kinh tế công nghiệp.

## Bước 3 · 1:40–2:40 — So sánh 3 địa bàn tương phản
| | Kinh Bắc (lõi cũ) | Phương Liễu (đô thị–KCN) | Lương Tài (nông thôn) |
|---|--:|--:|--:|
| Dân | 88.064 | 74.000 | 32.955 |
| Mật độ (ng/km²) | 4.434 | **5.535** | 1.335 |
| Cửa hàng tiện lợi /10k dân | **4,77** | 2,70 | 0,61 |
| **Dân / 1 cửa hàng** | 2.097 | **3.700** | 16.478 |
| Mật độ đường (km/km²) | 23,7 | 19,3 | 8,6 |
| Cơ sở DN /km² | 2,12 | **2,32** | 0,04 |

Nói: *“Kinh Bắc đông nhất về cửa hàng – mỗi cửa hàng chỉ còn ~2.100 dân: thị trường đã chín, thậm chí bão hòa. Phương Liễu đông dân hơn, nhiều nhà máy hơn nhưng mỗi cửa hàng phục vụ ~3.700 dân – **cầu đi trước cung**. Lương Tài ít cửa hàng nhất nhưng cầu cũng nhỏ và phân tán.”*

## Bước 4 · 2:40–3:40 — Khảo sát 2 vị trí ứng viên (1 km → 2 km)
| Bán kính 1 km | A – trung tâm Kinh Bắc | B – Phương Liễu |
|---|--:|--:|
| POI | 507 | 109 |
| Đối thủ trực tiếp (tiện lợi/bán lẻ thiết yếu) | **22** | **7** |
| Cơ sở DN | 23 | 7 |
| Đường chính gần nhất | 69 m (Hai Bà Trưng) | 298 m (Trần Hưng Đạo) |
| Dân ước tính (theo tỉ lệ diện tích) | ~12.600 | ~15.900 |
| → Dân / 1 đối thủ | **~570** | **~2.270** |

Nói: *“Ở A, mỗi đối thủ chỉ chia ~570 dân trong 1 km; ở B gấp 4 lần. A có lợi thế mặt tiền đường lớn – phù hợp mô hình khác biệt (24/7, cà phê, dịch vụ); B phù hợp mở mới nhắm công nhân và khu dân cư mới.”* Bấm 2 km: A 53 đối thủ / ~49.900 dân; B 19 / ~54.300 → kết luận **không đổi theo bán kính** = kết luận bền.
Nhấn: *bán kính đường chim bay, dân số là ƯỚC TÍNH (phân bổ theo diện tích) – có nhãn trên màn hình.*

## Bước 5 · 3:40–4:20 — Top 5 cơ hội & giải thích
Công thức hiện trên màn hình: `Điểm = 100 × (0,4·Nhu cầu + 0,3·(1 − Cạnh tranh) + 0,2·Kết nối + 0,1·Hoạt động DN)`, chuẩn hóa min-max trên **cohort 13 vùng đủ dữ liệu**.

| Hạng | Vùng | Điểm | Độ bền top 5 | Chiến lược |
|--:|---|--:|--:|---|
| 1 | Phương Liễu | 80,4 | 100% | Khác biệt hóa |
| 2 | Võ Cường | 65,5 | 99% | Khác biệt hóa |
| 3 | Vũ Ninh | 64,7 | 100% | Khác biệt hóa |
| 4 | Kinh Bắc | 64,2 | 97% | Khác biệt hóa |
| 5 | Phù Khê | 58,1 | 96% | **Mở mới** (độ tin cậy dữ liệu: trung bình) |

Bấm #1 Phương Liễu: điểm mạnh nhu cầu & hoạt động DN ở mức cao nhất cohort; **dư địa so với trung vị: −8,4 cửa hàng** → *“đã có đối thủ, nên vào bằng khác biệt hóa – không phải chiến tranh giá”*. Ma trận Nhu cầu × Cạnh tranh: chỉ ra góc xanh “Mở mới” (Phù Khê, Quế Võ).

## Bước 6 · 4:20–5:00 — Đổi giả định: nhà đầu tư nhỏ
Chọn kịch bản **“Tránh cạnh tranh”** (0,25 / 0,5 / 0,15 / 0,1):
- Phương Liễu vẫn #1 (72,6) → *vùng bền nhất*.
- **Phù Khê ▲ #3, Việt Yên ▲ #4, Lương Tài ▲ #5**; Võ Cường, Kinh Bắc rơi khỏi top 5.
- *“Đúng logic kinh tế: vốn nhỏ thì không chịu nổi chi phí cạnh tranh, nên ưu tiên nơi ít đối thủ dù cầu nhỏ hơn – mô hình cửa hàng nhỏ.”*
- Cột **Độ bền**: % trong 400 bộ trọng số ngẫu nhiên mà vùng vẫn lọt top 5 → Phương Liễu, Vũ Ninh 100%; Từ Sơn (#6) chỉ 4% → *“chúng tôi không bán một bộ trọng số chủ quan.”*

## Bước 7 · 5:00–6:00 — Kết luận, hạn chế, minh chứng
- **Khuyến nghị**: chuỗi lớn → khảo sát Phương Liễu, Vũ Ninh trước (bền 100%, khác biệt hóa); nhà đầu tư nhỏ → Phù Khê (cầu khá, ít đối thủ, bền ≥ 92% ở cả hai kịch bản), Việt Yên/Lương Tài cho mô hình cửa hàng nhỏ. Kinh Bắc/Từ Sơn đã bão hòa – chỉ vào nếu có mô hình khác biệt rõ.
- **Hạn chế (nói chủ động)**: POI/DN là dữ liệu mở OSM – độ phủ không đều, nên chỉ chấm 13 vùng đủ dữ liệu và gắn nhãn độ tin cậy; dân số là quy mô 2025 trong hồ sơ sắp xếp ĐVHC; điểm là **sàng lọc khảo sát, không phải dự báo doanh thu**.
- Mở **Nguồn & PP**: sources, công thức, QA (99/99 ranh hợp lệ, gap 0, Σ đường theo xã = tổng, tái lập 12/12 checksum). Kiến trúc ETL → release bất biến → API → WebGIS.

---

## Chuẩn bị phản biện (Q&A)

| Câu hỏi có thể gặp | Trả lời ngắn (≤ 30 giây) |
|---|---|
| **Vì sao #1 lại là vùng “đông đối thủ”?** | Vì trọng số mặc định ưu tiên cầu (0,4) hơn cạnh tranh (0,3): cầu lớn + hoạt động công nghiệp bù được cạnh tranh. Hệ thống không giấu điều đó – gắn chiến lược “Khác biệt hóa”, hiện dư địa âm, và kịch bản “Tránh cạnh tranh” cho thấy lựa chọn thay thế. Đó là *trade-off*, không phải lỗi. |
| Sao không chấm cả 99 đơn vị? | 86 đơn vị có rất ít POI thương mại trên bản đồ mở → “0 cửa hàng” có thể là *thiếu dữ liệu* chứ không phải *không có cạnh tranh*. Chấm chúng sẽ đẩy vùng thiếu dữ liệu lên top – sai kinh tế. Cohort cố định theo release, quy tắc công khai trong manifest. |
| Min-max nhạy với giá trị ngoại lai? | Đúng – vì vậy cohort cố định (không chuẩn hóa lại khi lọc), và có kiểm định độ bền Dirichlet 400 lần. Top 4 bền ≥ 97%. |
| Trọng số lấy từ đâu? | Giả định chuyên gia, công khai, chỉnh được; tổng luôn = 1. Không tuyên bố là tối ưu – vì thế có 4 kịch bản và độ bền. Hướng tiếp: hiệu chỉnh bằng doanh thu cửa hàng thực (hồi quy/AHP). |
| Dân số có phải dân số thường trú? | Không – là quy mô dân số trong hồ sơ sắp xếp ĐVHC (CV 2896, 2025). UI luôn ghi loại và mốc. Khi có niên giám 2026 chỉ cần thay 1 file, release mới. |
| Dữ liệu doanh nghiệp đủ chưa? | Chưa đầy đủ – 242 pháp nhân trên OSM (có Samsung, Canon, Foxconn, Goertek, Amkor…). Dùng như chỉ báo *tương đối* về hoạt động công nghiệp (trọng số thấp nhất 0,1). Có cờ độ chính xác tọa độ; tọa độ cấp khu không dùng trong bán kính. |
| Bán kính đường chim bay có thực tế? | Là xấp xỉ vùng phục vụ đi bộ/xe máy 5–10 phút cho cửa hàng tiện lợi. Hướng nâng cấp: isochrone theo mạng đường (đã có 195 nghìn đoạn đường). |
| Dân trong bán kính tính thế nào? | Phân bổ theo tỉ lệ diện tích giao (giả định dân phân bố đều trong xã) – có nhãn ƯỚC TÍNH; chỉ dùng để so sánh A với B, không để dự báo. |
| Sao không dùng PostGIS? | Cùng lõi hình học GEOS; dữ liệu nhỏ nên engine trong bộ nhớ đủ và chạy 1 lệnh trên mọi máy (p95 < 200 ms). DDL PostGIS có sẵn (`db/schema.sql`), ADR-001 giải thích. Kết quả radius khớp 100% với kiểm tra brute-force geodesic. |
| WeMap ở đâu? | Bản đồ dựng bằng WeMap GL JS (`wemap-gl-js`, FIMO): `new wemapgl.Map({accessToken})`, 6 lớp thêm qua `addSource/addLayer`. Nhãn góc bản đồ cho biết engine đang chạy. Nếu token bị từ chối thì tự chuyển nền dự phòng và nói rõ lý do – không giả mạo. Code: `frontend/src/map/GLMapAdapter.ts`. |
| Một đoạn đường nằm trên ranh 2 xã thì sao? | Cắt theo ranh; phần trùng ranh gán cho mã nhỏ hơn → Σ độ dài theo xã / tổng = 1,0000 (có test). |
| Sao biết số liệu trên màn hình khớp nhau? | Một API tính, một bộ lọc chung; test tự động so tổng KPI = Σ từng xã = số trên lớp bản đồ. |
| Tên xã cũ tìm được không? | Có – 314 tên cũ theo NQ 1658 (vd. “thị trấn Lim” → Phường Tiên Du), không dấu cũng tìm được. |
| Ứng dụng kinh tế khác? | Cùng khung: chọn điểm ATM/ngân hàng (finance), phòng khám (health), nhà thuốc; chỉ đổi “đối thủ mục tiêu” trong tab Cơ hội. |

### Nếu sự cố khi demo
- Mất mạng: nền tự chuyển sang nền trống, 6 lớp dữ liệu vẫn chạy (dữ liệu & API cục bộ).
- App lỗi: mở `docs/testing/evidence/demo_1…7.png` (cùng release) – nói rõ là ảnh chụp.
