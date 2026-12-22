/**
 * Tranh tô màu tự vẽ, chia vùng (PRD 4.7). Khung 100 × 100; vùng sau vẽ đè lên vùng trước.
 * Vùng có `at` là vùng tô được, `at` là chỗ ghi số (phải nằm trong phần không bị che).
 */

export const COLORS = {
  do: { name: 'Đỏ', hex: '#ef5350' },
  cam: { name: 'Cam', hex: '#ffa040' },
  vang: { name: 'Vàng', hex: '#ffe14d' },
  la: { name: 'Xanh lá', hex: '#6cc36c' },
  duong: { name: 'Xanh dương', hex: '#8fd3ff' },
  tim: { name: 'Tím', hex: '#b894f0' },
  hong: { name: 'Hồng', hex: '#ff9ecb' },
  nau: { name: 'Nâu', hex: '#c4905f' },
} as const;
export type ColorId = keyof typeof COLORS;
export const COLOR_IDS = Object.keys(COLORS) as ColorId[];

export type Region = {
  d: string;
  /** 'den': chi tiết tô đen sẵn (mắt, mũi). */
  color: ColorId | 'den';
  at?: readonly [number, number];
  /** Nền trời, mặt đất: bỏ đi khi làm tranh cho bé. */
  background?: boolean;
};

export const THEMES = [
  { id: 'con-vat', name: 'Con vật' },
  { id: 'xe-co', name: 'Xe cộ' },
  { id: 'hoa-qua', name: 'Hoa quả' },
  { id: 'tet', name: 'Tết' },
  { id: 'trung-thu', name: 'Trung thu' },
] as const;
/** 'them': tranh admin tải lên. */
export type ThemeId = (typeof THEMES)[number]['id'] | 'them';

export type Picture = {
  id: string;
  name: string;
  theme: ThemeId;
  regions: Region[];
  /** Nét vẽ thêm trên cùng, không tô. */
  lines?: string;
  /** Khung vẽ khi khác 100 × 100. */
  box?: { x: number; y: number; side: number };
};

type Point = readonly [number, number];

const round = (v: number) => Math.round(v * 100) / 100;
const ellipse = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const poly = (...points: Point[]) => `M${points.map((p) => p.join(' ')).join('L')}Z`;
const around = (cx: number, cy: number, radius: number, degrees: number): Point => [
  round(cx + radius * Math.sin((degrees * Math.PI) / 180)),
  round(cy - radius * Math.cos((degrees * Math.PI) / 180)),
];
const starPoints = (cx: number, cy: number, outer: number, inner: number) =>
  Array.from({ length: 10 }, (_, i) => around(cx, cy, i % 2 ? inner : outer, i * 36));

const region = (d: string, color: Region['color'], at?: Point): Region => ({ d, color, at });
const back = (d: string, color: ColorId, at: Point): Region => ({ d, color, at, background: true });
const sky = (color: ColorId, at: Point) => back(rect(0, 0, 100, 100), color, at);
const ground = (color: ColorId, at: Point, top = 82) =>
  back(`M0 ${top}Q50 ${top - 6} 100 ${top}V100H0Z`, color, at);
const eye = (x: number, y: number, r = 2.4) => region(ellipse(x, y, r), 'den');

/** Bông hoa năm cánh, mỗi cánh một vùng. */
function blossom(cx: number, cy: number, size: number, petal: ColorId, heart: ColorId): Region[] {
  return [
    ...[0, 72, 144, 216, 288].map((angle) => {
      const [x, y] = around(cx, cy, size * 0.95, angle);
      return region(ellipse(x, y, size * 0.68), petal, around(cx, cy, size * 1.15, angle));
    }),
    region(ellipse(cx, cy, size * 0.6), heart, [cx, cy]),
  ];
}

export const PICTURES: Picture[] = [
  {
    id: 'con-ca',
    name: 'Con cá',
    theme: 'con-vat',
    regions: [
      sky('duong', [8, 8]),
      ground('nau', [50, 93], 85),
      region(poly([68, 50], [93, 29], [86, 50], [93, 71]), 'do', [80, 47]),
      region('M34 40Q48 4 62 40Z', 'la', [48, 26.5]),
      region('M34 60Q46 100 60 60Z', 'la', [46.5, 74]),
      region(ellipse(44, 50, 28, 19), 'cam', [40, 50]),
      region('M30 33.6C20 38 16 44 16 50C16 56 20 62 30 66.4C37 56 37 44 30 33.6Z', 'vang', [24, 56]),
      region('M47 31.2C55 42 55 58 47 68.8C52 69 56 68 60 65.5C67 55 67 45 60 34.5C56 32 52 31 47 31.2Z', 'tim', [58, 50]),
      eye(24, 45, 3),
      region(ellipse(14, 24, 6), 'hong', [14, 24]),
      region(ellipse(24, 13, 4.5), 'hong', [24, 13]),
    ],
  },
  {
    id: 'con-meo',
    name: 'Con mèo',
    theme: 'con-vat',
    regions: [
      sky('duong', [8, 8]),
      ground('la', [12, 91]),
      region('M64 80C90 82 96 62 86 48C80 42 74 50 79 54C85 62 82 72 66 68Z', 'cam', [83, 64]),
      region(ellipse(48, 66, 22, 20), 'nau', [31, 68]),
      region(ellipse(48, 70, 11, 13), 'vang', [48, 73]),
      region(poly([28, 30], [28, 4], [47, 15]), 'nau', [32.5, 12.5]),
      region(poly([68, 30], [68, 4], [49, 15]), 'nau', [63.5, 12.5]),
      region(ellipse(48, 32, 21), 'cam', [48, 18]),
      eye(40, 28, 3),
      eye(56, 28, 3),
      region(poly([45, 35], [51, 35], [48, 39]), 'den'),
      region(poly([48, 53], [35, 46], [35, 60]), 'do', [39.5, 53]),
      region(poly([48, 53], [61, 46], [61, 60]), 'do', [56.5, 53]),
      region(ellipse(36, 85, 9, 5.5), 'hong', [36, 85]),
      region(ellipse(60, 85, 9, 5.5), 'hong', [60, 85]),
    ],
    lines: 'M34 38L16 35M34 41L16 45M62 38L80 35M62 41L80 45M42 43Q45 46 48 42Q51 46 54 43',
  },
  {
    id: 'con-buom',
    name: 'Con bướm',
    theme: 'con-vat',
    regions: [
      sky('duong', [50, 10]),
      ground('la', [50, 94], 90),
      region('M48 46C42 14 6 4 6 28C6 46 28 52 48 50Z', 'do', [32, 38]),
      region('M52 46C58 14 94 4 94 28C94 46 72 52 52 50Z', 'do', [68, 38]),
      region('M48 52C26 48 8 62 15 78C24 95 46 80 48 60Z', 'tim', [34, 63]),
      region('M52 52C74 48 92 62 85 78C76 95 54 80 52 60Z', 'tim', [66, 63]),
      region(ellipse(20, 26, 7), 'vang', [20, 26]),
      region(ellipse(80, 26, 7), 'vang', [80, 26]),
      region(ellipse(26, 74, 6), 'hong', [26, 74]),
      region(ellipse(74, 74, 6), 'hong', [74, 74]),
      region(ellipse(50, 52, 4.5, 25), 'nau', [50, 55]),
      region(ellipse(50, 26, 7), 'cam', [50, 26]),
    ],
    lines: 'M47 20Q42 8 35 11M53 20Q58 8 65 11',
  },
  {
    id: 'ga-con',
    name: 'Gà con',
    theme: 'con-vat',
    regions: [
      sky('duong', [10, 40]),
      ground('la', [10, 91], 80),
      region(ellipse(83, 16, 11), 'cam', [83, 16]),
      region('M43 20Q50 0 57 20Z', 'do', [50, 14]),
      region(ellipse(50, 56, 21), 'vang', [50, 59]),
      region(ellipse(50, 32, 16), 'vang', [50, 22]),
      region('M34 50C20 54 22 70 38 67C44 60 42 54 34 50Z', 'cam', [32, 60]),
      region('M66 50C80 54 78 70 62 67C56 60 58 54 66 50Z', 'cam', [70, 57]),
      eye(43, 30),
      eye(57, 30),
      region(poly([42, 35], [58, 35], [50, 46]), 'do', [50, 38.5]),
      region('M24 74L33 66L42 74L50 66L58 74L67 66L76 74C74 90 62 96 50 96C38 96 26 90 24 74Z', 'hong', [50, 84]),
      region(ellipse(88, 86, 7), 'tim', [88, 86]),
    ],
  },
  {
    id: 'con-tho',
    name: 'Con thỏ',
    theme: 'con-vat',
    regions: [
      sky('duong', [10, 30]),
      ground('la', [10, 93], 86),
      region(ellipse(37, 23, 9, 20), 'tim', [37, 8]),
      region(ellipse(61, 23, 9, 20), 'tim', [61, 8]),
      region(ellipse(37, 24, 4.5, 13), 'hong', [37, 20]),
      region(ellipse(61, 24, 4.5, 13), 'hong', [61, 20]),
      region(ellipse(49, 72, 23, 21), 'vang', [32, 74]),
      region(ellipse(49, 76, 11, 13), 'hong', [49, 78]),
      region(ellipse(49, 46, 19), 'nau', [49, 35]),
      eye(42, 43),
      eye(56, 43),
      region(ellipse(49, 50, 3.2, 2.2), 'den'),
      region(ellipse(92, 56, 6, 9), 'la', [92, 53]),
      region(poly([62, 66], [93, 59], [70, 79]), 'cam', [74, 68]),
      region(ellipse(14, 16, 9), 'do', [14, 16]),
    ],
    lines: 'M36 50L20 48M36 53L20 57M62 50L78 46M62 53L78 55M44 56Q49 60 54 56',
  },
  {
    id: 'con-rua',
    name: 'Con rùa',
    theme: 'con-vat',
    regions: [
      sky('duong', [10, 12]),
      ground('vang', [50, 93], 82),
      region(poly([18, 58], [4, 66], [18, 72]), 'la', [11.5, 65.5]),
      region(ellipse(30, 74, 8, 11), 'la', [30, 79]),
      region(ellipse(60, 74, 8, 11), 'la', [60, 79]),
      region(ellipse(81, 53, 13), 'la', [84, 59]),
      eye(85, 48),
      region('M13 66C13 34 30 22 45 22C61 22 76 38 76 66Z', 'nau', [20, 61]),
      region(poly([37, 41], [53, 41], [60, 52], [53, 63], [37, 63], [30, 52]), 'cam', [45, 52]),
      region('M37 41L32 29Q45 20 58 29L53 41Z', 'do', [45, 33]),
      region(ellipse(23, 47, 6.5), 'tim', [23, 47]),
      region(ellipse(67, 47, 6.5), 'hong', [67, 47]),
      region(rect(17, 64, 61, 8), 'vang', [45, 68]),
      region(ellipse(86, 16, 10), 'cam', [86, 16]),
    ],
    lines: 'M86 57Q90 60 93 56',
  },
  {
    id: 'o-to',
    name: 'Ô tô',
    theme: 'xe-co',
    regions: [
      sky('duong', [45, 10]),
      back(rect(0, 76, 100, 24), 'nau', [50, 91]),
      region(ellipse(15, 17, 10), 'vang', [15, 17]),
      region(ellipse(74, 16, 18, 8), 'hong', [74, 16]),
      region('M6 70V54Q6 50 12 50H24L35 32H68L80 50H88Q94 50 94 58V70Z', 'do', [15, 60]),
      region(poly([37, 36], [50, 36], [50, 50], [28, 50]), 'tim', [42, 44]),
      region(poly([54, 36], [66, 36], [76, 50], [54, 50]), 'tim', [62, 44]),
      region(rect(40, 54, 22, 14), 'cam', [51, 61]),
      region(ellipse(25, 72, 11), 'la', [25, 66]),
      region(ellipse(75, 72, 11), 'la', [75, 66]),
      region(ellipse(25, 73, 4), 'den'),
      region(ellipse(75, 73, 4), 'den'),
      region(ellipse(88, 58, 4), 'vang', [88, 58]),
    ],
  },
  {
    id: 'thuyen-buom',
    name: 'Thuyền buồm',
    theme: 'xe-co',
    regions: [
      sky('hong', [10, 10]),
      region(ellipse(83, 18, 11), 'vang', [83, 18]),
      back('M0 72Q12 65 25 72T50 72T75 72T100 72V100H0Z', 'duong', [10, 90]),
      region(rect(48.5, 9, 4, 56), 'den'),
      region(poly([46, 15], [46, 60], [14, 60]), 'do', [35, 49]),
      region(poly([55, 23], [55, 60], [84, 60]), 'cam', [65, 49]),
      region(poly([52.5, 7], [70, 12], [52.5, 18]), 'la', [58, 12.3]),
      region(poly([12, 64], [88, 64], [74, 85], [26, 85]), 'nau', [50, 75]),
      region(ellipse(34, 73, 5.5), 'vang', [34, 73]),
      region(ellipse(66, 73, 5.5), 'tim', [66, 73]),
    ],
    lines: 'M62 30Q66 25 70 30Q74 25 78 30M20 22Q24 17 28 22Q32 17 36 22',
  },
  {
    id: 'ten-lua',
    name: 'Tên lửa',
    theme: 'xe-co',
    regions: [
      sky('tim', [10, 50]),
      region(poly(...starPoints(17, 19, 12, 6)), 'vang', [17, 19]),
      region(poly(...starPoints(84, 78, 12, 6)), 'vang', [84, 78]),
      region(ellipse(82, 22, 12), 'cam', [82, 17]),
      region(poly([37, 50], [19, 78], [37, 70]), 'la', [31, 69]),
      region(poly([63, 50], [81, 78], [63, 70]), 'la', [69, 69]),
      region('M50 4C65 16 67 40 64 68H36C33 40 35 16 50 4Z', 'hong', [50, 58]),
      region('M50 4C56 9 59.5 15 61.5 22H38.5C40.5 15 44 9 50 4Z', 'do', [50, 16]),
      region(ellipse(50, 36, 9.5), 'duong', [50, 36]),
      region(poly([39, 68], [61, 68], [57, 77], [43, 77]), 'nau', [50, 72.5]),
      region('M43 77C34 87 45 90 50 99C55 90 66 87 57 77Z', 'cam', [50, 85]),
    ],
    lines: 'M68 27C76 34 92 24 98 14',
  },
  {
    id: 'xe-tai',
    name: 'Xe tải',
    theme: 'xe-co',
    regions: [
      sky('duong', [57, 10]),
      back(rect(0, 76, 100, 24), 'nau', [50, 92]),
      region(ellipse(28, 15, 19, 9), 'hong', [28, 15]),
      region(ellipse(84, 16, 10), 'vang', [84, 16]),
      region(rect(4, 28, 58, 10), 'cam', [33, 33]),
      region(rect(4, 38, 58, 12), 'vang', [33, 44]),
      region(rect(4, 50, 58, 22), 'cam', [33, 60]),
      region(poly([64, 42], [82, 42], [95, 57], [95, 72], [64, 72]), 'do', [71, 64]),
      region(poly([68, 46], [80, 46], [89, 57], [68, 57]), 'tim', [75, 52]),
      region(ellipse(18, 75, 10), 'la', [18, 75]),
      region(ellipse(43, 75, 10), 'la', [43, 75]),
      region(ellipse(80, 75, 10), 'la', [80, 75]),
    ],
  },
  {
    id: 'bong-hoa',
    name: 'Bông hoa',
    theme: 'hoa-qua',
    regions: [
      sky('duong', [10, 10]),
      ground('la', [10, 92], 86),
      region(rect(46.5, 45, 7, 40), 'la', [50, 66]),
      region('M47 74C36 56 18 62 18 62C22 80 40 82 47 74Z', 'la', [31, 70]),
      region('M53 70C64 52 82 58 82 58C78 76 60 78 53 70Z', 'la', [69, 66]),
      ...blossom(50, 31, 17, 'do', 'vang'),
      region(poly([32, 80], [68, 80], [61, 97], [39, 97]), 'cam', [50, 89]),
      region(ellipse(86, 14, 9), 'tim', [86, 14]),
    ],
  },
  {
    id: 'qua-tao',
    name: 'Quả táo',
    theme: 'hoa-qua',
    regions: [
      sky('duong', [86, 12]),
      back(rect(0, 80, 100, 20), 'nau', [12, 92]),
      region(ellipse(50, 82, 42, 11), 'tim', [16, 82]),
      region('M50 32C40 22 15 25 15 50C15 71 34 88 50 80C66 88 85 71 85 50C85 25 60 22 50 32Z', 'do', [48, 66]),
      region(ellipse(30, 46, 7, 11), 'hong', [30, 46]),
      region('M47 33C47 22 51 15 58 10L63 15C56 20 54 26 54 33Z', 'den'),
      region('M55 23C62 7 82 11 86 17C76 32 62 31 55 23Z', 'la', [70, 20]),
      region(ellipse(64, 56, 6.5), 'vang', [64, 56]),
      region(ellipse(74, 51, 6.5), 'cam', [74.5, 51]),
      region(ellipse(14, 17, 10), 'vang', [14, 17]),
    ],
  },
  {
    id: 'dua-hau',
    name: 'Dưa hấu',
    theme: 'hoa-qua',
    regions: [
      sky('duong', [50, 29]),
      region(ellipse(44, 14, 9, 6), 'hong', [44, 14]),
      back(rect(0, 84, 100, 16), 'nau', [10, 93]),
      region(ellipse(16, 17, 10), 'cam', [16, 17]),
      region(ellipse(76, 18, 17, 8), 'tim', [76, 18]),
      region('M5 36C8 74 30 94 50 94C70 94 92 74 95 36Z', 'la', [50, 88.5]),
      region('M13 36C17 67 34 83 50 83C66 83 83 67 87 36Z', 'vang', [50, 77]),
      region('M22 36C26 59 39 71 50 71C61 71 74 59 78 36Z', 'do', [50, 57]),
      region(ellipse(36, 45, 2, 3), 'den'),
      region(ellipse(50, 42, 2, 3), 'den'),
      region(ellipse(64, 45, 2, 3), 'den'),
    ],
  },
  {
    id: 'banh-chung',
    name: 'Bánh chưng',
    theme: 'tet',
    regions: [
      sky('hong', [50, 12]),
      back(rect(0, 78, 100, 22), 'nau', [8, 93]),
      region(ellipse(50, 82, 44, 11), 'tim', [50, 88.5]),
      region(rect(22, 26, 25, 25), 'la', [33, 37]),
      region(rect(53, 26, 25, 25), 'la', [67, 37]),
      region(rect(22, 57, 25, 25), 'la', [33, 70]),
      region(rect(53, 57, 25, 25), 'la', [67, 70]),
      region(rect(46, 26, 8, 28), 'vang', [50, 34]),
      region(rect(46, 54, 8, 28), 'vang', [50, 74]),
      region(rect(22, 50, 28, 8), 'vang', [32, 54]),
      region(rect(50, 50, 28, 8), 'vang', [68, 54]),
      region(ellipse(50, 54, 9), 'do', [50, 54]),
      ...blossom(87, 15, 7, 'cam', 'do'),
      ...blossom(13, 15, 7, 'cam', 'do'),
    ],
  },
  {
    id: 'hoa-mai',
    name: 'Hoa mai',
    theme: 'tet',
    regions: [
      sky('duong', [50, 8]),
      region('M2 90C28 80 42 64 54 51C68 38 80 30 96 20L99 26C83 37 72 45 62 55C50 70 34 88 8 98Z', 'nau', [31, 78]),
      region('M44 60C30 52 28 40 28 40C42 40 48 50 48 56Z', 'la', [37, 48]),
      region('M68 48C82 52 86 64 86 64C72 66 64 58 64 52Z', 'la', [76, 58]),
      ...blossom(21, 22, 11, 'vang', 'cam'),
      ...blossom(66, 24, 10, 'vang', 'cam'),
      ...blossom(62, 80, 11, 'vang', 'cam'),
      region(ellipse(90, 44, 6), 'hong', [90, 44]),
      region(ellipse(14, 60, 6), 'hong', [14, 60]),
    ],
  },
  {
    id: 'li-xi',
    name: 'Bao lì xì',
    theme: 'tet',
    regions: [
      sky('vang', [8, 50]),
      region(rect(24, 10, 52, 80), 'do', [32, 52]),
      region(poly([24, 10], [76, 10], [50, 38]), 'cam', [50, 18]),
      region(ellipse(50, 38, 11), 'vang', [50, 38]),
      region(ellipse(50, 68, 15), 'hong', [50, 58]),
      region(rect(44, 62, 12, 12), 'tim', [50, 68]),
      ...blossom(12, 16, 7, 'hong', 'do'),
      ...blossom(88, 80, 7, 'hong', 'do'),
      region(ellipse(87, 20, 8), 'la', [87, 20]),
      region(ellipse(12, 82, 8), 'la', [12, 82]),
    ],
    lines: 'M30 82H70',
  },
  {
    id: 'den-ong-sao',
    name: 'Đèn ông sao',
    theme: 'trung-thu',
    regions: [
      sky('tim', [9, 13]),
      region(ellipse(87, 13, 10), 'vang', [87, 13]),
      region(rect(45, 62, 6, 37), 'nau', [48, 92]),
      region(ellipse(48, 47, 40), 'duong', [20, 30]),
      ...(() => {
        const p = starPoints(48, 47, 38, 15);
        const tips = [0, 2, 4, 6, 8].map((i) =>
          region(poly(p[(i + 9) % 10]!, p[i]!, p[i + 1]!), i % 4 ? 'vang' : 'do', around(48, 47, 21, i * 36)),
        );
        const heart = region(poly(p[1]!, p[3]!, p[5]!, p[7]!, p[9]!), 'cam', [48, 47]);
        return [...tips, heart];
      })(),
      region(poly([12, 66], [20, 84], [6, 84]), 'la', [12.5, 79]),
      region(poly([84, 66], [92, 84], [76, 84]), 'la', [84, 79]),
    ],
    lines: 'M12 66L22 58M84 66L74 58',
  },
  {
    id: 'den-long',
    name: 'Đèn lồng',
    theme: 'trung-thu',
    regions: [
      sky('duong', [10, 12]),
      region(poly([42, 76], [58, 76], [66, 98], [34, 98]), 'la', [50, 90]),
      region(ellipse(50, 46, 36, 30), 'do', [20, 46]),
      region(ellipse(50, 46, 23, 30), 'cam', [33, 46]),
      region(ellipse(50, 46, 10, 30), 'hong', [50, 46]),
      region(rect(34, 10, 32, 9), 'vang', [50, 14.5]),
      region(rect(34, 73, 32, 9), 'vang', [50, 77.5]),
      region(poly(...starPoints(85, 15, 11, 5.5)), 'tim', [85, 15]),
      region(poly(...starPoints(14, 83, 11, 5.5)), 'tim', [14, 83]),
    ],
    lines: 'M50 1V10M42 82L38 96M50 82V97M58 82L62 96',
  },
  {
    id: 'banh-trung-thu',
    name: 'Bánh trung thu',
    theme: 'trung-thu',
    regions: [
      sky('duong', [10, 40]),
      back(rect(0, 78, 100, 22), 'nau', [8, 93]),
      region(ellipse(50, 76, 46, 18), 'tim', [50, 90]),
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
        const [x, y] = around(50, 49, 26, angle);
        return region(ellipse(x, y, 10.5), 'vang', around(50, 49, 31.5, angle));
      }),
      region(ellipse(50, 49, 26), 'cam', around(50, 49, 22, 45)),
      ...[0, 90, 180, 270].map((angle) => {
        const [x, y] = around(50, 49, 10, angle);
        return region(ellipse(x, y, 7), 'do', around(50, 49, 12, angle));
      }),
      region(ellipse(50, 49, 6), 'la', [50, 49]),
      region(ellipse(88, 12, 9), 'hong', [88, 12]),
    ],
  },
];

export const getPicture = (id: string) => PICTURES.find((p) => p.id === id) ?? PICTURES[0]!;
