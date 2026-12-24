# Giao diện Bắc Ninh Market Research

React 19, TypeScript và Vite. Bản đồ chạy bằng WeMap GL JS, tự chuyển sang MapLibre khi không dùng được WeMap. Cách chạy cả hệ thống và cách điền khóa nằm ở [README gốc](../README.md).

```bash
npm ci
npm run dev                      # http://localhost:5173, cần API đang chạy ở cổng 8000
npm run lint
npm run build                    # ra dist, FastAPI phục vụ thư mục này
npm exec -- vitest run tests
npm run e2e -- --workers=1       # tự mở API nếu cổng 8000 đang trống
```

## Màn nào nằm ở đâu

| Màn hình | Địa chỉ | Mã nguồn |
|---|---|---|
| Hành trình | `/` | `src/features/tour` |
| Mạnh, yếu | `/#/manh-yeu` | `src/features/review` |
| Cơ hội | `/#/co-hoi` | `src/features/chance` |
| Phân tích | `/#/phan-tich` | `src/components` và `src/features/{overview,compare,analysis,opportunity,dashboard}` |

Hai màn Mạnh, yếu và Cơ hội dùng chung khung trang và bản đồ nhỏ trong `src/features/story`. Hành trình và Phân tích dùng chung một bản đồ lớn, tạo một lần rồi giữ nguyên khi đổi màn (`src/store/screen.ts`).

## Muốn đổi gì thì mở tệp nào

| Muốn đổi | Tệp |
|---|---|
| Màu, độ dày và mức hiện của từng lớp | `src/map/layerConfig.ts` |
| Hình người, xe, ghim và khối công ty | `src/stage/fx.ts`, `src/stage/sprites.ts` |
| Bảy điểm dừng và tuyến Di sản | `src/features/tour/stops.ts` |
| Câu trong ba nhóm Mạnh, Yếu, Còn thiếu | `src/features/review/facts.ts` |
| Lời nhận xét một địa bàn | `src/lib/standing.ts` |
| Bốn cách tính điểm | `PLANS` trong `src/stage/data.ts` |
| Bảy bước trình chiếu | `public/demo-presets.json`, `src/components/DemoGuide.tsx` |
| Màu, phông và nhịp chuyển động chung | phần `:root` ở đầu `src/index.css` |

## Dễ vướng

- **Thứ tự CSS.** CSS của từng màn nạp trước, rồi tới `details.css`, `index.css`, `motion.css`, `shell.css`. Hai luật ngang quyền thì tệp nạp sau thắng.
- **Hai engine bản đồ.** Chỉ gọi hàm có ở cả WeMap GL JS (theo API Mapbox GL v1) và MapLibre. Lời gọi tới engine chỉ nằm trong `src/map`.
- **Chuyển động.** Hiệu ứng nào cũng phải dừng khi tắt biểu tượng sóng hoặc khi máy bật giảm chuyển động. `e2e/phone.spec.ts` kiểm việc này.
- **Hình người là ký hiệu.** Số hình tính từ dân số, chỗ đứng là ngẫu nhiên trong địa bàn. Không dùng chúng cho phép tính nào.
- **Khóa WeMap.** Vite ghép khóa vào `dist` khi build, nên `dist` và `.env` không đưa lên kho mã.
