# Quay lại màn hình của app cho phim đầy đủ

Mọi hình sản phẩm là app thật, quay từng khung bằng Chrome. Đồng hồ của trang được bước tay 1/30 giây một lần nên hình luôn mượt. Kịch bản của người cầm chuột nằm ở `capture/full/takes.mjs` và bám theo từng chữ của lời đọc: đổi giọng hay đổi nhịp thì chỉ cần quay lại, không phải tính lại giây.

Phim quay app ở commit `fafc222`. Sau đó mục Hành trình đổi cách chạy: không còn tự sang điểm mới, và bản đồ đứng yên thay vì bay giữa các điểm. Muốn quay lại đúng như trong phim thì mở bản cũ ra một thư mục riêng: `git worktree add ../app-luc-quay fafc222`. Quay bằng app mới thì sửa cả lời ở chặng Hành trình (`d2`, `d7`, `d15`).

```bash
cd backend && uv run uvicorn app.main:app --port 8010                                # cửa sổ 1
cd video/capture && node serve.mjs                                                   # cửa sổ 2, app ở cổng 5210
cd video/capture/full && WORK=/thư/mục/nháp FFMPEG=/đường/dẫn/ffmpeg node takes.mjs tour           # cửa sổ 3
cd video/capture/full && WORK=/thư/mục/nháp FFMPEG=/đường/dẫn/ffmpeg node takes.mjs tour every=15  # xem nhanh, chỉ lấy ảnh
```

Có 16 cảnh: `layers tour free heritage taste review chance work compare radius scores dash export phone phone2 sources`. Mỗi cảnh ra một tệp MP4 và một tệp JSON ghi vị trí chuột, lần bấm và khung của các ô trên trang. Chép MP4 vào `public/cap/full`, JSON vào `src/full/data/take`, rồi chạy `node scripts/full/frames.mjs` để lấy lại các ảnh tĩnh.

## Những chỗ khác với khi bạn tự dùng app

- Hành trình tự chạy dừng ở mỗi điểm 11 giây. Khi quay, đồng hồ đó được cho reo sớm, đúng lúc lời dẫn sang điểm mới.
- Mười hai chuyển cảnh của Phim đặc sản chạy nhanh gấp 3,4 lần để khớp với lời gọi tên từng món.
- Nhãn tiếng Anh của bản đồ nền dự phòng được ẩn, vì chúng dùng tên cũ. Tên xã, phường là của app.
- Danh sách thả xuống của trình duyệt không quay được, nên ở ô "Tô màu theo" chỉ thấy giá trị đổi.
- Ở vòng bán kính, bản đồ được xê đi chưa tới một điểm ảnh để cú bấm rơi đúng hai điểm khảo sát.
- Cửa sổ trình duyệt là 1440 × 672, phóng lên 1920 × 896. Dải tối phía dưới dành riêng cho phụ đề.
