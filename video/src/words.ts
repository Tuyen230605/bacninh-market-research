/**
 * Every word that the film itself writes on the picture, by scene. Words inside the app's own pages belong to the app and are not here.
 * Change a line here, or in the workbench, where each scene offers the same fields. A line break is `\n`.
 */
export const WORDS = {
  hook: { count: 'xã,\nphường', trips: 'buổi\nkhảo sát' },
  problem: { a: 'ĐÔNG\nNGƯỜI', aPlace: 'Phường Bắc Giang', b: 'TIỆN\nĐƯỜNG', bPlace: 'Phường Từ Sơn', c: 'KÍN\nĐỐI THỦ', cPlace: 'Phường Kinh Bắc' },
  reveal: { name: 'Bắc Ninh', under: 'Market Research', line: 'WebGIS chọn nơi khảo sát mặt bằng bán lẻ' },
  features: {
    people: 'Khách ở đâu?', crowded: 'P. Bắc Giang', empty: 'Xã Biên Sơn',
    roads: 'Lối nào dẫn tới?', roadsNote: 'km đường trong bản đồ', alley: 'vẽ tới từng con ngõ',
    places: 'Quanh đó có gì?', placesNote: 'điểm\nquan tâm',
    sites: 'Ai tan ca gần đó?', zones: 'khu, cụm\ncông nghiệp', firms: 'cơ sở\ntrong mẫu',
    pinPeople: 'Phường Bắc Giang', pinAlley: 'Ngõ 215 Thiên Đức', pinRing: 'Trong vòng 1 km', pinZone: 'KCN Quế Võ',
  },
  action: { title: 'Đối thủ trong 1 km', left: 'Kinh Bắc', right: 'Phương Liễu', note: 'cửa hàng đã ghi nhận trên bản đồ' },
  value: { one: 'Thiếu thì', two: 'nói thiếu' },
  taste: {},
  finale: {
    first: 'Phương Liễu', second: 'Kinh Bắc', name: 'Bắc Ninh', under: 'Market Research', button: 'Bắt đầu hành trình',
    credits: 'Dữ liệu và bản đồ © OpenStreetMap contributors © CARTO · Dân số: CV 2896/BNV-CQĐP, bảng của Wikipedia (CC BY-SA 4.0) · Giọng đọc tổng hợp',
  },
}
export type Words<K extends keyof typeof WORDS> = Partial<(typeof WORDS)[K]>
/** What each field is, for the workbench. */
export const FIELD: Record<string, Record<string, string>> = {
  hook: { count: 'Cạnh số 99', trips: 'Cạnh số 2' },
  problem: { a: 'Mảnh 1: chữ lớn', aPlace: 'Mảnh 1: tên nơi', b: 'Mảnh 2: chữ lớn', bPlace: 'Mảnh 2: tên nơi', c: 'Mảnh 3: chữ lớn', cPlace: 'Mảnh 3: tên nơi' },
  reveal: { name: 'Tên sản phẩm, dòng 1', under: 'Tên sản phẩm, dòng 2', line: 'Câu giới thiệu' },
  features: {
    people: 'Thẻ 1: câu hỏi', crowded: 'Thẻ 1: nơi đông', empty: 'Thẻ 1: nơi thưa',
    roads: 'Thẻ 2: câu hỏi', roadsNote: 'Thẻ 2: dưới con số', alley: 'Thẻ 2: dòng cuối',
    places: 'Thẻ 3: câu hỏi', placesNote: 'Thẻ 3: cạnh con số',
    sites: 'Thẻ 4: câu hỏi', zones: 'Thẻ 4: dòng 1', firms: 'Thẻ 4: dòng 2',
    pinPeople: 'Nhãn: nơi đông dân', pinAlley: 'Nhãn: con ngõ', pinRing: 'Nhãn: vòng bán kính', pinZone: 'Nhãn: khu công nghiệp',
  },
  action: { title: 'Bảng tỉ số: tiêu đề', left: 'Bảng tỉ số: bên trái', right: 'Bảng tỉ số: bên phải', note: 'Bảng tỉ số: ghi chú' },
  value: { one: 'Chữ lớn, dòng 1', two: 'Chữ lớn, dòng 2' },
  taste: {},
  finale: { first: 'Nơi số 1', second: 'Nơi số 2', name: 'Tên sản phẩm, dòng 1', under: 'Tên sản phẩm, dòng 2', button: 'Lời kêu gọi', credits: 'Nguồn dữ liệu' },
}
