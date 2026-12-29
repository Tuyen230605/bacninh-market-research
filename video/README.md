# Phim giới thiệu Bắc Ninh Market Research

Thư mục này có hai phim: **phim ngắn** hơn hai phút (phần ngay dưới đây) và **[phim đầy đủ](#phim-đầy-đủ)** khoảng mười một phút, đi hết sản phẩm.

Hai phim quay app ở commit `fafc222`. Từ sau đó Hành trình không tự chạy nữa và bản đồ đứng yên giữa các điểm, nên chặng Hành trình trong phim khác app hiện tại. Cách quay lại: [tài liệu quay màn hình](docs/phim-dai/quay-app.md).

## Phim ngắn

Phim 2 phút 10,8 giây, 1920 × 1080, 30 khung/giây, dựng bằng [Remotion](https://www.remotion.dev). Mọi thứ nằm trên một dòng thời gian sửa được: cảnh, chữ, phụ đề, lời đọc, nhạc, hiệu ứng.

| Tệp trong `out/` | Là gì |
|---|---|
| `Bac-Ninh-Market-Research.mp4` | Bản chính: hình, lời đọc, nhạc, hiệu ứng, phụ đề trên hình |
| `Bac-Ninh-Market-Research_khong-nhac.mp4` | Cùng hình, chỉ lời đọc và hiệu ứng, để ghép nhạc khác |
| `Bac-Ninh-Market-Research_nhe.mp4` | Bản chính nén nhỏ, để gửi qua tin nhắn |
| `Bac-Ninh-Market-Research.vi.srt` | Phụ đề rời |

Tài liệu: [kịch bản và phân cảnh](docs/kich-ban.md) · [lời đọc](docs/loi-doc.md) · [nhạc và âm thanh](docs/am-thanh.md) · [số liệu và nguồn](docs/so-lieu.md) · [quay lại màn hình app](docs/quay-app.md)

### Sửa phim

Cần Node 22.16+ và npm, như phần giao diện của app.

```bash
npm ci
npm run studio        # xem và tua phim trong trình duyệt
npm run render        # render cả phim, ra ba tệp MP4 trong out/
```

| Muốn sửa | Mở tệp |
|---|---|
| Chữ trên hình | `src/words.ts` |
| Phụ đề: ngắt dòng, từ khóa màu vàng | `src/ui/Subs.tsx`, bảng `PLAN` |
| Mốc giờ của cảnh, lời đọc, điểm nhấn | `src/data/cues.json` |
| Hiệu ứng âm thanh: lúc nào, to nhỏ | `src/data/sfx.json` |
| Hình của từng cảnh | `src/shots/` |

Sửa một cảnh thì chỉ cần render lại cảnh đó: `npm run render -- --only value`. Tên cảnh: hook, problem, reveal, features, action, value, taste, finale. Phụ đề hay chữ nằm vắt sang cảnh bên cạnh thì ghi cả hai cảnh: `--only value,taste`. Render theo từng đoạn 8 giây, dừng giữa chừng thì lần sau chạy tiếp.

Muốn kéo thả thay vì sửa mã: `src/workbench.ts` chia phim thành từng lớp (cảnh, chữ, phụ đề, giọng, nhạc, hiệu ứng) cho bàn dựng của bộ skill video-shotcraft. Lệnh mở, chạy trong thư mục của skill: `node workbench/scripts/open.mjs <thư mục phim này>`. Bản sửa trong bàn dựng nằm ở trình duyệt, xuất phim bằng nút Export video ngay trong đó.

Máy có 16 GB RAM nên giữ `--tabs 4` như mặc định và đóng bớt chương trình nặng. Trên Linux có thể đặt trần bộ nhớ để máy không bị treo:

```bash
systemd-run --user --scope -p MemoryMax=8G npm run render
```

Sau khi đổi mốc giờ hoặc phụ đề, chạy `npm run papers` để viết lại tệp SRT, lời đọc và bảng hiệu ứng. Đổi số thì chạy `npm run facts` khi app đang mở.

### Làm lại âm thanh

Cần Python 3.12 với `numpy`, `scipy`, `soundfile`, `tinysoundfont`, và bộ tiếng [MuseScore_General.sf3](https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/).

```bash
SOUNDFONT=MuseScore_General.sf3 python -I audio/music.py mix      # nhạc
python -I audio/mix.py mix audio/phrases                          # giọng + nhạc, tự hạ nhạc dưới lời
```

- **Đổi sang giọng người thật**: thu từng câu thành tệp FLAC 48 kHz cùng tên trong `audio/phrases/`, sửa `dur`, `on`, `off` và mốc từng tiếng trong `src/data/voice.json`, rồi chạy lại lệnh thứ hai.
- `audio/effects.py` cắt lại các tệp hiệu ứng từ thư viện Mixkit, chỉ cần khi thêm tiếng mới.

## Phim đầy đủ

Phim 10 phút 54 giây, 1920 × 1080, 30 khung/giây: một chuyến đi bảy chặng qua toàn bộ sản phẩm, rồi ra sau cánh gà và nói cả chỗ còn chưa chắc.

| Tệp trong `out/` | Là gì |
|---|---|
| `Bac-Ninh-Market-Research_day-du.mp4` | Bản chính, có mục chương để nhảy tới từng chặng |
| `Bac-Ninh-Market-Research_day-du_khong-nhac.mp4` | Cùng hình, chỉ lời đọc và hiệu ứng |
| `Bac-Ninh-Market-Research_day-du_nhe.mp4` | Bản nhẹ để gửi |
| `Bac-Ninh-Market-Research_day-du.vi.srt` | Phụ đề rời |

Tài liệu: [phân cảnh và mốc giờ](docs/phim-dai/phan-canh.md) · [lời đọc](docs/phim-dai/loi-doc.md) · [nhạc và âm thanh](docs/phim-dai/am-thanh.md) · [số liệu và nguồn](docs/phim-dai/so-lieu.md) · [quay lại màn hình app](docs/phim-dai/quay-app.md)

```bash
npm run full:studio     # xem và tua phim trong trình duyệt
npm run full:render     # render, ra ba tệp MP4; sửa một cảnh thì thêm -- --only tour
npm run full:papers     # viết lại phụ đề rời, lời đọc, phân cảnh
npm run full:facts      # đối chiếu mọi con số với app đang chạy
```

Mọi mốc giờ đều tính từ lời đọc, nên đổi một chỗ thì cả phim tự khớp lại.

| Muốn sửa | Mở tệp |
|---|---|
| Lời đọc, chữ phụ đề, từ khóa màu vàng | `src/full/data/script.json` |
| Nhịp nghỉ giữa các câu, độ dài đầu cuối cảnh | `src/full/data/pace.json`, rồi chạy `node scripts/full/layout.mjs` và `node scripts/full/moments.mjs` |
| Máy quay trong các cảnh quay từ app | `src/full/Shots.tsx` |
| Cảnh dựng riêng | `Open`, `Title`, `Chapter`, `Behind`, `Honest`, `Finale` trong `src/full/` |
| Người cầm chuột trong app | `capture/full/takes.mjs` |
| Hiệu ứng âm thanh | `audio/full/effects.py` |

```bash
SOUNDFONT=MuseScore_General.sf3 python audio/full/music.py mix     # nhạc
python audio/full/effects.py && python audio/full/mix.py mix audio/full/phrases
npm run full:render -- --sound                                     # ghép tiếng mới, không render lại hình
```

## Không nằm trong git

`out/`, `public/cap/` (màn hình app đã quay, khoảng 1032 MB), `public/audio/` (tiếng đã trộn và tệp Mixkit, giấy phép không cho phát tán riêng). Muốn chuyển phim sang máy khác thì chép cả thư mục `public/` theo.

## Giấy phép

Remotion miễn phí cho cá nhân và nhóm nhỏ. Công ty lớn hơn cần xem [điều khoản](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). Font Phudu và Manrope theo SIL Open Font License 1.1. Nhạc, hiệu ứng và giọng đọc: xem [docs/am-thanh.md](docs/am-thanh.md).
