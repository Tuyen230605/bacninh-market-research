# Audit Market Research Bắc Ninh · 21/12/2026

[Đọc kế hoạch trước](00-KE-HOACH.md) · [Kịch bản bảo vệ](demo/kich_ban_demo.md) · [Báo cáo](report/BAO_CAO.md) · [Ma trận kiểm thử](testing/test_matrix.md)

**Kết luận.** Bản phát hành `bn-2026-12-18` có đủ sáu loại dữ liệu. Ba lớp cần thuyết minh kỹ là dân số, POI và doanh nghiệp. Hệ thống đã có nhánh tích hợp WeMap. Chưa nghiệm thu được yêu cầu chạy bằng WeMap thật khi thiếu khóa. Đề trong ảnh không có trọng số nên báo cáo chỉ đánh giá theo bằng chứng.

![Giao diện tổng quan trên Chrome](testing/evidence/dashboard/home.png)

## 1. Đối chiếu đề bài

| Dòng trong đề | Phán định | Cách tự kiểm tra và giới hạn |
|---|---|---|
| Chọn một trong 34 tỉnh, thành | Đạt về phạm vi | Mã 24, toàn địa bàn hợp nhất Bắc Ninh và Bắc Giang. Xem mục 2. |
| Địa giới cấp tỉnh | Đạt ở mức bản đồ tham khảo | Bật riêng **Địa giới TP**. Hình học OSM hợp lệ, diện tích 4.711,89 km², nhỏ hơn số công bố năm 2025 khoảng 0,14%. Cần dữ liệu đo đạc có thẩm quyền nếu dùng cho mục đích địa chính. |
| Xã/phường | Đạt về danh mục và hình học | 99/99 mã 5 ký tự, 45 phường và 54 xã. Tìm `thi tran lim` ra Tiên Du. Tắt Dân số vẫn chọn được vùng. Kiểm tra giao cắt cho thấy phần chồng lấn rất nhỏ, khoảng 0,0025 km². |
| Đường, phố, ngõ, ngách | Có phân cấp và chi tiết | 195.283 đoạn, 29.554,1 km, 7 nhóm. Chọn **Giao thông** rồi **Ngõ 215 Thiên Đức**. Mức 13 thêm đường dân sinh, mức 15 thêm ngõ và lối đi. Chỉ 6.152 đoạn có tên. |
| POI | Có dữ liệu, phủ không đều | 4.069 bản ghi, loại 93 nghi trùng khỏi phép đếm, còn 3.976 điểm thuộc 7 nhóm tại 80/99 đơn vị. Lọc **Mua sắm** và đối chiếu 826 điểm. Một vùng không có điểm trong mẫu vẫn có thể có cửa hàng thực tế. |
| Dân số theo xã/phường | Đủ khóa nối, còn bất nhất nguồn | 99 giá trị năm 2025, có bản đồ số dân và mật độ. Xem nút thông tin ở thẻ tổng quan và cảnh báo tại 4 đơn vị. Chi tiết ở mục 3. |
| Công ty có tọa độ | Đạt thao tác định vị, cần làm sạch mẫu | 250 điểm ở 34 đơn vị. 246 điểm ở 33 đơn vị dùng trong phân tích. Tìm `Samsung`, đọc vĩ độ, kinh độ và độ chính xác, mở đối tượng OSM, xuất CSV DN. |
| Hiển thị trực quan bằng WeMap SDK | **Chờ khóa để nghiệm thu** | Có `wemap-gl-js@0.0.4`, khởi tạo, nguồn GeoJSON, lớp, cụm và popup qua MapAdapter. Ảnh hiện tại là MapLibre. Xem mục 6. |

## 2. Phạm vi hành chính và thế mạnh thị trường

- [Nghị quyết 202/2025/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-202-2025-qh15-ve-sap-xep-don-vi-hanh-chinh-cap-tinh-119250612174148722.htm) xác định 34 đơn vị cấp tỉnh. Bắc Ninh mới bao gồm cả Bắc Giang trước đây. [Danh mục theo Quyết định 19/2025/QĐ-TTg](https://xaydungchinhsach.chinhphu.vn/bang-danh-muc-va-ma-so-cua-34-tinh-thanh-moi-cac-don-vi-hanh-chinh-cap-xa-moi-11925070418263625.htm) ghi mã 24.
- [Nghị quyết 1658/NQ-UBTVQH15](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1658-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-bac-ninh-nam-2025-119250616193651987.htm) ghi nhận 66 xã và 33 phường năm 2025. Đã so tên thành phần và tên mới trong 98 khoản sắp xếp với `data/raw/legal/nq1658_mapping.psv` sau chuẩn hóa dấu, khoảng trắng và tiền tố. Khoản 99 xác nhận Tuấn Đạo giữ nguyên. 314 dòng ánh xạ gồm cả phần diện tích Trường bắn TB1 ở khoản 34. Trường `relation` của Tuấn Đạo trong CSV vẫn mang nhãn kỹ thuật `full_merge` dù tên cũ có chú thích giữ nguyên. Khi làm bản phát hành kế tiếp cần thêm loại `unchanged` nếu dùng cho lịch sử biến động.
- Từ 20/09/2026, [Nghị quyết 39/2026/QH16](https://chinhphu.vn/?classid=1&docid=219328&orggroupid=1&pageid=27160) thành lập thành phố Bắc Ninh trực thuộc Trung ương. [Nghị quyết 388/NQ-UBTVQH16](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/8/nq388thanhlap12phuongbacninh.signed.pdf) thành lập 12 phường, đưa cơ cấu về 45 phường và 54 xã. Mã cấp xã lấy từ bản danh mục v2 lưu trong repo. Cần đối chiếu bản danh mục gốc mới nhất trước khi gọi đó là mã đã được cơ quan thống kê xác nhận từng dòng.
- [Báo cáo kinh tế – xã hội Bắc Ninh năm 2025](https://bacninh.gov.vn/news/-/details/37632/tinh-hinh-kinh-te-xa-hoi-thang-12-va-ca-nam-2025-tinh-bac-ninh-85712002) ước tính GRDP tăng 10,27%, riêng công nghiệp và xây dựng đóng góp 8,52 điểm phần trăm. [Cổng thông tin Bắc Ninh](https://bacninh.gov.vn/news/-/details/37632/bac-ninh-trao-chung-nhan-ang-ky-au-tu-chap-thuan-chu-truong-au-tu-cap-trong-quy-iv-2025-va-thang-01-2026-voi-tong-von-hon-1-ty-usd-88350601) ghi nhận thế mạnh điện, điện tử và xuất khẩu. Câu hỏi khảo sát hữu ích là người lao động mua hàng ở đâu trước và sau ca. 38 vùng công nghiệp OSM chỉ giúp khoanh vùng đi thực địa. Số polygon không phải số KCN được cấp phép.

## 3. Những điểm dễ bị phản biện

### Dân số và diện tích

| Nguồn và mục đích | Dân số | Diện tích |
|---|---:|---:|
| [Nghị quyết 202/2025/QH15, Công báo trang 2](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/6/45050/56708-1-2025773-774202-2025-qh15.pdf#page=2), bối cảnh cấp tỉnh lúc hợp nhất | 3.619.433 | 4.718,60 km² |
| Tổng 99 dòng từ [bảng thứ cấp, phiên bản 75883113](https://vi.wikipedia.org/w/index.php?oldid=75883113), trích dẫn CV 2896/BNV-CQĐP ngày 27/05/2025 | 3.941.342 | 4.778,27 km² |
| Chênh lệch giữa bảng và nghị quyết | +321.909 | +59,67 km² |

Không đủ căn cứ quy chênh lệch cho người tạm trú hoặc cho một định nghĩa dân số cụ thể. Cột `verified` của ETL hiện chỉ phản ánh trích xuất được số. Giữ bảng dự kiến làm một kỳ phân tích nhất quán, không tự chia lại tổng hay ghép số khác năm. Chưa có bản gốc Công văn 2896 để kiểm tra từng dòng.

| Đơn vị | Bảng (km²) | Ranh OSM (km²) | Kiểm tra bổ sung |
|---|---:|---:|---|
| Vân Sơn | 134,15 | 73,858 | [Hội Nông dân Bắc Ninh](https://hoinongdan.bacninh.gov.vn/22798-mo-huong-phat-trien-kinh-te-tu-cay-ba-kich-tim.html) nêu 73,99 km² và 6.049 người. Bảng có 8.331 người. |
| Nam Dương | 85,57 | 67,149 | Cần kiểm tra khả năng hai dòng bị đảo với Kiên Lao. |
| Kiên Lao | 67,19 | 85,782 | [Cổng thông tin xã](https://kienlao.bacninh.gov.vn/en/gi%E1%BB%9Bi-thi%E1%BB%87u-chung) nêu 85,57 km² và 19.023 nhân khẩu. Bảng có 16.989 người. |
| Chũ | 69,16 | 57,263 | Cần đối soát hồ sơ diện tích sau sắp xếp. |

Ngưỡng cảnh báo do nhóm chọn là |diện tích bảng / diện tích hình học − 1| > 10%. Cả bốn đơn vị nằm ngoài 13 vùng xếp hạng. Sai khác vẫn ảnh hưởng đến thống kê tổng quan, mật độ và ước tính dân trong vòng tròn nếu vùng giao cắt. Bản phát hành được giữ nguyên để tái kiểm tra.

### Đường và công ty

- Trong 89.731 đoạn nhóm `alley`, có 88.030 đoạn mang thẻ `highway=service`. Chỉ 2.048 đoạn trong nhóm bắt đầu bằng Ngõ, Ngách, Hẻm hoặc Kiệt. Giữ phân loại gốc và phân biệt đường dịch vụ khi diễn giải. Ví dụ có thể kiểm tra [đoạn 318673568](https://www.openstreetmap.org/way/318673568) tại Kinh Bắc.
- 250 địa điểm liên kết tới 242 mã doanh nghiệp suy ra từ tên. Không có mã số thuế đã xác minh. Có 146 vị trí cấp thửa và 100 vị trí cấp đường tương ứng 239 mã trong mẫu phân tích. Bốn điểm cấp khu vực được tra cứu riêng. Tất cả 4.069 POI và 250 cơ sở nằm trong polygon đã gán theo tọa độ nguồn.
- Kiểm tra tên cho thấy `S-n5690345821` mang tên “Chợ Lục Nam”, còn “Cụm CN Thanh Vân - Bắc Giang” được ghi nhận như một cơ sở cấp khu vực. Cần kiểm tra đơn vị vận hành trước khi xác nhận đây là doanh nghiệp. Khóa nội bộ không chứng minh tư cách pháp nhân. [Mẫu kiểm tra 30 điểm](../data/qa/spotcheck_sample.csv) vẫn chưa có kết quả thực địa.

## 4. Điều có thể kết luận

Với trọng số mặc định 40% mật độ dân, 30% ít cạnh tranh, 20% mật độ đường và 10% mật độ cơ sở, **Phương Liễu được ưu tiên khảo sát** với 80,4/100 trong 13 vùng đủ dữ liệu. Kết quả giữ hạng đầu trong cả bốn kịch bản đã chạy. Tỷ lệ 100% đo số lần vào nhóm năm vùng đầu trong 400 lần đổi trọng số. 86 vùng ngoài tập không bị gán điểm 0.

Hai điểm ứng viên 1 km minh họa đánh đổi. Điểm B tại Phương Liễu ghi nhận 7 cửa hàng mục tiêu so với 22 tại A thuộc Kinh Bắc, nhưng cách đường chính 298 m so với 69 m. Khi tăng lên 2 km, hai con số cửa hàng lần lượt là 19 và 53. Nên đếm lại điểm bán, ghi giá thuê và lưu lượng khách theo ca trước khi đưa ra quyết định đầu tư.

## 5. Thay đổi đã triển khai

- Bản đồ ưu tiên mật độ, bốn nút chuyên đề, công tắc bảy lớp, thu gọn cột, mở rộng phân tích, toàn cảnh, tìm nhanh bằng phím `/`, tab điều hướng bằng phím mũi tên. Chuyển cảnh giữ nguyên bản đồ. Chế độ giảm chuyển động áp dụng cho CSS, ECharts và camera.
- Chọn doanh nghiệp hoặc POI để xem tọa độ gốc và liên kết OSM. Số đếm tách rõ điểm thu thập và điểm dùng trong thống kê. Bảng xếp hạng có thể chọn trực tiếp, vòng A/B chỉ hiện trong tab khảo sát. Mở nguồn bằng nút thông tin và đóng bằng Esc.
- Chỉnh phép gộp mật độ khi thiếu diện tích, tránh sửa dữ liệu trong bộ nhớ khi xem chi tiết công ty. Giảm JavaScript đầu vào bằng cách chỉ nạp các biểu đồ cần dùng. Duy trì React, Zustand, FastAPI và MapAdapter.
- [Dashboard](testing/evidence/dashboard/dashboard.mp4) cho thấy 4 phường đầu có 123/246 cơ sở trong mẫu. Đường lũy kế chia cho tổng của phạm vi biểu đồ. Các ô xếp theo tên từ A đến Z. Màu được chia thành 5 mức theo căn bậc hai của tỷ lệ so với giá trị lớn nhất, ô xám biểu thị 0 và ô gạch chéo dành cho dữ liệu thiếu. Vùng chưa ghi nhận cơ sở vẫn cần khảo sát.
- [Video chuyển động trên Chrome](testing/evidence/motion/bac-ninh.mp4) ghi lại đổi bản đồ chuyên đề, mở rộng không gian bản đồ, khảo sát A/B và chấm điểm. Ranh chạy sáng và vùng quét được chiếu theo tọa độ địa lý của dữ liệu. Nút hình sóng cạnh **Reset** tắt chuyển động. Cần thử lại phần chiếu tọa độ và đổi lớp với khóa WeMap.
- [Ảnh các lớp](testing/evidence/audit/all-layers.png) · [Tọa độ DN](testing/evidence/audit/company.png) · [Bán kính](testing/evidence/audit/radius.png) · [Xếp hạng](testing/evidence/audit/score.png) · [Điện thoại](testing/evidence/audit/mobile.png) · [Nền cục bộ](testing/evidence/audit/local.png).

## 6. Nghiệm thu và các bước tiếp theo

| Ưu tiên | Việc tiếp theo | Điều kiện hoàn tất |
|---|---|---|
| 1 · Khi có khóa | Điền token trình duyệt vào `frontend/.env`, build lại, chạy [quy trình WeMap](sdk/sdk-spike.md) | Nhãn WeMap GL JS, style và tile tải được, đủ 6 lớp, chọn điểm, cụm, bán kính và PNG. Lưu ảnh không lộ token. |
| 2 · Trước khi kết luận về dữ liệu | Lấy phụ lục CV 2896 và danh mục mã gốc, xác minh bốn vùng, kiểm tra mẫu POI và DN | Có bảng chênh lệch, mốc số liệu, nguồn và người kiểm tra. Tạo release mới có checksum riêng. |
| 3 · Tăng độ phủ | Ưu tiên 19 vùng chưa có POI và 66 vùng chưa có cơ sở đủ chính xác. Đối chiếu danh bạ có quyền sử dụng, mã số thuế, địa chỉ và tọa độ | Công bố số vùng có quan sát, điểm trùng, vị trí cấp khu vực, tỷ lệ kiểm chứng đúng và số trường hợp bị loại. |
| 4 · Nâng chất lượng quyết định | So sánh đi theo mạng đường với bán kính, bổ sung lưu lượng theo ca, giá thuê, sức mua và kiểm định bằng khảo sát | Đo mức thay đổi thứ hạng và so với quan sát thực tế. Chỉ mở rộng PostGIS và vector tiles khi dữ liệu vượt khả năng phục vụ hiện tại. |

Bản kiểm tra đọc lại 12 tệp có checksum trong manifest, gồm nội dung giải nén của lớp đường. Cache `api_roads.pkl` được kiểm số lượng, phân nhóm, tính hợp lệ và tổng chiều dài riêng. Tệp PBF gốc chưa có trên máy nên không tuyên bố đã chạy lại toàn bộ ETL. [Kết quả kiểm thử](testing/test_matrix.md) tách bằng chứng phiên bản hiện tại và các phép đo cũ.
