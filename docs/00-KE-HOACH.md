# Đọc trước khi audit · Market Research Bắc Ninh

Mục tiêu của buổi bảo vệ là cho giảng viên tự kiểm tra được sáu lớp trên cùng một bản đồ, rồi dùng chúng để trả lời câu hỏi “Nên đi khảo sát mặt bằng ở đâu trước, vì sao?”. Đề trong ảnh là căn cứ nghiệm thu. Các tính năng phân tích là phần mở rộng tự chọn.

## Trình tự thực hiện

1. **Chốt phạm vi.** Đối chiếu Bắc Ninh trong 34 đơn vị cấp tỉnh với văn bản sau sắp xếp. Phân biệt mốc địa giới, thời điểm thống kê dân số, ngày trích xuất OSM và ngày đóng gói. Ghi riêng các thông tin chưa xác minh.
2. **Kiểm kê bản phát hành.** Giữ nguyên dữ liệu đã công bố. Kiểm tra mã, phép nối, tọa độ, quan hệ không gian, bản ghi trùng, độ phủ theo xã và khả năng truy nguồn. So sánh số liệu trong file, API, giao diện và báo cáo.
3. **Đi thử như người chấm bài.** Từ toàn cảnh bật tắt từng lớp, tìm một xã không dấu, chọn đối tượng để xem thuộc tính, phóng tới ngõ, đọc dân số và lấy tọa độ doanh nghiệp. Chạy cả khi chưa có token. Tách bằng chứng chạy WeMap thật thành mục riêng.
4. **Thiết kế và sửa.** Giữ React, Zustand, MapAdapter, ECharts và FastAPI. Ưu tiên bản đồ, khả năng đọc dữ liệu và lỗi làm sai kết quả. Thêm bố cục co giãn, chuyển cảnh khi đổi chế độ, phản hồi tải/lỗi và hỗ trợ giảm chuyển động. Giữ các luồng so sánh, bán kính, xếp hạng và trình chiếu.
5. **Kiểm chứng lại.** Chạy kiểm thử API, build và E2E. Kiểm tra màn hình laptop và điện thoại, lưu bằng chứng, ghi rõ phần còn chờ và thứ tự xử lý trong báo cáo audit.

## Kiểm tra chuyển động trước buổi bảo vệ

- Tải lại trang và chờ số đếm dừng. Đối chiếu dân số với bảng số liệu, thử đổi nhóm POI trong lúc bộ đếm đang chạy.
- Đổi nhanh **Dân cư → Kinh doanh → Giao thông**. Kiểm tra lớp cuối cùng khớp công tắc, không còn ảnh chồng khi kéo bản đồ. Thử rê chuột và dùng phím Tab trên bảng xếp hạng.
- Mở **Dashboard** rồi đổi giữa dân số, POI, cơ sở doanh nghiệp và đường. Đối chiếu tỷ trọng với tổng của thành phố, kiểm tra đường lũy kế vẫn có cùng mẫu số khi chuyển Top 10 sang Top 5. Thử chọn ô địa bàn và **So sánh 3 vùng đầu**.
- Vào **Khảo sát vị trí → Ứng viên mẫu**, thử 1 km và 2 km. Kiểm tra vòng quét đúng tâm, không tràn khỏi vùng phân tích. Đổi kịch bản chấm điểm để theo dõi vị trí từng hàng.
- Thử **Trình chiếu → Tự chạy**, tạm dừng và chuyển bước bằng phím. Tắt chuyển động từ thanh đầu trang rồi thử lại các chức năng và xuất PNG.

## Phiếu nghiệm thu dự kiến

| Tiêu chí trong đề | Thao tác kiểm tra | Bằng chứng cần có |
|---|---|---|
| Một trong 34 đơn vị cấp tỉnh | Xác định Bắc Ninh, kiểm tra tên và mốc hành chính | Văn bản, mã, diện tích và phạm vi dữ liệu |
| Địa giới | Bật ranh, trở lại toàn cảnh | Hình học hợp lệ, ranh rõ |
| Xã/phường | Tìm theo tên, chọn trên bản đồ | Danh mục mã duy nhất, khớp polygon |
| Đường phố, ngõ ngách | Phóng to, kiểm tra phân cấp và tên nếu có | Số đoạn theo nhóm và hạn chế phân loại |
| POI | Lọc nhóm, mở cụm và một điểm | Vị trí, tên, nhóm, nguồn, mức phủ |
| Dân số | Tô màu theo xã, đối chiếu giá trị và năm | Mỗi mã có một giá trị, tổng kiểm tra và nguồn |
| Công ty | Tìm tên, mở điểm và đọc tọa độ | Khớp mã công ty, vị trí, độ tin cậy |
| WeMap SDK | Xác minh engine, thao tác sáu lớp, thử token lỗi | Ảnh chạy token thật và luồng dự phòng có nhãn |

## Thứ tự ưu tiên và hướng phát triển

- **Trước khi nộp** xử lý sai số, lớp khó truy cập, thao tác di động và tên nguồn dễ gây nhầm. Khi có khóa WeMap, build lại và kiểm tra trên đúng máy trình chiếu. Không đưa khóa vào Git.
- **Để thuyết trình** dùng một hành trình từ bản đồ đến hai địa điểm cần khảo sát. Công bố giả định của điểm cơ hội, mức thiếu dữ liệu và lý do cần đi thực địa.
- **Sau bảo vệ** đối soát mẫu doanh nghiệp với nguồn có phép sử dụng, bổ sung dữ liệu dân số gốc, theo dõi biến động theo kỳ và đánh giá điểm cơ hội bằng kết quả khảo sát. Chỉ chuyển sang PostGIS và vector tiles khi đo được nhu cầu mở rộng.

Kết quả thực hiện được ghi riêng trong [báo cáo audit](01-AUDIT.md). Mỗi kết luận cần có phép kiểm hoặc nguồn đối chiếu. Không tự quy đổi thành điểm số khi đề chưa có trọng số.
