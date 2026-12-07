/** Ngữ liệu tự viết cho phiếu Luyện từ và câu (PRD 4.1), không chép sách. */

export const GROUPS = ['su-vat', 'hoat-dong', 'dac-diem'] as const;
export type Group = (typeof GROUPS)[number];

export const GROUP_LABEL: Record<Group, string> = {
  'su-vat': 'Từ chỉ sự vật',
  'hoat-dong': 'Từ chỉ hoạt động',
  'dac-diem': 'Từ chỉ đặc điểm',
};

export const TOPICS = {
  'truong-hoc': {
    label: 'Trường học',
    words: {
      'su-vat': 'bảng, phấn, bàn ghế, cặp sách, thầy giáo, sân trường, quyển vở, thước kẻ',
      'hoat-dong': 'đọc, viết, vẽ, hát, giảng bài, phát biểu, xếp hàng, nhảy dây',
      'dac-diem': 'chăm chỉ, ngoan ngoãn, rộng rãi, sạch sẽ, mới tinh, thẳng tắp, vui vẻ, đỏ thắm',
    },
  },
  'gia-dinh': {
    label: 'Gia đình',
    words: {
      'su-vat': 'ông bà, bố mẹ, em bé, ngôi nhà, mâm cơm, cái quạt, chiếc giường, tủ sách',
      'hoat-dong': 'nấu cơm, quét nhà, rửa bát, tưới cây, trông em, kể chuyện, gấp quần áo, chăm sóc',
      'dac-diem': 'hiền hậu, ấm áp, gọn gàng, đảm đang, bụ bẫm, thơm ngon, yên vui, hiếu thảo',
    },
  },
  'thien-nhien': {
    label: 'Thiên nhiên',
    words: {
      'su-vat': 'mặt trời, đám mây, dòng sông, ngọn núi, cánh đồng, con chim, bông hoa, hàng cây',
      'hoat-dong': 'chảy, bay, hót, nở, mọc, lặn, đung đưa, bơi lội',
      'dac-diem': 'xanh biếc, trong vắt, bát ngát, cao vút, rực rỡ, mát mẻ, hiền hòa, lấp lánh',
    },
  },
} as const;

export type Topic = keyof typeof TOPICS;

/** Dấu câu cần điền được đặt trong ngoặc vuông. */
export const PUNCTUATION = [
  'Hôm nay trời đẹp quá[!]',
  'Bạn đã làm xong bài tập chưa[?]',
  'Mẹ đi chợ mua cá[,] rau và trái cây[.]',
  'Buổi sáng[,] em thức dậy từ rất sớm[.]',
  'Ôi[,] bông hoa này thơm quá[!]',
  'Nhà bạn ở đâu[?]',
  'Lan[,] Mai và Hoa là đôi bạn thân[.]',
  'Trên cành cây[,] chim hót líu lo[.]',
  'Chúc mừng sinh nhật bạn[!]',
  'Ai đã trực nhật lớp hôm nay[?]',
  'Em luôn vâng lời ông bà[,] cha mẹ[.]',
  'Mùa hè[,] hoa phượng nở đỏ rực[.]',
  'Con đường đến trường rợp bóng cây xanh[.]',
  'Vì trời mưa to[,] chúng em phải nghỉ đá bóng[.]',
  'Cậu thích đọc truyện gì nhất[?]',
  'A[,] mẹ đã về[!]',
];

export const PATTERNS = [
  { name: 'Ai là gì?', sample: 'Mẹ em là bác sĩ.', hints: ['bạn thân', 'bố em', 'trường em', 'cô giáo', 'quyển sách'] },
  { name: 'Ai làm gì?', sample: 'Bé đang tưới cây.', hints: ['các bạn', 'bà em', 'chú mèo', 'bác nông dân', 'em trai'] },
  { name: 'Ai thế nào?', sample: 'Bầu trời rất xanh.', hints: ['dòng sông', 'bạn Nam', 'sân trường', 'chiếc cặp', 'chú chó'] },
];

export const ANTONYMS: [string, string][] = [
  ['cao', 'thấp'], ['to', 'nhỏ'], ['nhanh', 'chậm'], ['nóng', 'lạnh'], ['vui', 'buồn'],
  ['dài', 'ngắn'], ['sáng', 'tối'], ['sạch', 'bẩn'], ['chăm chỉ', 'lười biếng'], ['hiền', 'dữ'],
  ['rộng', 'hẹp'], ['nặng', 'nhẹ'], ['khỏe', 'yếu'], ['mới', 'cũ'], ['đông', 'vắng'], ['cứng', 'mềm'],
];

export const SYNONYMS: [string, string][] = [
  ['chăm chỉ', 'siêng năng'], ['xinh', 'đẹp'], ['to', 'lớn'], ['bé', 'nhỏ'], ['vui', 'mừng'],
  ['đất nước', 'tổ quốc'], ['bố', 'cha'], ['mẹ', 'má'], ['hiền', 'lành'], ['nhìn', 'ngắm'],
  ['giúp đỡ', 'hỗ trợ'], ['chậm chạp', 'lề mề'], ['can đảm', 'dũng cảm'], ['yêu', 'thương'],
  ['xơi', 'ăn'], ['rộng lớn', 'bao la'],
];
