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
  - WeMap trả lỗi token/mạng trong 12 s → tự chuyển MapLibre + CARTO, nhãn “Dự phòng · Lỗi WeMap”, tooltip ghi lý do.
- Cấu hình: `frontend/.env` → `VITE_WEMAP_ACCESS_TOKEN`, tùy chọn `VITE_WEMAP_STYLE`; sau đó `npm run build`.

## 3. Kiểm chứng (18/12/2026)
| # | Kiểm tra | Kết quả |
|---|---|---|
| 1 | Không token → nền dự phòng, nhãn rõ, 7/7 E2E | ✅ |
| 2 | Token giả → SDK tải, gọi `apis.wemap.asia`, bị từ chối → tự chuyển nền dự phòng, dữ liệu đầy đủ | ✅ |
| 3 | Token thật → nhãn “WeMap GL JS”, 6 lớp, popup, cluster, highlight, xuất PNG | ☐ chờ token |
| 4 | Hạn token, giới hạn domain (localhost/127.0.0.1), quota, giấy phép gói | ☐ hỏi FIMO khi xin token |

Lưu ý: `package.json` của gói ghi “SEE LICENSE IN LICENSE.txt” nhưng gói không kèm file này; bundle mang ghi chú bản quyền Mapbox GL JS. Dùng cho mục đích học tập – xác nhận điều khoản với FIMO khi xin token.


## 4. Kiểm tra khi có khóa

Chỉ dùng khóa dành cho trình duyệt. Giá trị `VITE_*` được đóng vào bản build và có thể đọc được từ trình duyệt. Giới hạn domain và quota theo hướng dẫn của đơn vị cấp khóa. Không gửi tệp cấu hình lên Git.

1. Điền `VITE_WEMAP_ACCESS_TOKEN` vào `frontend/.env` và kiểm tra style theo tài liệu đi kèm khóa. Nếu SDK được cấp khác gói hiện tại, cập nhật duy nhất nhánh WeMap trong adapter trước khi nghiệm thu.
2. Từ thư mục gốc, chạy lệnh dưới đây khi máy đã có môi trường Python và thư viện frontend. Dùng cổng 8000 trống để tránh kiểm tra nhầm bản cũ.

```bash
(cd frontend && npm run build && REQUIRE_WEMAP=1 E2E_EVIDENCE=../docs/testing/evidence/wemap npm run e2e -- --workers=1)
```

3. Các bài kiểm thử mới sẽ yêu cầu nhãn **WeMap GL JS** nếu đặt `REQUIRE_WEMAP=1`. Kiểm tra thêm bằng mắt rằng nền có địa danh và đường, style và tile của WeMap trả về thành công, nút chuyển lớp, chọn xã, cụm, tra cứu DN, bán kính A/B và xuất PNG hoạt động. Không chụp URL chứa token.
4. Thử lại không có khóa và khi từ chối cấp quyền để kiểm tra dự phòng. Lưu ảnh riêng, ghi ngày và môi trường. [Ảnh ngày 21/12](../testing/evidence/audit/) chứng minh nhánh MapLibre.
