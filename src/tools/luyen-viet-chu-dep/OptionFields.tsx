import {
  CheckboxField,
  ColorField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/fields';
import { KIEU_FONT } from '@/core/handwriting/xtt';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { CAP_DO, MAX_DONG, O_LI, SAMPLES, type Options, type PhieuLuyenViet } from './options';

type Props = {
  options: Options;
  phieu: PhieuLuyenViet;
  onChange: (patch: Partial<Options>) => void;
};

export function ContentFields({
  options,
  onChange,
  missing,
}: Omit<Props, 'phieu'> & { missing: string[] }) {
  return (
    <>
      <div role="group" aria-label="Mẫu có sẵn" className="flex flex-wrap gap-2">
        {SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            className="toggle px-3"
            aria-pressed={options.noiDung === sample.text}
            onClick={() => onChange({ noiDung: sample.text })}
          >
            {sample.label}
          </button>
        ))}
      </div>
      <TextAreaField
        label="Chữ cần luyện (mỗi dòng một dòng mẫu)"
        value={options.noiDung}
        rows={7}
        hint="Bấm một mẫu có sẵn sẽ thay nội dung đang nhập."
        onChange={(noiDung) => onChange({ noiDung })}
      />
      {missing.length > 0 && (
        <p role="alert" className="font-medium">
          Font XTT không có ký tự: {missing.join(' ')}. Bạn thay bằng chữ khác để không in ra ô trống.
        </p>
      )}
    </>
  );
}

export function FontFields({ phieu, onChange }: Props) {
  return (
    <>
      <SelectField
        label="Cấp độ dòng mẫu"
        value={phieu.capDo}
        options={CAP_DO}
        onChange={(capDo) => onChange({ capDo })}
      />
      <SelectField
        label="Kiểu chữ (dòng mẫu và dòng tô)"
        value={phieu.kieu}
        options={KIEU_FONT}
        onChange={(kieu) => onChange({ kieu })}
      />
      <p className="text-muted">
        Dòng mẫu: {phieu.fontMau.ten}. Dòng tô: {phieu.fontTo.ten}.
      </p>
      <div className="flex flex-wrap gap-6">
        <ColorField label="Màu dòng mẫu" value={phieu.mauMau} onChange={(mauMau) => onChange({ mauMau })} />
        <ColorField label="Màu dòng tô" value={phieu.mauTo} onChange={(mauTo) => onChange({ mauTo })} />
      </div>
    </>
  );
}

export function RowFields({ phieu, onChange }: Props) {
  return (
    <>
      <NumberField
        label="Số dòng tô sau mỗi dòng mẫu"
        value={phieu.soDongTo}
        min={0}
        max={MAX_DONG}
        onChange={(soDongTo) => onChange({ soDongTo })}
      />
      <NumberField
        label="Số dòng trống để tự viết"
        value={phieu.soDongTrong}
        min={0}
        max={MAX_DONG}
        onChange={(soDongTrong) => onChange({ soDongTrong })}
      />
    </>
  );
}

export function PaperFields({ phieu, onChange }: Props) {
  return (
    <>
      <SelectField
        label="Cạnh một ô li"
        value={phieu.u === 2.5 ? '2.5' : '2'}
        options={O_LI}
        onChange={(u) => onChange({ u: Number(u) })}
      />
      <CheckboxField label="Kẻ ô li" checked={phieu.keOLi} onChange={(keOLi) => onChange({ keOLi })} />
    </>
  );
}

export function HeaderFields({ options, phieu, onChange }: Props) {
  return (
    <>
      <TextField
        label="Tiêu đề"
        value={options.tieuDe}
        placeholder={phieu.tieuDe}
        maxLength={MAX_HEADING_LENGTH}
        hint="Ví dụ: Bài 12: ăn, ăng"
        onChange={(tieuDe) => onChange({ tieuDe })}
      />
      <CheckboxField
        label="Dòng “Họ và tên … Lớp …”"
        checked={phieu.hoTen}
        onChange={(hoTen) => onChange({ hoTen })}
      />
      <CheckboxField
        label="Dòng “Thứ … ngày … tháng … năm …”"
        checked={phieu.ngay}
        onChange={(ngay) => onChange({ ngay })}
      />
    </>
  );
}
