/** Đọc, ghi bảng Excel ở trang quản trị. */
export async function saveSheet(name: string, head: string[], rows: string[][], widths: number[]) {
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
