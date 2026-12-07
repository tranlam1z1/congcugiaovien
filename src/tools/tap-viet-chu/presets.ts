/** Mẫu có sẵn (PRD 4.4): mỗi dòng là một mẫu. */
const letters = (value: string) => value.split(' ').join('\n');

const LOWER = 'a ă â b c d đ e ê g h i k l m n o ô ơ p q r s t u ư v x y';

export const PRESETS = [
  { label: 'Chữ thường', text: letters(LOWER) },
  { label: 'Chữ HOA', text: letters(LOWER.toLocaleUpperCase('vi')) },
  { label: 'Chữ số', text: letters('0 1 2 3 4 5 6 7 8 9') },
  { label: 'Dấu thanh', text: 'a á à ả ã ạ\no ó ò ỏ õ ọ\nư ứ ừ ử ữ ự' },
  { label: 'Âm ghép', text: letters('ch gh gi kh ng ngh nh ph qu th tr') },
  { label: 'Vần', text: letters('an ăn ân on ôn ơn en ên in un') },
  { label: 'Từ', text: 'bà ngoại\nem bé\nhoa sen\ncon đường\nmái trường' },
  {
    label: 'Ca dao',
    text: 'Công cha như núi Thái Sơn\nNghĩa mẹ như nước trong nguồn chảy ra\nMột lòng thờ mẹ kính cha\nCho tròn chữ hiếu mới là đạo con',
  },
];
