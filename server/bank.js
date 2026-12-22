// Ngân hàng nội dung thêm vào kho có sẵn trong code (PRD mục 6). Mỗi công cụ đọc loại của mình.
import { check, first, reply } from './http.js';

// Khớp BANK_KINDS ở src/core/bank.ts.
const KINDS = ['nhan-xet', 'loi-van', 'cau-hoi', 'tu-tieng-viet', 'cau-tieng-viet', 'thu-moi', 'danh-hieu', 'cuoi-tuan', 'tranh'];
const MAX_ROWS = 1000;
const MAX_TEXT = 5000;
const MAX_PICTURE = 60_000;
/** Tranh chỉ là đường nét: mỗi dòng một vùng, dòng đầu là viewBox. Không nhận mã SVG thô. */
const PICTURE = /^-?[\d.]+( -?[\d.]+){3}(\n[Mm][MmLlHhVvCcSsQqTtAaZz\d\s,.eE+-]*)+$/;

export function cleanBank(rows) {
  check(Array.isArray(rows) && rows.length <= MAX_ROWS, 400, `Tối đa ${MAX_ROWS} dòng nội dung.`);
  return rows.map((row, i) => {
    const { kind, group = '', text } = row ?? {};
    const at = `Dòng ${i + 1}`;
    check(KINDS.includes(kind), 400, `${at}: loại nội dung không đúng.`);
    check(typeof group === 'string' && group.length <= 80, 400, `${at}: nhóm tối đa 80 ký tự.`);
    check(typeof text === 'string' && text.trim(), 400, `${at}: chưa có nội dung.`);
    if (kind !== 'tranh') {
      check(text.length <= MAX_TEXT, 400, `${at}: nội dung tối đa ${MAX_TEXT} ký tự.`);
      return { kind, group: group.trim(), text: text.trim() };
    }
    check(group.trim(), 400, `${at}: tranh cần có tên.`);
    check(text.length <= MAX_PICTURE && PICTURE.test(text), 400, `${at}: tranh không hợp lệ hoặc quá lớn.`);
    const [source, license] = [row.source, row.license].map((value) => String(value ?? '').trim().slice(0, 100));
    check(source && license, 400, `${at}: tranh cần có nguồn và giấy phép.`);
    return { kind, group: group.trim(), text, source, license };
  });
}

export async function readBank({ env }) {
  const row = await first(env.DB, "SELECT value FROM settings WHERE key = 'bank'");
  return reply(200, row ? JSON.parse(row.value) : []);
}
