# Quay lại màn hình của app

Mọi hình sản phẩm trong phim là app thật, quay từng khung bằng Chrome. Đồng hồ của trang được bước tay 1/30 giây một lần, nên hình luôn mượt dù máy chậm.

Phim quay app ở commit `fafc222`. Sau đó mục Hành trình đổi cách chạy: không còn tự sang điểm mới, và bản đồ đứng yên thay vì bay giữa các điểm. Muốn quay lại đúng như trong phim thì mở bản cũ ra một thư mục riêng: `git worktree add ../app-luc-quay fafc222`.

| Tệp trong `public/cap` | Bắt đầu ở giây | Trang | Lệnh |
|---|---|---|---|
| `s3-take.mp4` | 33,4 | Trang mở đầu | `node s3.mjs take` |
| `flight.mp4` | 43,0 | Bản đồ, bay qua bốn lớp | `node flight.mjs t=-0.2,26.6 every=1 sub=0 dpr=1.5 name=flight` |
| `s5-act.mp4` | 69,4 | Cơ hội | `node s5.mjs act` |
| `note.png` | 91,8 | Cơ hội, dòng ghi chú | `node s5.mjs note` |
| `s6-gap.mp4` | 94,5 | Mạnh, yếu | `node s5.mjs gap` |
| `source.png` | 98,1 | Mạnh, yếu, bảng nguồn | `node s5.mjs source` |
| `s6-field.mp4` | 99,9 | Cơ hội, phiếu thực địa | `node s5.mjs field` |
| `s7-taste.mp4` | 104,2 | Trang mở đầu, Phim đặc sản | `node s7.mjs` |

```bash
cd ../backend && uv run uvicorn app.main:app --port 8010      # cửa sổ 1
cd video/capture && node serve.mjs                            # cửa sổ 2, app ở cổng 5210
cd video/capture && FFMPEG=/đường/dẫn/ffmpeg node s5.mjs gap  # cửa sổ 3
```

Bản quay nằm ở `capture/work/cap`, chép sang `public/cap` khi ưng. Nếu bố cục trang đổi, vị trí trỏ chuột và khung khoanh trong `src/shots/Action.tsx` và `src/shots/Value.tsx` phải đo lại.

Khi quay, vài thứ được ẩn để khung hình gọn: nhãn "Dự phòng", nút "Phát phim" và dải tranh nhỏ trong Phim đặc sản. Số liệu và chữ của app giữ nguyên.
