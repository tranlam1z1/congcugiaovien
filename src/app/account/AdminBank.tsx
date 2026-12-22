/** Ngân hàng nội dung: sửa từng dòng hoặc nhập, xuất Excel. */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { SelectField, TextAreaField, TextField } from '@/components/fields';
import { svgToText } from '@/core/art/customPicture';
import { BANK_KINDS, type BankKind, type BankRow } from '@/core/bank';
import { readRows, saveSheet } from './excel';
import { useDraft } from './useDraft';

const HEAD = ['Loại', 'Nhóm', 'Nội dung', 'Nguồn', 'Giấy phép'];
const KINDS = Object.keys(BANK_KINDS) as BankKind[];

/** Tên loại trong Excel là nhãn tiếng Việt. */
export function toRow([label = '', group = '', text = '', source = '', license = '']: string[], index: number): BankRow {
  const kind = KINDS.find((id) => BANK_KINDS[id].label === label || id === label);
  if (!kind) throw new Error(`Dòng ${index + 2}: không có loại “${label}”.`);
  return { kind, group, text, ...(kind === 'tranh' && { source, license }) };
}

/** Câu báo dòng đầu tiên có nhóm viết sai, vì công cụ sẽ bỏ qua dòng đó. */
export function badGroup(rows: BankRow[]): string | null {
  const row = rows.find(({ kind, group }) => !BANK_KINDS[kind].group.test(group.trim()));
  return row ? `${BANK_KINDS[row.kind].label}: nhóm “${row.group}” không đúng. ${BANK_KINDS[row.kind].hint}` : null;
}

export function Bank() {
  const { value: rows, setValue: setRows, status, setStatus, save } = useDraft<BankRow[]>('bank');
  const [kind, setKind] = useState<BankKind>('nhan-xet');
  if (!rows) return <p role="status">{status || 'Đang tải…'}</p>;

  const set = (target: BankRow, patch: Partial<BankRow>) =>
    setRows(rows.map((row) => (row === target ? { ...row, ...patch } : row)));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problem = badGroup(rows);
    if (problem) setStatus(problem);
    else void save({ rows });
  };

  const pickFile = (work: (file: File) => Promise<void>) => async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      await work(file);
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };
  const importExcel = pickFile(async (file) => {
    const next = (await readRows(file, HEAD)).map(toRow);
    if (rows.length && !confirm(`Thay ${rows.length} dòng đang có bằng ${next.length} dòng trong file?`)) return;
    setRows(next);
    setStatus(`Đã đọc ${next.length} dòng. Bấm Lưu nháp để giữ.`);
  });
  const addPicture = pickFile(async (file) => {
    const text = svgToText(await file.text());
    setRows([...rows, { kind: 'tranh', group: file.name.replace(/\.svg$/i, ''), text, source: '', license: '' }]);
    setStatus(`Đã thêm tranh ${text.split('\n').length - 1} vùng. Điền nguồn và giấy phép rồi lưu.`);
  });
  const exportExcel = () =>
    saveSheet(
      'ngan-hang-noi-dung.xlsx',
      HEAD,
      rows.map((row) => [BANK_KINDS[row.kind].label, row.group, row.text, row.source ?? '', row.license ?? '']),
      [22, 24, 80, 20, 16],
    ).catch((cause: Error) => setStatus(cause.message));

  const fileButton = 'btn cursor-pointer focus-within:outline-3 focus-within:outline-accent';
  return (
    <form className="flex max-w-3xl flex-col gap-4" onSubmit={submit}>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={exportExcel}>
          Tải Excel
        </button>
        <label className={fileButton}>
          Nhập Excel
          <input type="file" className="sr-only" accept=".xlsx" onChange={importExcel} />
        </label>
      </div>
      <SelectField label="Loại nội dung" value={kind} onChange={setKind} options={KINDS.map((id) => ({ value: id, label: BANK_KINDS[id].label }))} />
      <p className="text-muted">{BANK_KINDS[kind].hint}</p>
      {rows.map((row, index) =>
        row.kind !== kind ? null : (
          <fieldset key={index} className="card flex flex-col gap-3 p-4">
            <TextField label="Nhóm" value={row.group} onChange={(group) => set(row, { group })} maxLength={80} />
            {kind === 'tranh' ? (
              <>
                <TextField label="Nguồn" value={row.source ?? ''} onChange={(source) => set(row, { source })} maxLength={100} />
                <TextField label="Giấy phép" value={row.license ?? ''} onChange={(license) => set(row, { license })} maxLength={100} />
              </>
            ) : (
              <TextAreaField label="Nội dung" rows={3} value={row.text} onChange={(text) => set(row, { text })} />
            )}
            <button type="button" className="btn self-start" onClick={() => setRows(rows.filter((item) => item !== row))}>
              Bỏ dòng này
            </button>
          </fieldset>
        ),
      )}
      {status && <p role="status">{status}</p>}
      <div className="flex flex-wrap gap-3">
        {kind === 'tranh' ? (
          <label className={fileButton}>
            Thêm tranh SVG
            <input type="file" className="sr-only" accept=".svg,image/svg+xml" onChange={addPicture} />
          </label>
        ) : (
          <button type="button" className="btn" onClick={() => setRows([...rows, { kind, group: '', text: '' }])}>
            Thêm dòng
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          Lưu nháp
        </button>
      </div>
    </form>
  );
}
