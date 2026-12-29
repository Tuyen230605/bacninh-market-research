import type { Scene } from '../../map/TourScene'
import type { TourData } from '../../stage/data'
import { clamp } from '../../stage/view'
import type { Wipe } from './wipes'

export type LngLat = [number, number]
export interface Dish {
  id: string
  name: string
  /** Name on the overview, where twelve of them share the map. */
  short: string
  /** Ward after the 2025 merger, and its official code. */
  ward: string
  code: string
  at: LngLat
  line: string
  source: string
  /** The cut that leaves this dish. */
  wipe: Wipe
}

/** Specialities in film order: down the old Bắc Ninh plain, north into the hills, then east along the Lục Nam river. */
export const DISHES: Dish[] = [
  { id: 'quanho', name: 'Quan họ làng Diềm', short: 'Quan họ', ward: 'Phường Kinh Bắc', code: '09187', at: [106.04972, 21.2132], wipe: 'waves',
    line: 'Làng duy nhất có đền thờ Vua Bà, thủy tổ quan họ.', source: 'https://nhandan.vn/post-800187.html' },
  { id: 'tranh', name: 'Tranh Đông Hồ', short: 'Tranh Đông Hồ', ward: 'Phường Thuận Thành', code: '09400', at: [106.07489, 21.07043], wipe: 'blocks',
    line: 'UNESCO ghi danh di sản cần bảo vệ khẩn cấp ngày 9/12/2025.', source: 'https://daibieunhandan.vn/unesco-dua-nghe-lam-tranh-dan-gian-dong-ho-vao-danh-sach-di-san-can-bao-ve-khan-cap-10399805.html' },
  { id: 'nem', name: 'Nem Bùi', short: 'Nem Bùi', ward: 'Phường Ninh Xá', code: '09445', at: [106.09865, 21.01675], wipe: 'powder',
    line: 'Thịt lợn và bì trộn thính gạo rang, ăn với lá sung.', source: 'https://www.bacninh.gov.vn/web/english/news/-/details/1090513/nem-making-craft-in-bui-village-thuan-thanh-25919425' },
  { id: 'phuthe', name: 'Bánh phu thê Đình Bảng', short: 'Bánh phu thê', ward: 'Phường Từ Sơn', code: '09367', at: [105.95176, 21.10824], wipe: 'fold',
    line: 'Nếp cái hoa vàng, nước dành dành, nhân đậu xanh và dừa.', source: 'https://www.vietnamplus.vn/banh-phu-the-bac-ninh-giu-nghe-truyen-thong-nang-tam-san-pham-ocop-post1137382.vnp' },
  { id: 'banhte', name: 'Bánh tẻ làng Chờ', short: 'Bánh tẻ', ward: 'Phường Yên Phong', code: '09193', at: [105.95572, 21.19457], wipe: 'rolls',
    line: 'Bột gạo tẻ, nhân thịt và mộc nhĩ, gói lá dong.', source: 'https://nhandan.vn/deo-thom-banh-te-lang-cho-post978491.html' },
  { id: 'ruou', name: 'Rượu làng Vân', short: 'Rượu làng Vân', ward: 'Phường Vân Hà', code: '07798', at: [106.0385, 21.2135], wipe: 'pour',
    line: 'Nấu từ nếp cái hoa vàng với men gia truyền.', source: 'https://vinwonders.com/vi/wonderpedia/news/ruou-lang-van-bac-ninh/' },
  { id: 'ga', name: 'Gà đồi Yên Thế', short: 'Gà đồi Yên Thế', ward: 'Xã Yên Thế', code: '07288', at: [106.13227, 21.47514], wipe: 'sunrise',
    line: 'Gà thả đồi, mang nhãn hiệu chứng nhận của Yên Thế.', source: 'https://special.nhandan.vn/ga-doi-Yen-The-tinh-hoa-vung-ban-son-dia-Bac-Giang/index.html' },
  { id: 'che', name: 'Chè Bản Ven', short: 'Chè Bản Ven', ward: 'Xã Xuân Lương', code: '07246', at: [106.11021, 21.58263], wipe: 'leaves',
    line: 'Nước xanh vàng màu mật ong, vị đậm. Đạt OCOP 4 sao.', source: 'https://nhandan.vn/ocop/che-xanh-ban-ven-prod879.html' },
  { id: 'banhda', name: 'Bánh đa Kế', short: 'Bánh đa Kế', ward: 'Phường Bắc Giang', code: '07210', at: [106.2236, 21.2846], wipe: 'crack',
    line: 'Bánh to, dày, nướng vàng ruộm, phủ vừng thơm.', source: 'https://vnexpress.net/banh-da-lang-ke-2358078.html' },
  { id: 'vai', name: 'Vải thiều Lục Ngạn', short: 'Vải thiều', ward: 'Xã Lục Ngạn', code: '07582', at: [106.67832, 21.38483], wipe: 'fruit',
    line: 'Nông sản Việt đầu tiên được Nhật Bản bảo hộ chỉ dẫn địa lý, năm 2021.', source: 'https://tuoitre.vn/vai-thieu-luc-ngan-duoc-nhat-ban-cap-bang-bao-ho-chi-dan-dia-ly-20210316202354705.htm' },
  { id: 'my', name: 'Mỳ Chũ', short: 'Mỳ Chũ', ward: 'Xã Nam Dương', code: '07603', at: [106.58702, 21.31471], wipe: 'strands',
    line: 'Mỳ gạo làng Thủ Dương, hơn 300 hộ cùng làm.', source: 'https://tuoitre.vn/am-thuc/kham-pha-lang-mi-chu-luc-ngan-963327.htm' },
  { id: 'gom', name: 'Gốm Phù Lãng', short: 'Gốm Phù Lãng', ward: 'Phường Phù Lãng', code: '09292', at: [106.2555, 21.14986], wipe: 'wheel',
    line: 'Đất sét đỏ, men da lươn, nung bằng lò củi.', source: 'https://nhandan.vn/gom-phu-lang-xua-va-nay-post501864.html' },
]

/** Stop 0 is the whole province with all pictures, stop n is dish n. */
export const STOPS = DISHES.length + 1
export const wipeOf = (stop: number): Wipe => (stop ? DISHES[stop - 1].wipe : 'sheets')

/** The way through the villages as one round trip. */
const thread = [...DISHES, DISHES[0]].map((d) => d.at)
const bare: Scene = { layers: ['prov'], lead: null }
export function sceneOf(stop: number, data: Pick<TourData, 'byCode' | 'frame'>): Scene {
  const dish = DISHES[stop - 1]
  if (!dish) return { ...bare, night: { stand: null, thread, view: 'all' } }
  // The ward fills the same part of the picture, whether it is a small town ward or a wide mountain commune.
  const box = data.byCode.get(dish.code)?.box ?? [0, 0, 0, 0]
  const km = clamp((Math.max(box[2] - box[0], box[3] - box[1]) / data.frame.km) * 1.9, 13, 34)
  // Every other shot looks from the other side, so that the cut also turns the ground.
  return { ...bare, origin: dish.at, night: { stand: dish.code, thread, view: { at: dish.at, km, pitch: 54, bearing: stop % 2 ? -18 : 16 } } }
}
