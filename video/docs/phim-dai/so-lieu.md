# Số liệu và nguồn của phim đầy đủ

Bản dữ liệu `bn-2026-12-18`, cùng bản mà app đang dùng. Kiểm lại khi app đang chạy:

```bash
node scripts/full/check-facts.mjs http://127.0.0.1:8000
```

Lần kiểm ngày 29/12/2026: 27 trên 27 số khớp.

| Trong phim | Số | Lấy từ đâu |
|---|---|---|
| Chín mươi chín xã, phường, mốc tháng 9 năm 2026 | 45 phường, 54 xã | Nghị quyết 388/NQ-UBTVQH16 và 39/2026/QH16, hiệu lực 20/09/2026 |
| Hơn 4.700 km² | 4.718,6 trên trang của app | Diện tích tự nhiên theo văn bản. Cộng diện tích từng xã, phường ra 4.778,3, cũng trên 4.700 |
| Mười người thì sáu người ở phường | 59,5% | Dân số dự kiến theo CV 2896/BNV-CQĐP |
| 5.612 và 57 người/km², chênh 98 lần | Bắc Giang và Biên Sơn | Như trên |
| Hơn 195.000 đoạn đường | 195.283 | OpenStreetMap, bản chụp 16/12/2026 |
| 507 điểm quan tâm quanh trung tâm Kinh Bắc | Vòng 1 km | OpenStreetMap |
| Phường giữ 83% công ty trên chưa tới 30% đất | 83,3% và 28,7% | Mẫu 246 cơ sở, không đại diện cho mọi doanh nghiệp |
| Kinh tế 2025 ước tăng hơn 10% | 10,27% | Trang Mạnh, yếu của app, có ghi nguồn |
| 66 nơi chưa ghi nhận công ty, 19 nơi chưa có điểm quan tâm | trên 99 | OpenStreetMap |
| 13 nơi được chấm, 86 nơi chưa | trên 99 | Điều kiện đủ dữ liệu của app |
| Phương Liễu đứng đầu ở bốn cách tính, 400 lần thử đều trong năm hạng đầu | 400/400 | Trang Cơ hội của app |
| 22 và 7 đối thủ (1 km), 53 và 19 (2 km), 69 và 298 mét tới đường chính | Kinh Bắc và Phương Liễu | Hai điểm khảo sát của app |
| Gần 5, chưa tới 3, chưa tới 1 điểm bán trên mười nghìn dân | 4,77 · 2,70 · 0,61 | Thẻ So sánh |
| 314 dòng tên cũ, tên mới | 314 | Bảng đối chiếu trong dữ liệu |
| 22.368 dòng bị loại | Lý do: nằm ngoài Bắc Ninh | `data/qa/QA_REPORT.md` |
| 12/12 tệp trùng khớp khi chạy lại | SHA-256 | `data/qa/reproducibility.txt` |
| Chưa tới một phần hai mươi giây | 36,3 mili giây ở mức p95 | `docs/testing/performance.md`, máy chủ và trình duyệt chung một máy |
| Hơn 130 bài kiểm thử tự động | 132 = 37 + 49 + 46 | pytest, vitest, Playwright |
| Hai nguồn dân số chênh hơn 300.000 người | 321.909 | Ngăn Nguồn và phương pháp của app |

## Điều cần nhớ khi dùng phim

- Điểm số chỉ để xếp thứ tự khảo sát, không dự báo doanh thu. Phim nói rõ điều này ở phần "Chỗ mình chưa chắc".
- Câu "nơi đứng đầu chỉ có một" chỉ nói về bốn cách tính có sẵn. Kéo thanh trọng số tới mức lẻ có thể đổi nơi đứng đầu.
- Phim quay với bản đồ nền dự phòng (CARTO), vì trình duyệt quay phim không có khóa WeMap.
- Sản phẩm vẫn là bản mẫu nghiên cứu, chưa đối chiếu ngoài thực địa.
