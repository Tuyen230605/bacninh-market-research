# WeMap SDK – tích hợp (TECH §2)

> Trạng thái: **đã tích hợp WeMap GL JS `wemap-gl-js@0.0.4`**; chờ access token để chụp minh chứng nền WeMap.

## 1. SDK
| | |
|---|---|
| Sản phẩm | WeMap GL JS – Trung tâm FIMO, ĐH Công nghệ – ĐHQG Hà Nội |
| Gói | npm `wemap-gl-js` (publisher `wemap.asia`, mã nguồn `github.com/1fimo/WeMap-GL-JS`), xây trên Mapbox GL JS |
| Tài liệu | https://github.com/WEMAP-Project/WeMap-Documents (thư mục `docs/web-sdk`) |
| Khởi tạo (theo tài liệu) | `new wemapgl.Map({ accessToken, container, center, zoom, style? })`, style mặc định `wemap://osm-bright/style.json` |
| Hạ tầng | `https://apis.wemap.asia/v2` – không có/sai token → **401** (đã kiểm chứng) |
| Token | không có trang tự đăng ký; xin giảng viên hoặc FIMO: contact@fimo.vn, (+84) 947.28.09.17 |

Không dùng: tài liệu cũ `wemapgl.WeMap({key})` (repo WeMap-SDK-Documents, lưu trữ từ 2020); getwemap.com là Wemap của Pháp, khác sản phẩm.

## 2. Tích hợp trong code
- `frontend/src/map/MapAdapter.ts` – contract nội bộ (TECH §2); component không gọi SDK trực tiếp.
- `frontend/src/map/GLMapAdapter.ts`:
  - có `VITE_WEMAP_ACCESS_TOKEN` → `import('wemap-gl-js')` (chunk riêng, chỉ tải khi có token) → `new wemapgl.Map({ accessToken, style })`; 6 lớp nghiệp vụ thêm bằng `addSource/addLayer` GeoJSON, highlight bằng `setFeatureState`, popup `wemapgl.Popup`, control `NavigationControl/ScaleControl/AttributionControl`;
  - khác biệt API đã xử lý: `getClusterExpansionZoom` (callback ở WeMap, Promise ở MapLibre), `preserveDrawingBuffer` (xuất PNG), font nhãn lấy theo style nền (glyph server WeMap);
  - WeMap trả lỗi token/mạng trong 12 s → tự chuyển MapLibre + CARTO, nhãn “Nền dự phòng (WeMap lỗi token/mạng)”, tooltip ghi lý do.
- Cấu hình: `frontend/.env` → `VITE_WEMAP_ACCESS_TOKEN`, tùy chọn `VITE_WEMAP_STYLE`; sau đó `npm run build`.

## 3. Kiểm chứng (18/12/2026)
| # | Kiểm tra | Kết quả |
|---|---|---|
| 1 | Không token → nền dự phòng, nhãn rõ, 7/7 E2E | ✅ |
| 2 | Token giả → SDK tải, gọi `apis.wemap.asia`, bị từ chối → tự chuyển nền dự phòng, dữ liệu đầy đủ | ✅ |
| 3 | Token thật (21/12/2026) → nhãn “Bản đồ: WeMap GL JS”, style `wemap://osm-bright` 200 OK, nền WeMap + 6 lớp hiển thị | ✅ (chụp lại minh chứng bằng Chrome thường) |
| 4 | Hạn token, giới hạn domain (localhost/127.0.0.1), quota, giấy phép gói | ☐ hỏi FIMO khi xin token |

Lưu ý: `package.json` của gói ghi “SEE LICENSE IN LICENSE.txt” nhưng gói không kèm file này; bundle mang ghi chú bản quyền Mapbox GL JS. Dùng cho mục đích học tập – xác nhận điều khoản với FIMO khi xin token.

## 4. Ghi chú vận hành
- Tường lửa của `apis.wemap.asia` chặn trình duyệt tự động (Chrome headless → HTTP 403). Vì vậy E2E (Playwright) chạy trên nền dự phòng và bỏ qua lỗi console từ WeMap; người dùng mở bằng Chrome/Edge/Firefox bình thường sẽ thấy nền WeMap.
- CSS của SDK (`wemap-gl.css`) nạp sau CSS của app và đặt `position: relative` cho container → đã ghi đè bằng `.map.mapboxgl-map { position: absolute; inset: 0 }`.
- Token nằm trong `frontend/.env` (không commit). Token được build vào JS phía trình duyệt – đây là public token, nên giới hạn theo domain nếu WeMap hỗ trợ.

