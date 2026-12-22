/** Nội dung admin thêm vào kho có sẵn (PRD mục 6). API lỗi hoặc chưa bật tài khoản thì chỉ dùng kho trong code. */
import { useEffect, useMemo } from 'react';
import { ACCOUNTS } from './access';
import { api } from './account';
import { useLocalState } from './storage/useLocalState';

const LEVEL = '(tot|dat|chua)';

/** Khớp KINDS ở server/bank.js. `group` kiểm nhóm viết đúng, để dòng không bị bỏ qua mà admin không biết. */
export const BANK_KINDS = {
  'nhan-xet': {
    label: 'Nhận xét học sinh',
    hint: 'Nhóm: "mo-dau tot|dat|cg", "than chung|toan|tieng-viet|tieng-anh|khac tot|dat|chua", "loi-khuyen tot|dat|chua". Trong câu: {X}, {x} là cách xưng hô, {môn} là tên môn.',
    group: new RegExp(`^(mo-dau (tot|dat|cg)|than (chung|toan|tieng-viet|tieng-anh|khac) ${LEVEL}|loi-khuyen ${LEVEL})$`),
  },
  'loi-van': {
    label: 'Toán lời văn',
    hint: 'Nhóm là dạng: them, bot, nhieu-hon, it-hon, gap, giam, chia-deu. Nội dung: đề | câu trả lời. Biến: {tên} {bạn} {a} {b} {vật}. Với giam và chia-deu, {a} là số lớn, {b} là số lần hoặc số bạn.',
    group: /^(them|bot|nhieu-hon|it-hon|gap|giam|chia-deu)$/,
  },
  'cau-hoi': { label: 'Câu hỏi trò chơi', hint: 'Nhóm là tên bộ. Nội dung như ô “Bộ câu hỏi” của trò chơi ôn tập.', group: /./ },
  'tu-tieng-viet': { label: 'Từ tiếng Việt', hint: 'Nhóm là chủ đề. Mỗi dòng một từ.', group: /./ },
  'cau-tieng-viet': { label: 'Câu tiếng Việt', hint: 'Nhóm là chủ đề. Mỗi dòng một câu.', group: /./ },
  'thu-moi': { label: 'Mẫu thư mời', hint: 'Nhóm là tên mẫu. Nội dung tối đa 500 ký tự.', group: /./ },
  'danh-hieu': { label: 'Danh hiệu giấy khen', hint: 'Nhóm để trống. Nội dung là một danh hiệu.', group: /^/ },
  'cuoi-tuan': {
    label: 'Phiếu cuối tuần',
    hint: 'Nhóm là lớp-tuần, ví dụ 2-12. Nội dung là các dạng toán lời văn của tuần đó, cách nhau dấu phẩy: them, bot, gap…',
    group: /^[1-4]-([1-9]|[12]\d|3[0-5])$/,
  },
  tranh: { label: 'Tranh tô màu', hint: 'Thêm bằng nút “Thêm tranh SVG”. Nhóm là tên tranh.', group: /./ },
} as const satisfies Record<string, { label: string; hint: string; group: RegExp }>;

export type BankKind = keyof typeof BANK_KINDS;
export type BankRow = { kind: BankKind; group: string; text: string; source?: string; license?: string };

const NONE: BankRow[] = [];
let pending: Promise<BankRow[]> | null = null;

export function useBank(kind: BankKind): BankRow[] {
  const [rows, setRows] = useLocalState<BankRow[]>('bank', NONE);
  useEffect(() => {
    if (!ACCOUNTS) return;
    (pending ??= api<BankRow[]>('bank').finally(() => (pending = null)))
      .then(setRows)
      .catch((error: unknown) => console.warn(error));
  }, [setRows]);
  return useMemo(() => rows.filter((row) => row.kind === kind), [rows, kind]);
}

/** Gom theo nhóm: { nhóm: [nội dung…] }. */
export function byGroup(rows: BankRow[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const { group, text } of rows) (out[group] ??= []).push(text);
  return out;
}
