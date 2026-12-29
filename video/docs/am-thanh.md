# Nhạc và âm thanh

## Ý tưởng

Cả bản nhạc xoay quanh câu hỏi của phim. **Đi đâu trước?** là ba nốt đi lên rồi treo lại (Rê, Rê, Son). **Câu trả lời** là ba nốt đứng về nhà (Đô, Đô, Fa), chỉ vang ở ba nơi: lúc logo hiện (0:28.8), lúc cửa hàng đáp xuống Phương Liễu (2:00.0) và ở logo cuối (2:04.8). Giữa hai ý đó là sáu nốt rời, mỗi nốt cho một lớp dữ liệu rơi xuống chồng bản đồ (0:25.8 đến 0:28.2). Sáu nốt cộng lại thành hợp âm mở ra logo.

Nhịp 100, giọng Fa trưởng và Rê thứ ngũ cung.

| Đoạn | Cảm giác | Nhạc cụ và cách viết |
|---|---|---|
| 0:00.0 đến 0:14.4, cửa hàng chưa có chỗ | Bí ẩn, chờ đợi | Đêm yên, bốn nhịp trầm mỗi lúc một gần, câu hỏi vang ở 0:10.5 |
| 0:14.4 đến 0:28.8, ba mảnh rời | Gấp dần | Mỗi mảnh một cú gõ riêng, nhạc lắng khi đèn tắt, rồi sáu nốt rơi cùng sáu lớp |
| 0:28.8 đến 0:43.2, logo | Rộng, sang | Cả dàn trả lời câu hỏi, sau đó nhịp vào nhẹ |
| 0:43.2 đến 1:09.6, bay trên bản đồ | Hiện đại, có nhịp | Nét rải điện tử nằm ở khoảng nghỉ của lời đọc, năm nốt thả thưa khi các điểm cắm xuống, ấm lại lúc tan ca |
| 1:09.6 đến 1:31.8, cầm lái | Gọn, tập trung | Nhịp khô và sạch, tiếng gảy đi theo tay kéo thanh trọng số. Bốn kịch bản là bốn hợp âm, riêng nốt Fa trên cùng đứng yên, như Phương Liễu vẫn đứng đầu |
| 1:31.8 đến 1:44.4, nói thẳng | Chân thành | Chỉ còn piano và đàn dây |
| 1:44.4 đến 1:56.4, đặc sản | Vui, có chất quê | Đàn tranh, sáo trúc, gõ gỗ (lấy từ tiếng koto và shakuhachi của bộ nhạc cụ) |
| 1:56.4 đến 2:10.8, đi đâu trước | Ấm, mở | Câu hỏi trở lại trong đêm, bước chân, câu trả lời, rồi cả dàn ngân |

## Cách trộn

- Lời đọc luôn đứng trước: cao hơn nhạc 16 đến 18 dB ở vùng tần số nghe rõ lời, đo ở cả tám cảnh.
- Nhạc tự hạ trước mỗi câu khoảng 0,1 giây và về lại từ từ sau câu. Đoạn nhạc càng dày thì hạ càng sâu, nên khoảng cách với giọng gần như không đổi.
- Điểm to nhất của mỗi hiệu ứng rơi đúng khung hình có chuyện xảy ra, không phải điểm bắt đầu của tệp tiếng.
- Hiệu ứng nào rơi trúng lúc đang nói thì được hạ bớt, để không tiếng nào che một chữ.
- Mức cả phim khoảng −15 LUFS, đỉnh thật quanh −1 dBTP, không vỡ tiếng.

## Giọng đọc

Giọng nam tổng hợp "Thiện Minh" của VieNeu-TTS v3 Turbo (giấy phép Apache 2.0), chạy ngay trên máy, không gửi lời đọc đi đâu. Dòng chữ cuối phim ghi rõ là giọng tổng hợp. Tiếng có dấu chìm nhận biết giọng AI do bộ đọc tự gắn, tai không nghe thấy.

## Giấy phép

- **Nhạc**: viết riêng cho phim (`audio/music.py`), không dùng bài có sẵn. Tiếng nhạc cụ một phần tự tổng hợp, một phần từ MuseScore_General, giấy phép MIT. Ghi công theo yêu cầu của bộ tiếng: FluidR3 của Frank Wen © 2000-02; FluidR3Mono của Michael Cowgill © 2014-17; MuseScore_General của S. Christian Collins © 2018-19; Temple Blocks của Ethan Winer © 2002; Drumline Cymbals của Michael Schorsch © 2016.
- **Hiệu ứng**: thư viện Mixkit theo Mixkit Sound Effects Free License (dùng thương mại được, không bắt buộc ghi công, không được phát tán riêng tệp tiếng) và một số tiếng tự tạo (`audio/effects.py`).

## Từng hiệu ứng

Mốc là phút:giây trong phim. Bảng do `node scripts/papers.mjs` viết ra từ `src/data/sfx.json`.

<!-- bảng hiệu ứng: bắt đầu -->

| Mốc | Chuyện trên hình | Tiếng | Mức |
|---|---|---|---|
| 0:00.0 | Đêm bên ngoài cửa hàng, dế kêu xa | night (tự tạo) | -19 dB |
| 0:00.6 | Bật công tắc, biển "?" chớp | switch-sign | -4 dB |
| 0:00.9 | Biển chớp lần hai rồi sáng hẳn | tap | -15 dB |
| 0:01.2 | Cửa kính sáng đèn | tap | -9 dB |
| 0:01.5 | Ánh đèn toả ra vỉa hè | aura | -13 dB |
| 0:05.2 | Số đếm chạy tới 99 | count-99 (tự tạo) | -15 dB |
| 0:05.3 | Sóng sáng lan qua các xã, phường | wave | -9 dB |
| 0:05.5 | Máy quay cất lên cao | crane | -8 dB |
| 0:07.8 | Vệt sáng thứ nhất chạm đất | beam | -9 dB |
| 0:07.8 | Vệt sáng thứ nhất chạm đất | hit-short | -9 dB |
| 0:08.5 | Vệt sáng thứ hai chạm đất | whoosh-quick | -12.5 dB |
| 0:08.5 | Vệt sáng thứ hai chạm đất | hit-short | -11 dB |
| 0:10.4 | Hàng chữ "Đi đâu trước" mọc lên | stone | -12 dB |
| 0:11.0 | Chữ cuối đứng yên | thud | -9 dB |
| 0:12.0 | Dấu hỏi rơi xuống | hit-low | -4 dB |
| 0:12.1 | Dấu hỏi loé sáng | glint | -13 dB |
| 0:14.4 | Lao xuống mảnh đất thứ nhất | swirl | -5 dB |
| 0:14.5 | Mảnh "Đông người" tách khỏi đất | stone | -9 dB |
| 0:16.1 | Quét sang mảnh thứ hai | throw | -7 dB |
| 0:16.3 | Mảnh "Tiện đường" bật lên | thud | -7 dB |
| 0:17.9 | Quét sang mảnh thứ ba | whoosh-quick | -9 dB |
| 0:18.1 | Mảnh "Kín đối thủ" bật lên | stone | -11 dB |
| 0:18.3 | Ghim cửa hàng cắm xuống | count-22 (tự tạo) | -16 dB |
| 0:20.9 | Ba mảnh rời xa nhau | crane | -15 dB |
| 0:24.8 | Bay về mặt phẳng trống | whoosh-deep | -12 dB |
| 0:25.8 | Lớp 1 rơi xuống: địa giới | sheet-a | -8 dB |
| 0:26.4 | Lớp 2: xã, phường | sheet-b | -8 dB |
| 0:27.0 | Lớp 3: dân số | sheet-a | -7 dB |
| 0:27.6 | Lớp 4: đường, ngõ | sheet-b | -6 dB |
| 0:27.9 | Lớp 5: điểm quan tâm | sheet-c | -5 dB |
| 0:28.2 | Lớp 6: công ty | sheet-a | -4 dB |
| 0:28.8 | Sáu lớp khớp lại, logo hiện | reveal | 0 dB |
| 0:29.4 | Ánh sáng chạy qua các lớp | shimmer | -9 dB |
| 0:32.8 | Hình ảnh thu về đúng chỗ trên trang thật | suck | -9 dB |
| 0:35.8 | Sáu nhãn lớp hiện lần lượt | labels (tự tạo) | -13 dB |
| 0:37.6 | Trang lùi lại thành cửa sổ trình duyệt | whoosh-quick | -15 dB |
| 0:38.7 | Chuột chạm vào lớp điểm quan tâm | tap | -18 dB |
| 0:41.0 | Tiến tới nút "Bắt đầu hành trình" | zoom | -13 dB |
| 0:42.0 | Bấm "Bắt đầu hành trình" | click | -2 dB |
| 0:42.5 | Các lớp sập xuống thành bản đồ | whoosh-fast | -9 dB |
| 0:44.2 | Người mọc lên trên bản đồ | grains | -10 dB |
| 0:44.4 | Thẻ "Khách ở đâu?" | card | -13 dB |
| 0:47.4 | Dấu "98 lần" đóng xuống | thud | -9 dB |
| 0:49.9 | Bay lùi ra thấy cả mạng đường | whoosh-deep | -10.5 dB |
| 0:51.7 | Số km chạy tới 29.554 | count-km (tự tạo) | -15 dB |
| 0:54.2 | Lao xuống con ngõ | whoosh-fast | -9 dB |
| 0:55.3 | Ghim tên ngõ | tap | -13 dB |
| 0:57.1 | Rời ngõ, bay lên | whoosh-quick | -11 dB |
| 0:57.7 | Mua sắm | knock (tự tạo) | -13 dB |
| 0:58.1 | Giáo dục | knock (tự tạo) | -13 dB |
| 0:58.1 | Vòng 1 km loang ra | drop | -9 dB |
| 0:58.6 | Tài chính | knock (tự tạo) | -13 dB |
| 0:59.3 | Ăn uống | knock (tự tạo) | -13 dB |
| 1:00.5 | 3.976 điểm cắm xuống bản đồ | rain (tự tạo) | -13 dB |
| 1:03.9 | Nghiêng xuống khu công nghiệp | whoosh-deep | -11 dB |
| 1:04.9 | Ghim KCN Quế Võ | tap | -14 dB |
| 1:09.5 | Thẻ trắng nở ra thành trang tiếp theo | suck | -9 dB |
| 1:12.5 | Tới gần thanh trọng số | zoom | -16 dB |
| 1:15.3 | Nắm tay kéo | tap | -8 dB |
| 1:15.3 | Từng nấc của thanh trọng số | ratchet (tự tạo) | -14 dB |
| 1:18.6 | Thả tay kéo | tap | -11 dB |
| 1:19.2 | Kịch bản Cân bằng | click | -10 dB |
| 1:20.4 | Kịch bản Ưu tiên dân | click | -10 dB |
| 1:21.6 | Kịch bản Ưu tiên công ty | click | -10 dB |
| 1:22.8 | Kịch bản Tránh cạnh tranh | click | -10 dB |
| 1:23.8 | Cuộn tới phần so sánh | whoosh-fast | -8 dB |
| 1:27.3 | Dòng "Đối thủ" mở thành bảng điểm | sheet-a | -11 dB |
| 1:27.6 | Đếm 22 cửa hàng quanh Kinh Bắc | count-22 (tự tạo) | -11 dB |
| 1:29.8 | Đếm 7 cửa hàng quanh Phương Liễu | count-7 (tự tạo) | -10 dB |
| 1:30.5 | Số 7 đứng lại | glint | -16 dB |
| 1:31.8 | Tới dòng ghi chú cuối trang | whoosh-quick | -12 dB |
| 1:33.0 | Bút gạch dưới "không dự báo doanh thu" | marker | -10 dB |
| 1:34.8 | Trang "Còn thiếu" đẩy lên | sheet-b | -8 dB |
| 1:35.3 | Tấm nền "Thiếu thì nói thiếu" | card | -14 dB |
| 1:38.1 | Bảng nguồn dữ liệu đẩy lên | sheet-b | -8 dB |
| 1:38.5 | Từng nguồn được tô | rows (tự tạo) | -15 dB |
| 1:40.2 | Trang "Hai buổi thực địa" đẩy lên | sheet-b | -8 dB |
| 1:43.0 | Gạch dưới việc cần hỏi ở Phương Liễu | marker | -12 dB |
| 1:43.2 | Gạch dưới việc cần hỏi ở Kinh Bắc | marker | -13 dB |
| 1:44.3 | Số 1 nở thành những vòng màu tranh | throw | -7 dB |
| 1:46.9 | Bấm "Phim đặc sản" | click | -9 dB |
| 1:47.0 | Các lớp gập lại thành bản đồ | sheet-b | -12 dB |
| 1:47.9 | Giấy màu quét qua: nem Bùi | sheet-a | -6 dB |
| 1:49.2 | Thính gạo phủ kín: bánh phu thê | grains | -6 dB |
| 1:50.4 | Lá gói và lạt đỏ: vải thiều | wrap | -8 dB |
| 1:51.6 | Chùm vải lăn qua: tranh Đông Hồ | stone | -10 dB |
| 1:52.8 | Ván in lật từng ô: cả mười hai đặc sản | tiles | -6 dB |
| 1:52.9 | Ván in lật từng ô | sheet-c | -9 dB |
| 1:56.4 | Rơi vào đêm trên bản đồ | whoosh-deep | -8 dB |
| 1:56.4 | Trở lại đêm đầu phim | night (tự tạo) | -23 dB |
| 1:59.1 | Cửa hàng bay tới Phương Liễu | crane | -14 dB |
| 2:00.0 | Đáp xuống Phương Liễu | blow | -4 dB |
| 2:00.0 | Đáp xuống Phương Liễu | hit-short | -5 dB |
| 2:00.4 | Dấu "?" lật thành "1" | switch-sign | -9 dB |
| 2:01.3 | Kinh Bắc sáng đèn | beam | -11 dB |
| 2:03.5 | Sáu lớp nhấc lên | whoosh-deep | -12 dB |
| 2:04.8 | Sáu lớp khép thành logo | reveal | -2 dB |
| 2:06.0 | Ánh sáng quanh logo | shimmer | -9 dB |
| 2:06.6 | Nút "Bắt đầu hành trình" | snap | -9 dB |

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
