/** Gói Trường, ngân hàng từ vựng, thư viện hình. */
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { NumberField, TextAreaField, TextField } from '@/components/fields';
import { ImageField } from '@/components/ImageField';
import type { CustomPack } from '@/core/vocab/custom';
import { MAX_IMAGE_CHARS, type LibraryImage } from '@/core/library';
import { Table, useAdmin } from './adminShared';
import { readRows, saveSheet } from './excel';
import { useDraft } from './useDraft';

const VOCAB_HEAD = ['Lớp', 'Chủ đề', 'Từ vựng'];

type School = {
  id: number;
  name: string;
  seats: number;
  used: number;
  manager: string;
  expires: string;
  note: string;
};
const NEW_SCHOOL = { id: 0, name: '', seats: 20, manager: '', expires: '', note: '' };

export function Schools() {
  const [draft, setDraft] = useState(NEW_SCHOOL);
  const { data, send, status, busy } = useAdmin<School[]>('admin/schools');
  const set = (patch: Partial<typeof NEW_SCHOOL>) => setDraft({ ...draft, ...patch });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await send('admin/schools', draft)) setDraft(NEW_SCHOOL);
  };
  return (
    <>
      <form className="flex flex-wrap items-end gap-3" onSubmit={save}>
        <TextField label="Tên trường" value={draft.name} onChange={(name) => set({ name })} />
        <NumberField label="Số ghế" value={draft.seats} min={1} max={1000} onChange={(seats) => set({ seats })} />
        <TextField label="Email người quản lý" value={draft.manager} onChange={(manager) => set({ manager })} />
        <TextField label="Hết hạn" value={draft.expires} onChange={(expires) => set({ expires })} hint="Dạng 2027-12-31" />
        <TextField label="Ghi chú hợp đồng, hóa đơn" value={draft.note} onChange={(note) => set({ note })} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {draft.id ? 'Lưu thay đổi' : 'Tạo gói'}
        </button>
        {!!draft.id && (
          <button type="button" className="btn" onClick={() => setDraft(NEW_SCHOOL)}>
            Thôi sửa
          </button>
        )}
      </form>
      {status}
      <Table head={['Trường', 'Ghế', 'Quản lý', 'Hết hạn', 'Thao tác']}>
        {data?.map((s) => (
          <tr key={s.id}>
            <td>{s.name}</td>
            <td>
              {s.used}/{s.seats}
            </td>
            <td>{s.manager}</td>
            <td>{s.expires}</td>
            <td className="flex flex-wrap gap-2">
              <button type="button" className="btn" disabled={busy} onClick={() => setDraft(s)}>
                Sửa
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => confirm(`Xoá gói của ${s.name}?`) && send('admin/schools/delete', { id: s.id })}
              >
                Xoá
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export function Vocab() {
  const { value: packs, setValue: setPacks, status, setStatus, save: saveDraft } = useDraft<CustomPack[]>('vocab');

  if (!packs) return <p role="status">{status || 'Đang tải…'}</p>;

  const set = (index: number, patch: Partial<CustomPack>) =>
    setPacks(packs.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  const save = (event: FormEvent) => {
    event.preventDefault();
    void saveDraft({ packs });
  };
  const exportExcel = () =>
    saveSheet('tu-vung-tieng-anh.xlsx', VOCAB_HEAD, packs.map((p) => [String(p.grade), p.topic, p.text]), [8, 24, 80]).catch(
      (cause: Error) => setStatus(cause.message),
    );
  const importExcel = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const next = (await readRows(file, VOCAB_HEAD)).map(([grade = '', topic = '', text = '']) => ({ grade: Number(grade), topic, text }));
      if (packs.length && !confirm(`Thay ${packs.length} chủ đề đang có bằng ${next.length} chủ đề trong file?`)) return;
      setPacks(next);
      setStatus(`Đã đọc ${next.length} chủ đề. Bấm Lưu nháp để giữ.`);
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };

  return (
    <form className="flex max-w-3xl flex-col gap-4" onSubmit={save}>
      <p>Chủ đề thêm ở đây hiện trong công cụ thẻ từ vựng tiếng Anh, cùng các chủ đề có sẵn.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={exportExcel}>
          Tải Excel
        </button>
        <label className="btn cursor-pointer focus-within:outline-3 focus-within:outline-accent">
          Nhập Excel
          <input type="file" className="sr-only" accept=".xlsx" onChange={importExcel} />
        </label>
      </div>
      {packs.map((pack, index) => (
        <fieldset key={index} className="card flex flex-col gap-3 p-4">
          <NumberField label="Lớp" value={pack.grade} min={1} max={12} onChange={(grade) => set(index, { grade })} />
          <TextField label="Chủ đề" value={pack.topic} onChange={(topic) => set(index, { topic })} maxLength={60} />
          <TextAreaField
            label="Từ vựng (mỗi dòng: từ | /phiên âm/ | nghĩa)"
            value={pack.text}
            onChange={(text) => set(index, { text })}
          />
          <button
            type="button"
            className="btn self-start"
            onClick={() => setPacks(packs.filter((_, i) => i !== index))}
          >
            Bỏ chủ đề này
          </button>
        </fieldset>
      ))}
      {status && <p role="status">{status}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => setPacks([...packs, { grade: 1, topic: '', text: '' }])}>
          Thêm chủ đề
        </button>
        <button type="submit" className="btn btn-primary">
          Lưu nháp
        </button>
      </div>
    </form>
  );
}

const NEW_IMAGE = { name: '', source: '', license: '', data: '' };

export function Library() {
  const [draft, setDraft] = useState(NEW_IMAGE);
  const { data, send, status, busy } = useAdmin<LibraryImage[]>('library');
  const set = (patch: Partial<typeof NEW_IMAGE>) => setDraft((old) => ({ ...old, ...patch }));
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await send('admin/library', draft)) setDraft(NEW_IMAGE);
  };
  return (
    <>
      <form className="flex flex-wrap items-end gap-3" onSubmit={save}>
        <ImageField label="Chọn ảnh" maxChars={MAX_IMAGE_CHARS} value={draft.data} onChange={(image) => set({ data: image })} />
        <TextField label="Tên" value={draft.name} onChange={(name) => set({ name })} />
        <TextField label="Nguồn" value={draft.source} onChange={(source) => set({ source })} />
        <TextField label="Giấy phép" value={draft.license} onChange={(license) => set({ license })} />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Thêm vào thư viện
        </button>
      </form>
      {status}
      <Table head={['Hình', 'Tên', 'Nguồn', 'Giấy phép', 'Thao tác']}>
        {data?.map((item) => (
          <tr key={item.id}>
            <td>
              <img src={item.data} alt="" className="max-h-16 max-w-24 object-contain" />
            </td>
            <td>{item.name}</td>
            <td>{item.source}</td>
            <td>{item.license}</td>
            <td>
              <button
                type="button"
                className="btn"
                onClick={() => confirm(`Xoá hình ${item.name}?`) && send('admin/library/delete', { id: item.id })}
              >
                Xoá
              </button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
