import { useBank, type BankKind } from '@/core/bank';
import { SelectField } from './fields';

/** Chọn mẫu admin đã thêm; không có mẫu nào thì ẩn. */
export function BankPicker({ kind, onPick }: { kind: BankKind; onPick: (text: string) => void }) {
  const rows = useBank(kind);
  if (!rows.length) return null;
  return (
    <SelectField
      label="Chèn mẫu có sẵn"
      value=""
      options={[{ value: '', label: 'Chọn mẫu' }, ...rows.map((row, i) => ({ value: String(i), label: row.group }))]}
      onChange={(index) => index && onPick(rows[Number(index)]!.text)}
    />
  );
}
