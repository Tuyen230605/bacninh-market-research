# Bảo vệ trong 6 phút · Khảo sát mặt bằng bán lẻ Bắc Ninh

Chạy `scripts/run_demo.sh`, mở [ứng dụng](http://127.0.0.1:8000). Mở đầu bằng **Hành trình**, sau đó vào **Phân tích → Trình chiếu** để đi hết bảy bước. Các nút tròn chuyển thẳng đến từng bước, phím ← → chuyển tuần tự. Dấu trừ thu gọn lời dẫn. Nếu cần trở lại ban đầu, bấm nút mũi tên quay ngược **Đặt lại**.

### Chạy thử trước giờ trình bày

[Xem video đi qua cả bốn màn hình](../testing/evidence/hanh-trinh/hanh-trinh.mp4). Trong **Trình chiếu**, chọn **Tự chạy** để xem nhanh, mỗi bước kéo dài 9 giây và bước cuối dừng ở bảng nguồn. Thanh sáng biểu thị thời gian của bước đang phát. Có thể nhấn **Tạm dừng**, xem số liệu rồi tiếp tục. Khi quay lại tab trình duyệt, tiến độ tiếp tục từ chỗ dừng. Các mốc phút trong lời dẫn dành cho buổi bảo vệ thủ công.

Để giới thiệu liên kết giữa biểu đồ và bản đồ, rê chuột qua hai hàng đầu bảng xếp hạng hoặc dùng phím Tab. Chọn **Bước 4**, đổi bán kính từ 1 km lên 2 km và đối chiếu số POI. Hai vệt quét chỉ minh họa vùng khảo sát được API tính từ tọa độ A/B. Dữ liệu OSM có ngày chụp cố định. PNG xuất từ lớp bản đồ gốc, không kèm hiệu ứng trang trí.

### Mở đầu bằng Hành trình trong 90 giây

1. **Sáu lớp.** Rê chuột từ trên xuống để từng lớp sáng lên. Dừng ở **Dân số**: 3,94 triệu người, cứ 10 người có 6 người ở phường.
2. **Dân số.** Bấm vào lớp đó. Trên cùng một km², phường Bắc Giang có 5.612 người, xã Biên Sơn có 57. Nói rõ hình người là ký hiệu, đứng ngẫu nhiên trong địa bàn.
3. **Đường, Điểm quan tâm, Công ty.** Phím → chuyển điểm dừng. Ở **Điểm quan tâm** bấm một nhóm để lọc ghim. Ở **Công ty** rê qua từng ngành để khối cùng ngành sáng lên.
4. **Mạnh, yếu.** Đọc đúng một câu: 28,7% đất giữ 83,3% công ty trong mẫu. Chỉ vào 66 ô trống để nhắc rằng thiếu dữ liệu chưa phải là ít cạnh tranh.
5. **Cơ hội.** Kéo thanh trọng số. Phương Liễu vẫn đứng đầu ở cả bốn cách tính có sẵn. Bấm **Mở bảng phân tích** để sang phần chi tiết với đúng trọng số vừa kéo.

### Minh họa dashboard trong 30 giây

Trước khi bắt đầu trình chiếu, trong **Phân tích** mở **Dashboard**, chọn thẻ **Công ty (mẫu)**. Nêu câu hỏi “Mẫu doanh nghiệp tập trung ở đâu, và liệu có thể kết luận các xã còn lại ít cạnh tranh?”

1. Đọc thanh vàng 83,3% của công ty và thanh xanh nhạt 59,5% của dân số. Các phường có tỷ trọng cơ sở trong mẫu cao hơn tỷ trọng dân số 23,8 điểm phần trăm.
2. Rê đến cột thứ tư. Đường lũy kế chạm 50% với 123 trên 246 cơ sở. Chỉ vào 66 địa bàn chưa ghi nhận cơ sở đủ điều kiện. Cần kiểm tra độ phủ dữ liệu trước khi kết luận.
3. Bấm **So sánh 3 vùng đầu** để đối chiếu Kinh Bắc, Võ Cường và Phương Liễu. Dùng **Trình chiếu** để bắt đầu kịch bản chính. [Video thao tác, giao diện ngày 21/12](../testing/evidence/dashboard/dashboard.mp4).

## 1. Phạm vi và sáu lớp · 40 giây

**Lời mở.** “Một chuỗi cửa hàng tiện lợi có hai buổi khảo sát ở Bắc Ninh. Từ dữ liệu mở, nhóm sẽ ưu tiên địa điểm nào và cần xác minh điều gì tại chỗ?”

Chỉ ranh ngoài, xã/phường, đường, POI, dân số và công ty. Lớp bổ sung là khu, cụm công nghiệp. Sau hợp nhất, phạm vi gồm cả Bắc Giang trước đây. Từ 20/09/2026 là thành phố trực thuộc Trung ương với 45 phường và 54 xã. Chỉ đúng nhãn nền đang chạy. Nếu nhãn ghi dự phòng, nêu rõ bước xác nhận WeMap còn chờ.

Để chứng minh dữ liệu chi tiết, chọn **Giao thông → Tới ngõ 215**, bản đồ bay tới ngõ 215 Thiên Đức. Chạm một đoạn đường để đọc tên và chiều dài. Tìm `Samsung Display` và chỉ vĩ độ, kinh độ gốc, nguồn OSM cùng cảnh báo độ chính xác cấp khu vực. Nhấn nút toàn cảnh trước khi chuyển bước.

## 2. Phân bố dân cư và điểm bán · 60 giây

Chọn **Dân cư**. Mật độ trong bảng dự kiến năm 2025 đạt 5.612 người/km² ở phường Bắc Giang và 5.535 ở Phương Liễu. Các phường chiếm 59,5% dân số trong bảng và 205/246 địa điểm doanh nghiệp đủ chính xác trong mẫu.

Chọn **Tất cả**, lọc Mua sắm và so số POI ở hai cột. Xóa lọc. Điểm bán tập trung trong dữ liệu có thể phản ánh cả mật độ đô thị lẫn mức độ đóng góp OSM. Tìm `thi tran lim` để cho thấy tên cũ dẫn đến Tiên Du.

## 3. So sánh ba phường · 60 giây

| Chỉ số | Kinh Bắc | Phương Liễu | Lương Tài |
|---|---:|---:|---:|
| Dân số trong bảng | 88.064 | 74.000 | 32.955 |
| Người/km² | 4.434 | 5.535 | 1.335 |
| Điểm bán mục tiêu | 42 | 20 | 2 |
| Điểm bán/10.000 dân | 4,77 | 2,70 | 0,61 |
| Km đường/km² | 23,72 | 19,33 | 8,62 |
| Cơ sở DN/km² | 2,115 | 2,319 | 0,041 |

“Phương Liễu có mật độ dân cao nhất trong ba vùng, trong khi tỷ lệ điểm bán ghi nhận chỉ bằng khoảng 57% Kinh Bắc. Chúng tôi muốn kiểm tra giả thuyết còn nhu cầu chưa được phục vụ. Lương Tài cũng ít điểm bán, nhưng số dân phân bố thưa hơn.”

## 4. Đặt hai điểm A/B · 60 giây

| Chỉ số | A · Kinh Bắc | B · Phương Liễu |
|---|---:|---:|
| POI trong 1 km | 507 | 109 |
| Cửa hàng mục tiêu trong 1 km | 22 | 7 |
| Cơ sở DN trong 1 km | 23 | 7 |
| Đường chính gần nhất | 69 m · Hai Bà Trưng | 298 m · Trần Hưng Đạo |
| Dân ước tính trong 1 km | 12.630 | 15.870 |
| Đối thủ trong 2 km | 53 | 19 |
| Dân ước tính trong 2 km | 49.880 | 54.290 |

Bấm 2 km. “B vẫn có ít đối thủ ghi nhận hơn. A gần đường chính hơn. Vòng tròn dùng khoảng cách đường chim bay. Dân trong vòng dựa trên giả định phân bố đều trong mỗi xã, sai số có thể lớn quanh nhà xưởng.”

## 5. Vì sao chọn Phương Liễu · 40 giây

Bấm dòng hạng 1 và mở phần giải thích. Mật độ dân chiếm 40% trọng số, ít cạnh tranh 30%, mật độ đường 20%, cơ sở DN 10%. Giải thích việc chuẩn hóa từng chỉ báo trên cùng 13 vùng. 86 vùng còn lại có dữ liệu chưa đủ theo quy tắc đã chọn. Đếm thiếu đối thủ có thể dẫn đến xếp hạng sai.

Phương Liễu 80,4 điểm đứng đầu, tiếp đến Võ Cường 65,5, Vũ Ninh 64,7, Kinh Bắc 64,2, Phù Khê 58,1. Số điểm bán ghi nhận ở Phương Liễu cao hơn mức quy đổi theo trung vị khoảng 8,4. Tìm hiểu khả năng khác biệt về giờ mở cửa và đồ ăn theo ca.

## 6. Thay giả định · 40 giây

Chọn **Tránh cạnh tranh**. Với trọng số cạnh tranh 50%, Phương Liễu còn 72,6 điểm nhưng vẫn đứng đầu. Phù Khê, Việt Yên và Lương Tài lần lượt đứng thứ ba, tư và năm. Dòng “bền” dưới mỗi điểm cho biết tỷ lệ lọt nhóm năm vùng đầu qua 400 bộ trọng số. Chỉ số này không đo xác suất cửa hàng có lãi.

## 7. Kết luận và giới hạn · 60 giây

Bấm nút quyển sách **Nguồn và phương pháp** nếu bảng nguồn chưa mở. “Chúng tôi đề xuất dành buổi đầu để đếm đối thủ và khách theo ca ở Phương Liễu. Buổi hai khảo sát Kinh Bắc để có điểm đối chứng về giao thông, mặt tiền và giá thuê.”

Chỉ ra hai mốc dân số. Tổng 99 dòng dự kiến là 3.941.342. Nghị quyết 202/2025/QH15 công bố 3.619.433 người tại thời điểm hợp nhất. Chênh lệch 321.909 người chưa được giải thích. Mở danh mục văn bản trong bảng nguồn. Đóng bằng Esc.

## Câu hỏi phản biện

| Câu hỏi | Cách trả lời có bằng chứng |
|---|---|
| Đã có đủ công ty chưa? | 250 địa điểm với 242 mã nội bộ. Có 246 điểm tại 33 đơn vị đủ chính xác để phân tích. Chưa xác minh mã số thuế. Bốn điểm cấp khu vực vẫn tìm được. |
| Hình người trên bản đồ có phải nơi ở thật không? | Không. Đó là ký hiệu mật độ, số hình bằng dân số trong bảng chia cho số ghi ở chú giải. Vị trí chọn ngẫu nhiên trong ranh địa bàn và không dùng trong phép tính nào. |
| Có 89.731 ngõ thật không? | Đó là nhóm phân loại chung gồm cả đường dịch vụ và phố đi bộ. Chỉ 2.048 đoạn trong nhóm có tên bắt đầu bằng Ngõ, Ngách, Hẻm hoặc Kiệt. |
| Vì sao có nơi không chấm điểm? | Cần dân số, diện tích, đường, ít nhất 10 POI và ít nhất 2 POI thương mại/10.000 dân. Thiếu dữ liệu có thể làm cạnh tranh trông thấp hơn thực tế. |
| Thế mạnh kinh tế nào gợi ý bài toán? | Công nghiệp và xây dựng đóng góp 8,52 điểm phần trăm vào mức tăng GRDP ước tính 10,27% năm 2025. Đây là lý do khảo sát theo ca. Chưa đo số lao động theo từng nhà máy. |
| Dữ liệu sai khác ở đâu? | Xem Vân Sơn, Kiên Lao, Nam Dương và Chũ. Có cảnh báo khi diện tích bảng lệch trên 10% so với hình học. Cả bốn đều nằm ngoài tập xếp hạng. |
| Nếu mất mạng? | API và sáu lớp chạy từ máy. Khi nền trực tuyến không tải được lúc khởi tạo, MapLibre chuyển sang nền trống. Có [ảnh minh chứng](../testing/evidence/audit/). |

Xem [báo cáo audit](../01-AUDIT.md) để tra từng nguồn và giới hạn.
