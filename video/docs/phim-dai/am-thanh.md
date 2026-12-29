# Nhạc và âm thanh của phim đầy đủ

## Ý tưởng

Nhạc viết riêng, nối tiếp phim ngắn: nhịp 100, giọng Fa trưởng và Rê thứ ngũ cung, cùng hai mô-típ.

- **Câu hỏi** (Rê, Rê, Son) vang ở "Mở ở đâu?", ở "Khảo sát ở đâu trước?" và ở đầu cảnh kết.
- **Câu trả lời** (Đô, Đô, Fa) vang khi tên sản phẩm hiện, mỗi lần cửa hàng đáp xuống một chặng, ở tên Phương Liễu, và ở logo cuối. Qua bảy thẻ chặng, mỗi lần thêm một bè.
- **Sáu nốt** (Si giáng, Fa, Đô, Son, Rê, La) là sáu lớp dữ liệu: rơi xuống ở đầu phim, được gọi tên ở chặng một, khép lại thành logo ở cuối.

Mỗi chặng có một màu riêng, đổi đúng ở chữ mà hình đổi. Danh sách màu nằm ở `STYLE` và `PARTS` trong `audio/full/music.py`. Màu của từng cảnh có trong [phân cảnh](phan-canh.md).

## Cách trộn

- Lời đọc luôn đứng trước: nhạc nằm dưới giọng khoảng 17 dB ở vùng tần số nghe rõ lời, và tự về lại trong khoảng nghỉ.
- Nhạc hạ trước mỗi câu khoảng 0,1 giây và về từ từ sau câu. Đoạn nhạc càng dày thì hạ càng sâu.
- Hiệu ứng lùi thêm 3 dB khi đang có lời.
- Điểm to nhất của mỗi tiếng rơi đúng khung hình có chuyện xảy ra. Tiếng bấm chuột lấy từ đúng giây bấm trong bản quay.
- Mức chung khoảng −15 LUFS, đỉnh thật không quá −1 dBTP.

## Giọng đọc

Giọng nam tổng hợp "Thiện Minh" của VieNeu-TTS v3 Turbo (Apache 2.0), chạy ngay trên máy, không gửi lời đọc đi đâu. Mỗi câu được đọc ít nhất bốn lượt, chấm bằng bộ nhận giọng và điểm tự nhiên rồi mới chọn. Cuối phim có dòng ghi rõ đây là giọng tổng hợp.

## Giấy phép

- **Nhạc**: `audio/full/music.py`, không dùng bài có sẵn. Tiếng nhạc cụ một phần tự tổng hợp, một phần từ MuseScore_General, giấy phép MIT. Ghi công theo yêu cầu của bộ tiếng: FluidR3 của Frank Wen © 2000-02; FluidR3Mono của Michael Cowgill © 2014-17; MuseScore_General của S. Christian Collins © 2018-19; Temple Blocks của Ethan Winer © 2002; Drumline Cymbals của Michael Schorsch © 2016.
- **Hiệu ứng**: thư viện Mixkit theo Mixkit Sound Effects Free License (dùng thương mại được, không bắt buộc ghi công, không được phát tán riêng tệp tiếng) và một số tiếng tự tạo (`audio/effects.py`).

## Từng hiệu ứng

Mốc là phút:giây trong phim. Bảng do `node scripts/full/papers.mjs` viết ra.

<!-- bảng hiệu ứng: bắt đầu -->

| Mốc | Chuyện trên hình | Tiếng | Mức |
|---|---|---|---|
| 0:00.0 | Đêm bên ngoài cửa hàng, dế kêu xa | night (tự tạo) | -19 dB |
| 0:00.9 | Bật công tắc, biển "?" chớp | switch-sign | -4 dB |
| 0:01.2 | Biển chớp lần hai rồi sáng hẳn | tap | -15 dB |
| 0:02.7 | Cửa kính sáng đèn | tap | -9 dB |
| 0:03.1 | Ánh đèn toả ra vỉa hè | aura | -13 dB |
| 0:06.9 | Câu hỏi hiện ra | hit-low | -5 dB |
| 0:07.0 | Câu hỏi loé sáng | glint | -14 dB |
| 0:09.7 | Máy quay cất lên cao | crane | -8 dB |
| 0:10.1 | Số đếm chạy tới 99 | count-99 (tự tạo) | -16 dB |
| 0:10.5 | Sóng sáng lan qua các xã, phường | wave | -9 dB |
| 0:15.0 | Lao tới mảnh thứ nhất | whoosh-quick | -13 dB |
| 0:15.1 | Giữa phố | hit-short | -8 dB |
| 0:15.7 | Quét sang mảnh thứ hai | throw | -11 dB |
| 0:15.8 | Cạnh khu công nghiệp | hit-short | -9 dB |
| 0:17.1 | Quét sang mảnh thứ ba | whoosh-quick | -13 dB |
| 0:17.2 | Một xã miền núi | hit-short | -9 dB |
| 0:20.1 | Lùi ra thấy cả tỉnh | whoosh-deep | -11 dB |
| 0:20.4 | Đèn quét lần một | beam | -11 dB |
| 0:21.2 | Đèn quét lần hai | beam | -12 dB |
| 0:24.3 | Đêm lắng xuống | crane | -16 dB |
| 0:26.1 | Tuyến đường sáng lên từng chặng | shimmer | -13 dB |
| 0:30.1 | Lao xuống cửa hàng | whoosh-fast | -9 dB |
| 0:32.7 | Lớp 1 rơi xuống: địa giới | sheet-a | -8 dB |
| 0:33.4 | Lớp 2: xã, phường | sheet-b | -8 dB |
| 0:34.0 | Lớp 3: dân số | sheet-a | -7 dB |
| 0:34.5 | Lớp 4: đường, ngõ | sheet-b | -6 dB |
| 0:34.8 | Lớp 5: điểm quan tâm | sheet-c | -5 dB |
| 0:35.1 | Sáu lớp khớp lại, tên phim hiện | reveal | 0 dB |
| 0:35.1 | Lớp 6: công ty | sheet-a | -4 dB |
| 0:35.7 | Ánh sáng chạy qua các lớp | shimmer | -9 dB |
| 0:37.9 | Chữ rút xuống | whoosh-quick | -13 dB |
| 0:38.3 | Trang thật bay vào trong cửa sổ trình duyệt | suck | -10 dB |
| 0:44.2 | Sáu nhãn lớp | labels (tự tạo) | -14 dB |
| 0:45.3 | Bốn màn hình | card | -13 dB |
| 0:46.3 | Một câu hỏi | stone | -12 dB |
| 0:50.0 | Trải tuyến đường bảy chặng | whoosh-deep | -12 dB |
| 0:50.9 | Bảy điểm dừng | rows (tự tạo) | -14 dB |
| 0:56.6 | Chặng 1: cửa hàng bay lên | whoosh-deep | -9 dB |
| 0:57.6 | Chặng 1: cửa hàng đáp xuống | blow | -7 dB |
| 0:57.6 | Chặng 1: đáp xuống | hit-short | -8 dB |
| 0:58.0 | Chặng 1: đèn sáng | glint | -16 dB |
| 1:00.0 | Trang "Sáu lớp" dựng lên từ bản đồ | sheet-b | -8 dB |
| 1:02.6 | Tới gần chồng lớp | whoosh-deep | -14 dB |
| 1:05.6 | Tới lớp địa giới | sheet-c | -13 dB |
| 1:09.5 | Tới lớp xã, phường | tiles | -13 dB |
| 1:15.7 | Tới lớp dân số | sheet-c | -13 dB |
| 1:20.4 | Tới lớp đường | tiles | -13 dB |
| 1:24.8 | Tới lớp điểm quan tâm | sheet-c | -13 dB |
| 1:30.1 | Tới lớp công ty | tiles | -13 dB |
| 1:34.8 | Lùi ra thấy cả sáu lớp | whoosh-quick | -13 dB |
| 1:38.9 | Lên thanh bốn trang | zoom | -15 dB |
| 1:41.3 | Hành trình | tap | -14 dB |
| 1:42.7 | Mạnh, yếu | tap | -14 dB |
| 1:43.9 | Cơ hội | tap | -14 dB |
| 1:45.1 | Phân tích | tap | -14 dB |
| 1:48.0 | Trang "Sáu lớp" thu về bản đồ | suck | -12 dB |
| 1:49.4 | Chặng 2: cửa hàng bay lên | whoosh-deep | -9 dB |
| 1:50.4 | Chặng 2: cửa hàng đáp xuống | blow | -7 dB |
| 1:50.4 | Chặng 2: đáp xuống | hit-short | -8 dB |
| 1:50.8 | Chặng 2: đèn sáng | glint | -16 dB |
| 1:52.8 | Trang "Hành trình" dựng lên từ bản đồ | sheet-b | -8 dB |
| 1:54.4 | Bấm chuột trong cảnh tour | click | -10,7 dB |
| 1:54.6 | Các lớp sập xuống thành bản đồ | whoosh-fast | -9 dB |
| 2:00.5 | Bảy điểm dừng | labels (tự tạo) | -14 dB |
| 2:02.3 | Bản đồ tự bay | whoosh-deep | -13 dB |
| 2:07.1 | Mạnh và yếu | card | -15 dB |
| 2:09.8 | Bay sang điểm 99 xã, phường | whoosh-deep | -11 dB |
| 2:11.3 | Các phường nhô lên | stone | -11 dB |
| 2:14.6 | Bay sang Dân số | whoosh-deep | -12 dB |
| 2:15.9 | Cột dân số mọc lên | grains | -13 dB |
| 2:22.0 | Biên Sơn: 57 | thud | -11 dB |
| 2:23.8 | Rời điểm dừng | whoosh-deep | -10 dB |
| 2:25.9 | Sà xuống con ngõ | whoosh-fast | -11 dB |
| 2:30.6 | Số đoạn đường | count-km (tự tạo) | -17 dB |
| 2:34.7 | Bay sang Kinh Bắc | whoosh-deep | -11 dB |
| 2:36.8 | Vòng 1 km loang ra | drop | -11 dB |
| 2:37.9 | 507 điểm cắm xuống | rain (tự tạo) | -15 dB |
| 2:42.0 | Bấm chuột trong cảnh tour | click | -9,8 dB |
| 2:43.0 | Những nhóm khác lùi lại | rows (tự tạo) | -15 dB |
| 2:46.0 | Bay sang khu công nghiệp | whoosh-deep | -12 dB |
| 2:46.6 | Khối công ty cao lên | stone | -13 dB |
| 2:51.4 | Bay sang điểm cuối | whoosh-deep | -11 dB |
| 2:53.6 | Các cột vàng | aura | -13 dB |
| 2:54.3 | Phương Liễu | hit-short | -10 dB |
| 2:54.4 | Phương Liễu loé sáng | glint | -14 dB |
| 3:01.0 | Rời đoàn | whoosh-quick | -11 dB |
| 3:05.8 | Số liệu hiện dưới chuột | tap | -16 dB |
| 3:07.6 | Bấm chuột trong cảnh free | click | -9,8 dB |
| 3:08.2 | Bay đến tận nơi | whoosh-deep | -11 dB |
| 3:11.4 | Gõ chữ không dấu | knock (tự tạo) | -19,7 dB |
| 3:13.0 | Bay tới Phù Khê | whoosh-deep | -13 dB |
| 3:15.6 | Bấm chuột trong cảnh free | click | -9,9 dB |
| 3:20.6 | Các lớp bung ra | sheet-a | -10 dB |
| 3:20.9 | Các lớp bung ra | sheet-b | -11 dB |
| 3:21.1 | Các lớp bung ra | sheet-c | -12 dB |
| 3:25.2 | Trang "Hành trình" thu về bản đồ | suck | -12 dB |
| 3:26.6 | Chặng 3: cửa hàng bay lên | whoosh-deep | -9 dB |
| 3:27.6 | Chặng 3: cửa hàng đáp xuống | blow | -7 dB |
| 3:27.6 | Chặng 3: đáp xuống | hit-short | -8 dB |
| 3:28.0 | Chặng 3: đèn sáng | glint | -16 dB |
| 3:30.0 | Trang "Di sản" dựng lên từ bản đồ | sheet-b | -8 dB |
| 3:33.6 | Bấm chuột trong cảnh heritage | click | -10,4 dB |
| 3:35.4 | Tới Thổ Hà | whoosh-deep | -13 dB |
| 3:37.0 | Tới Đền Đô | whoosh-quick | -14 dB |
| 3:39.4 | Tới chùa Phật Tích | whoosh-quick | -15 dB |
| 3:40.2 | Tới chùa Dâu | whoosh-quick | -15 dB |
| 3:41.6 | Tới Đông Hồ, ván in | tiles | -11 dB |
| 3:42.4 | Tới Đại Bái, tiếng gò đồng | stone | -12 dB |
| 3:43.1 | Tới Phù Lãng, đất gốm | grains | -13 dB |
| 3:47.8 | Mạnh gì, thiếu gì | card | -15 dB |
| 3:56.8 | Chuyển cảnh: quan họ | wave | -13 dB |
| 3:57.8 | Chuyển cảnh: tranh Đông Hồ | tiles | -8 dB |
| 3:58.6 | Chuyển cảnh: nem Bùi | sheet-a | -8 dB |
| 3:59.1 | Chuyển cảnh: bánh phu thê | grains | -9 dB |
| 4:00.8 | Chuyển cảnh: bánh tẻ | wrap | -9 dB |
| 4:01.8 | Chuyển cảnh: rượu làng Vân | drop | -9 dB |
| 4:02.7 | Chuyển cảnh: gà đồi | throw | -9 dB |
| 4:03.7 | Chuyển cảnh: chè Bản Ven | sheet-c | -8 dB |
| 4:05.4 | Chuyển cảnh: bánh đa Kế | snap | -10 dB |
| 4:06.2 | Chuyển cảnh: vải thiều | stone | -10 dB |
| 4:07.2 | Chuyển cảnh: mỳ Chũ | sheet-b | -8 dB |
| 4:07.9 | Chuyển cảnh: gốm Phù Lãng | swirl | -12 dB |
| 4:09.8 | Mười hai cảnh | hit-low | -8 dB |
| 4:09.8 | Mười hai cảnh xếp thành bức tường | tiles | -7 dB |
| 4:10.0 | Từng ô rơi vào chỗ | rain (tự tạo) | -17 dB |
| 4:14.9 | Bức tường thu vào cửa sổ trình duyệt | suck | -9 dB |
| 4:17.2 | Tất cả vẽ trên trình duyệt | shimmer | -14 dB |
| 4:23.0 | Chặng 4: cửa hàng bay lên | whoosh-deep | -9 dB |
| 4:24.0 | Chặng 4: cửa hàng đáp xuống | blow | -7 dB |
| 4:24.0 | Chặng 4: đáp xuống | hit-short | -8 dB |
| 4:24.4 | Chặng 4: đèn sáng | glint | -16 dB |
| 4:26.4 | Trang "Mạnh, yếu" dựng lên từ bản đồ | sheet-b | -8 dB |
| 4:32.9 | Hai cột phường và xã | rows (tự tạo) | -14 dB |
| 4:44.5 | Khoanh 83% | marker | -12 dB |
| 4:48.2 | Cuộn xuống ba tấm thẻ | whoosh-quick | -11 dB |
| 4:50.2 | Mạnh | stone | -10 dB |
| 4:53.3 | Khoanh hơn 10% | marker | -13 dB |
| 4:57.3 | Yếu | thud | -9 dB |
| 4:59.9 | Khoanh 98 lần | marker | -13 dB |
| 5:02.9 | Còn thiếu | sheet-c | -9 dB |
| 5:03.8 | Khoanh 66 nơi | marker | -13 dB |
| 5:11.6 | Cuộn tới bảng xếp hạng | whoosh-quick | -12 dB |
| 5:13.5 | Bấm chuột trong cảnh review | click | -10,4 dB |
| 5:20.3 | Cuộn xuống cuối trang | whoosh-deep | -13 dB |
| 5:24.3 | Độ phủ | rows (tự tạo) | -15 dB |
| 5:28.3 | Viết ra hết | marker | -13 dB |
| 5:31.0 | Bấm chuột trong cảnh review | click | -10,7 dB |
| 5:31.2 | Trang "Mạnh, yếu" thu về bản đồ | suck | -12 dB |
| 5:32.6 | Chặng 5: cửa hàng bay lên | whoosh-deep | -9 dB |
| 5:33.6 | Chặng 5: cửa hàng đáp xuống | blow | -7 dB |
| 5:33.6 | Chặng 5: đáp xuống | hit-short | -8 dB |
| 5:34.0 | Chặng 5: đèn sáng | glint | -16 dB |
| 5:36.0 | Trang "Cơ hội" dựng lên từ bản đồ | sheet-b | -8 dB |
| 5:38.6 | Câu hỏi chính | hit-low | -10 dB |
| 5:43.6 | Đông dân | knock (tự tạo) | -12 dB |
| 5:44.3 | Ít cạnh tranh | knock (tự tạo) | -12 dB |
| 5:45.2 | Nhiều đường | knock (tự tạo) | -12 dB |
| 5:45.7 | Nhiều công ty | knock (tự tạo) | -12 dB |
| 5:48.3 | Từng nấc của thanh trọng số | ratchet (tự tạo) | -15 dB |
| 5:48.3 | Nắm thanh trọng số | tap | -8 dB |
| 5:53.7 | Thả tay | tap | -11 dB |
| 5:58.6 | Bấm chuột trong cảnh chance | click | -9,9 dB |
| 6:05.7 | Phương Liễu đứng đầu | snap | -11 dB |
| 6:05.7 | Phương Liễu loé sáng | glint | -13 dB |
| 6:07.8 | Cuộn tới lời giải thích | whoosh-quick | -12 dB |
| 6:13.6 | 400 lần thử | count-km (tự tạo) | -17 dB |
| 6:17.7 | 400 trên 400 | thud | -11 dB |
| 6:19.6 | Cuộn tới màn so găng | whoosh-fast | -9 dB |
| 6:20.8 | Kinh Bắc | stone | -11 dB |
| 6:21.4 | Phương Liễu | stone | -11 dB |
| 6:24.3 | Đếm 22 cửa hàng | count-22 (tự tạo) | -12 dB |
| 6:26.7 | Đếm 7 cửa hàng | count-7 (tự tạo) | -11 dB |
| 6:30.3 | 69 mét | marker | -13 dB |
| 6:34.8 | Bấm chuột trong cảnh chance | click | -9,7 dB |
| 6:34.8 | Vòng nới ra 2 km | drop | -11 dB |
| 6:39.9 | Cuộn tới tờ phiếu | whoosh-quick | -12 dB |
| 6:42.4 | Tờ phiếu thực địa | sheet-a | -11 dB |
| 6:46.8 | Trang "Cơ hội" thu về bản đồ | suck | -12 dB |
| 6:48.2 | Chặng 6: cửa hàng bay lên | whoosh-deep | -9 dB |
| 6:49.2 | Chặng 6: cửa hàng đáp xuống | blow | -7 dB |
| 6:49.2 | Chặng 6: đáp xuống | hit-short | -8 dB |
| 6:49.6 | Chặng 6: đèn sáng | glint | -16 dB |
| 6:51.6 | Trang "Phân tích" dựng lên từ bản đồ | sheet-b | -8 dB |
| 6:56.9 | Cột trái | sheet-c | -13 dB |
| 6:58.6 | Bản đồ ở giữa | sheet-c | -13 dB |
| 6:59.9 | Cột phải | sheet-c | -13 dB |
| 7:02.9 | Bấm chuột trong cảnh work | click | -10,7 dB |
| 7:03.0 | Bản đồ đổi vai | rows (tự tạo) | -16 dB |
| 7:14.0 | Con số đổi theo | count-22 (tự tạo) | -17 dB |
| 7:19.3 | Gõ "thi tran lim" | knock (tự tạo) | -19,4 dB |
| 7:21.6 | Bấm chuột trong cảnh work | click | -10,4 dB |
| 7:21.9 | Bản đồ bay về Tiên Du | whoosh-deep | -12 dB |
| 7:24.8 | 314 dòng đối chiếu | rows (tự tạo) | -15 dB |
| 7:30.8 | Thứ hạng trong 99 | card | -13 dB |
| 7:33.6 | Đẩy ngang sang "So sánh" | whoosh-quick | -9 dB |
| 7:36.4 | Bấm chuột trong cảnh compare | click | -10,9 dB |
| 7:39.8 | Kinh Bắc | marker | -14 dB |
| 7:42.7 | Phương Liễu | marker | -14 dB |
| 7:44.0 | Lương Tài | marker | -14 dB |
| 7:48.1 | Tô xanh bên lợi thế | shimmer | -15 dB |
| 7:50.4 | Đẩy ngang sang "Vòng bán kính" | whoosh-quick | -9 dB |
| 7:50.8 | Bấm chuột trong cảnh radius | click | -10,7 dB |
| 7:52.6 | Cắm điểm A | knock (tự tạo) | -8 dB |
| 7:54.1 | Cắm điểm B | knock (tự tạo) | -8 dB |
| 7:55.9 | Vòng 500 mét | drop | -12 dB |
| 7:56.4 | Vòng 1 km | drop | -12 dB |
| 7:56.8 | Vòng 2 km | drop | -12 dB |
| 7:57.3 | Vòng 5 km | drop | -12 dB |
| 8:02.5 | Đếm xong | count-22 (tự tạo) | -13 dB |
| 8:04.8 | Đẩy ngang sang "Mổ xẻ cơ hội" | whoosh-quick | -9 dB |
| 8:05.9 | Bấm chuột trong cảnh scores | click | -9,9 dB |
| 8:08.3 | Cuộn tới phần giải thích điểm | whoosh-quick | -14 dB |
| 8:12.8 | Biểu đồ dân và đối thủ | sheet-b | -12 dB |
| 8:19.1 | Phù Khê | glint | -13 dB |
| 8:20.5 | 86 nơi chưa được chấm | card | -13 dB |
| 8:21.4 | Bấm chuột trong cảnh scores | click | -10,9 dB |
| 8:24.0 | Đẩy ngang sang "Dashboard" | whoosh-quick | -9 dB |
| 8:26.1 | Bấm chuột trong cảnh dash | click | -10 dB |
| 8:28.1 | Đường cong tập trung | marker | -14 dB |
| 8:30.9 | Lưới ô vuông | tiles | -13 dB |
| 8:35.1 | Cả trang lọc theo | rows (tự tạo) | -15 dB |
| 8:37.2 | Đẩy ngang sang "Mang về" | whoosh-quick | -9 dB |
| 8:39.5 | Ba bảng số liệu | card | -12 dB |
| 8:40.7 | Một ảnh bản đồ | card | -12 dB |
| 8:44.4 | Bấm chuột trong cảnh export | click | -10,1 dB |
| 8:45.0 | Mở màn trình chiếu | suck | -11 dB |
| 8:48.3 | Điện thoại thứ nhất bay vào | throw | -10 dB |
| 8:48.6 | Điện thoại thứ hai bay vào | sheet-b | -11 dB |
| 8:55.4 | Chặng 7: cửa hàng bay lên | whoosh-deep | -9 dB |
| 8:56.4 | Chặng 7: cửa hàng đáp xuống | blow | -7 dB |
| 8:56.4 | Chặng 7: đáp xuống | hit-short | -8 dB |
| 8:56.8 | Chặng 7: đèn sáng | glint | -16 dB |
| 9:00.9 | Trang lật ra mặt sau | sheet-a | -6 dB |
| 9:00.9 | Trang lật ra mặt sau | whoosh-deep | -10 dB |
| 9:02.1 | Trượt sang băng chuyền | whoosh-quick | -12 dB |
| 9:04.0 | Cửa 1: danh mục | thud | -12 dB |
| 9:04.8 | Cửa 2: trích bản đồ | thud | -12 dB |
| 9:05.7 | Cửa 3: biến đổi | thud | -12 dB |
| 9:06.1 | Cửa 4: phát hành | thud | -12 dB |
| 9:06.8 | Cửa 5: kiểm tra | thud | -11 dB |
| 9:08.3 | Tới gần cửa thứ ba | zoom | -13 dB |
| 9:10.3 | 22.368 dòng bị loại | count-km (tự tạo) | -16 dB |
| 9:12.5 | Không sửa tay | snap | -11 dB |
| 9:14.5 | Trượt sang dấu niêm phong | whoosh-quick | -12 dB |
| 9:17.0 | Chạy lại lần hai | rows (tự tạo) | -14 dB |
| 9:18.8 | Đóng dấu 12/12 | blow | -5 dB |
| 9:20.0 | Xuống mặt cong trái đất | whoosh-deep | -11 dB |
| 9:21.6 | Cung đo theo mặt cong | beam | -13 dB |
| 9:23.8 | Gạch bỏ đường thẳng | stone | -12 dB |
| 9:25.3 | Trượt sang đồng hồ | whoosh-quick | -12 dB |
| 9:28.3 | Bấm giờ | tap | -5 dB |
| 9:28.7 | Dừng ở 36,3 mili giây | glint | -11 dB |
| 9:31.1 | Lên bảng kiểm thử | whoosh-quick | -12 dB |
| 9:31.5 | 132 ô sáng dần | count-km (tự tạo) | -14 dB |
| 9:35.6 | Trượt sang cửa sổ lệnh | whoosh-quick | -12 dB |
| 9:36.0 | Gõ một lệnh | knock (tự tạo) | -20 dB |
| 9:37.9 | Cả hệ thống bật lên | suck | -8 dB |
| 9:39.9 | Trang giấy sáng loang ra | aura | -13 dB |
| 9:42.7 | Chỗ mình chưa chắc | thud | -12 dB |
| 9:44.9 | Sang trang: cửa hàng và công ty | sheet-b | -10 dB |
| 9:48.6 | Thưa ở quê | grains | -14 dB |
| 9:50.4 | Sang trang: dân số | sheet-a | -10 dB |
| 9:51.0 | Bấm chuột trong cảnh sources | click | -10,2 dB |
| 9:53.5 | Chênh 321.909 người | count-km (tự tạo) | -18 dB |
| 9:57.9 | Sang trang: đường chim bay | sheet-b | -10 dB |
| 9:59.0 | Kẻ đường chim bay | marker | -13 dB |
| 10:00.2 | Kẻ đường đi thật | marker | -14 dB |
| 10:02.3 | Sang trang: điểm số | sheet-a | -10 dB |
| 10:05.6 | Gạch bỏ đồng tiền | marker | -10 dB |
| 10:07.5 | Sang trang: con phố | sheet-b | -10 dB |
| 10:11.1 | Đếm từng cửa hàng | knock (tự tạo) | -8,7 dB |
| 10:14.3 | Trang giấy khép lại | suck | -9 dB |
| 10:14.4 | Trở lại đêm đầu phim | night (tự tạo) | -23 dB |
| 10:17.0 | Câu hỏi mọc lên | stone | -12 dB |
| 10:19.8 | Dấu hỏi rơi xuống | hit-low | -5 dB |
| 10:19.8 | Dấu hỏi loé sáng | glint | -13 dB |
| 10:21.3 | 99 nơi | hit-short | -9 dB |
| 10:21.3 | 99 nơi sáng lên | wave | -13 dB |
| 10:22.5 | 13 nơi | hit-short | -9 dB |
| 10:24.6 | 2 nơi | hit-short | -8 dB |
| 10:27.6 | Cửa hàng bay tới Phương Liễu | whoosh-deep | -9 dB |
| 10:28.3 | Đáp xuống Phương Liễu | blow | -5 dB |
| 10:28.3 | Đáp xuống Phương Liễu | hit-short | -6 dB |
| 10:28.6 | Dấu "?" lật thành "1" | switch-sign | -10 dB |
| 10:32.1 | Lướt sang Kinh Bắc | whoosh-quick | -12 dB |
| 10:33.0 | Kinh Bắc sáng đèn | beam | -11 dB |
| 10:37.2 | Hạ xuống đầu ngõ | crane | -14 dB |
| 10:40.0 | Ánh đèn trong ngõ | aura | -13 dB |
| 10:42.3 | Sáu lớp nhấc lên | whoosh-deep | -12 dB |
| 10:43.6 | Sáu lớp khép thành logo | reveal | -2 dB |
| 10:44.8 | Ánh sáng quanh logo | shimmer | -9 dB |
| 10:46.6 | Nút "Bắt đầu hành trình" | snap | -9 dB |

Nguồn của 32 tiếng lấy từ Mixkit:

- aura: https://assets.mixkit.co/active_storage/sfx/2581/2581-preview.mp3
- beam: https://assets.mixkit.co/active_storage/sfx/3220/3220-preview.mp3
- blow: https://assets.mixkit.co/active_storage/sfx/2150/2150-preview.mp3
- card: https://assets.mixkit.co/active_storage/sfx/2380/2380-preview.mp3
- click: https://assets.mixkit.co/active_storage/sfx/2582/2582-preview.mp3
- crane: https://assets.mixkit.co/active_storage/sfx/163/163-preview.mp3
- drop: https://assets.mixkit.co/active_storage/sfx/3179/3179-preview.mp3
- glint: https://assets.mixkit.co/active_storage/sfx/3083/3083-preview.mp3
- grains: https://assets.mixkit.co/active_storage/sfx/1494/1494-preview.mp3
- hit-low: https://assets.mixkit.co/active_storage/sfx/2303/2303-preview.mp3
- hit-short: https://assets.mixkit.co/active_storage/sfx/2299/2299-preview.mp3
- marker: https://assets.mixkit.co/active_storage/sfx/2998/2998-preview.mp3
- reveal: https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3
- sheet-a: https://assets.mixkit.co/active_storage/sfx/1530/1530-preview.mp3
- sheet-b: https://assets.mixkit.co/active_storage/sfx/1105/1105-preview.mp3
- sheet-c: https://assets.mixkit.co/active_storage/sfx/1104/1104-preview.mp3
- shimmer: https://assets.mixkit.co/active_storage/sfx/2633/2633-preview.mp3
- snap: https://assets.mixkit.co/active_storage/sfx/3115/3115-preview.mp3
- stone: https://assets.mixkit.co/active_storage/sfx/756/756-preview.mp3
- suck: https://assets.mixkit.co/active_storage/sfx/2608/2608-preview.mp3
- swirl: https://assets.mixkit.co/active_storage/sfx/1493/1493-preview.mp3
- switch-sign: https://assets.mixkit.co/active_storage/sfx/2579/2579-preview.mp3
- tap: https://assets.mixkit.co/active_storage/sfx/2585/2585-preview.mp3
- throw: https://assets.mixkit.co/active_storage/sfx/1488/1488-preview.mp3
- thud: https://assets.mixkit.co/active_storage/sfx/2148/2148-preview.mp3
- tiles: https://assets.mixkit.co/active_storage/sfx/2384/2384-preview.mp3
- wave: https://assets.mixkit.co/active_storage/sfx/1498/1498-preview.mp3
- whoosh-deep: https://assets.mixkit.co/active_storage/sfx/2604/2604-preview.mp3
- whoosh-fast: https://assets.mixkit.co/active_storage/sfx/1490/1490-preview.mp3
- whoosh-quick: https://assets.mixkit.co/active_storage/sfx/2605/2605-preview.mp3
- wrap: https://assets.mixkit.co/active_storage/sfx/2996/2996-preview.mp3
- zoom: https://assets.mixkit.co/active_storage/sfx/2625/2625-preview.mp3

<!-- bảng hiệu ứng: hết -->
