/** Đọc, ghi bảng Excel ở trang quản trị. */
const MAX_CELL = 32_767; // Trần của Excel; dài hơn thì file mở ra báo hỏng.

export async function saveSheet(name: string, head: string[], rows: string[][], widths: number[]) {
  const long = rows.findIndex((row) => row.some((value) => value.length > MAX_CELL));
  if (long >= 0) {
    throw new Error(`Dòng ${long + 2} (${rows[long]!.slice(0, 2).join(', ').slice(0, 80)}) dài quá ${MAX_CELL} ký tự, Excel không chứa được. Rút gọn hoặc bỏ dòng này rồi tải lại.`);
  }
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile(
    [
      head.map((value) => ({ value, type: String, fontWeight: 'bold' as const })),
      ...rows.map((row) => row.map((value) => ({ value, type: String, wrap: true }))),
    ],
    { columns: widths.map((width) => ({ width })) },
  ).toFile(name);
}

/** Các dòng dưới dòng tiêu đề; bỏ dòng trống. Tiêu đề phải đúng mẫu để không nhập nhầm file. */
export async function readRows(file: File, head: string[]): Promise<string[][]> {
  const { readSheet } = await import('read-excel-file/browser');
  const [first = [], ...rows] = await readSheet(file);
  const cells = (row: readonly unknown[]) => head.map((_, i) => String(row[i] ?? '').trim());
  if (cells(first).join('|') !== head.join('|')) throw new Error(`Dòng đầu của file phải là: ${head.join(', ')}.`);
  return rows.map(cells).filter((row) => row.some(Boolean));
}
