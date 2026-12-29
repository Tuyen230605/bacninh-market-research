# Số liệu và nguồn

Bản dữ liệu `bn-2026-12-18`, cùng bản mà app đang dùng. Kiểm lại bất cứ lúc nào khi app đang chạy:

```bash
node scripts/check-facts.mjs http://127.0.0.1:8000
```

Lần kiểm gần nhất, ngày 29/12/2026: 21 trên 21 số khớp.

| Trong phim | Số | Lấy từ đâu |
|---|---|---|
| Chín mươi chín xã, phường | 99 = 45 phường + 54 xã | Mốc hành chính 20/09/2026, Nghị quyết 388/NQ-UBTVQH16 và 39/2026/QH16 |
| Gần một trăm lần | 5.612 so với 57 người/km², tức 98 lần | Phường Bắc Giang và xã Biên Sơn. Dân số dự kiến theo CV 2896/BNV-CQĐP, lấy qua bảng của Wikipedia |
| Hơn hai mươi chín nghìn cây số | 29.554 km, 195.283 đoạn | OpenStreetMap, bản chụp 16/12/2026 |
| Gần bốn nghìn điểm | 3.976, đã bỏ bản ghi trùng | OpenStreetMap |
| Bốn nhóm điểm | Mua sắm 826, Giáo dục 619, Ăn uống 554, Tài chính 171 | OpenStreetMap |
| Khu công nghiệp, cơ sở | 38 khu, cụm. 246 cơ sở **trong mẫu** | OpenStreetMap. Mẫu này không đại diện cho mọi doanh nghiệp |
| Phương Liễu đứng đầu | Hạng 1 ở cả bốn kịch bản | Điểm của app, so 13 địa bàn đủ dữ liệu |
| Hai mươi hai và bảy đối thủ | 22 và 7 cửa hàng loại tiện lợi trong 1 km | Hai điểm khảo sát của app ở Kinh Bắc và Phương Liễu, đếm theo cửa hàng **đã ghi nhận** |
| Chưa có số liệu công ty | 66 trên 99 xã, phường | Trang Mạnh, yếu của app |
| Mười hai đặc sản | 12 món và nghề | Phim đặc sản trong app |

## Điều cần nhớ khi dùng phim

- Điểm số chỉ để chọn nơi đi khảo sát trước, không dự báo doanh thu. Phim nói rõ điều này ở 1:31.8.
- Khi thanh trọng số ở mức lẻ giữa các kịch bản, nơi đứng đầu có thể là địa bàn khác. Câu "vẫn đứng đầu" chỉ nói về bốn kịch bản có sẵn.
- Phim quay với bản đồ nền dự phòng (CARTO, nhãn tiếng Anh) vì trình duyệt quay phim không có khóa WeMap.
- Tổng dân số không xuất hiện trong lời đọc hay chữ của phim, vì hai nguồn đang lệch nhau (xem `docs/01-AUDIT.md` của dự án).
