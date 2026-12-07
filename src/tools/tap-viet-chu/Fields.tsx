import { useState } from 'react';
import {
  CheckboxField,
  ColorField,
  NumberField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/fields';
import { useLocalState } from '@/core/storage/useLocalState';
import { CELLS, COLORS, FONTS, SIZES, type Options } from './layout';
import { PRESETS } from './presets';

type Props = { options: Options; onChange: (patch: Partial<Options>) => void };

export function ContentFields({ options, onChange }: Props) {
  return (
    <>
      <TextAreaField
        label="Nội dung"
        value={options.text}
        hint="Mỗi dòng một mẫu, câu dài tự xuống dòng. Bỏ trống để in vở trắng."
        onChange={(text) => onChange({ text })}
      />
      <div role="group" aria-label="Mẫu có sẵn" className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="btn"
            onClick={() => onChange({ text: preset.text })}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </>
  );
}

export function WritingFields({ options, onChange }: Props) {
  return (
    <>
      <SelectField
        label="Kiểu chữ"
        value={options.font}
        onChange={(font) => onChange({ font })}
        options={FONTS.map((font) => ({ value: font.id, label: font.label }))}
      />
      <SelectField
        label="Chiều cao chữ thường"
        value={String(options.size)}
        onChange={(size) => onChange({ size: Number(size) })}
        options={SIZES.map((size) => ({ value: String(size), label: `${size} ô` }))}
      />
      <CheckboxField
        label="Chữ nghiêng 15°"
        checked={options.slant}
        onChange={(slant) => onChange({ slant })}
      />
      <SelectField
        label="Kiểu nét"
        value={options.style}
        onChange={(style) => onChange({ style })}
        options={[
          { value: 'faint', label: 'Tô mờ' },
          { value: 'dotted', label: 'Nét đứt' },
          { value: 'outline', label: 'Viền rỗng' },
          { value: 'solid', label: 'Chữ đậm' },
        ]}
      />
      <SelectField
        label="Cách lặp"
        value={options.repeat}
        onChange={(repeat) => onChange({ repeat })}
        options={[
          { value: 'fill', label: 'Đầy dòng' },
          { value: 'once', label: 'Chỉ đầu dòng' },
          { value: 'fade', label: 'Mờ dần' },
        ]}
      />
      <CheckboxField
        label="Chữ mẫu đầu dòng tô đậm"
        checked={options.firstSolid}
        onChange={(firstSolid) => onChange({ firstSolid })}
      />
      <NumberField
        label="Độ đậm chữ tô (%)"
        value={options.opacity}
        min={15}
        max={100}
        onChange={(opacity) => onChange({ opacity })}
      />
      <SelectField
        label="Màu chữ"
        value={options.color}
        onChange={(color) => onChange({ color })}
        options={COLORS.map((color) => ({ value: color.id, label: color.label }))}
      />
      <NumberField
        label="Số dòng mỗi mẫu"
        value={options.rowsPerSample}
        min={1}
        max={10}
        onChange={(rowsPerSample) => onChange({ rowsPerSample })}
      />
      <NumberField
        label="Dòng trống sau mẫu"
        value={options.blankRows}
        min={0}
        max={10}
        onChange={(blankRows) => onChange({ blankRows })}
      />
    </>
  );
}

export function PaperFields({ options, onChange }: Props) {
  return (
    <>
      <SelectField
        label="Dòng kẻ"
        value={options.paper}
        onChange={(paper) => onChange({ paper })}
        options={[
          { value: 'o-ly', label: 'Ô ly' },
          { value: 'dong-ke', label: 'Dòng kẻ' },
          { value: 'trang', label: 'Giấy trắng' },
        ]}
      />
      <SelectField
        label="Cỡ ô"
        value={String(options.cell)}
        onChange={(cell) => onChange({ cell: Number(cell) })}
        options={CELLS.map((cell) => ({
          value: String(cell),
          label: `${String(cell).replace('.', ',')} mm`,
        }))}
      />
      <SelectField
        label="Kẻ đậm"
        value={String(options.major)}
        onChange={(major) => onChange({ major: Number(major) })}
        options={[
          { value: '4', label: 'Mỗi 4 ô' },
          { value: '5', label: 'Mỗi 5 ô' },
          { value: '0', label: 'Không' },
        ]}
      />
      <CheckboxField
        label="Kẻ dọc"
        checked={options.verticals}
        onChange={(verticals) => onChange({ verticals })}
      />
      <CheckboxField
        label="Lề đỏ"
        checked={options.redMargin}
        onChange={(redMargin) => onChange({ redMargin })}
      />
      <ColorField
        label="Màu dòng kẻ"
        value={options.lineColor}
        onChange={(lineColor) => onChange({ lineColor })}
      />
      <SelectField
        label="Khổ giấy"
        value={options.page}
        onChange={(page) => onChange({ page })}
        options={[
          { value: 'a4', label: 'A4' },
          { value: 'a5', label: 'A5' },
        ]}
      />
      <SelectField
        label="Hướng giấy"
        value={options.orientation}
        onChange={(orientation) => onChange({ orientation })}
        options={[
          { value: 'portrait', label: 'Dọc' },
          { value: 'landscape', label: 'Ngang' },
        ]}
      />
      <NumberField
        label="Lề giấy (mm)"
        value={options.margin}
        min={5}
        max={25}
        onChange={(margin) => onChange({ margin })}
      />
      <CheckboxField
        label="Số trang"
        checked={options.pageNumbers}
        onChange={(pageNumbers) => onChange({ pageNumbers })}
      />
    </>
  );
}

type Saved = { name: string; options: Options };
const NONE: Saved[] = [];

/** Phiếu đã lưu trên máy này. Lưu trùng tên thì ghi đè. */
export function LibraryFields({ options, onChange }: Props) {
  const [saved, setSaved] = useLocalState<Saved[]>('handwriting-saved', NONE);
  const [name, setName] = useState('');
  const trimmed = name.trim();

  const save = () => {
    if (!trimmed) return;
    const exists = saved.some((sheet) => sheet.name === trimmed);
    if (exists && !window.confirm(`Ghi đè phiếu “${trimmed}”?`)) return;
    setSaved([{ name: trimmed, options }, ...saved.filter((sheet) => sheet.name !== trimmed)]);
  };

  return (
    <>
      <TextField label="Tên phiếu" value={name} maxLength={60} onChange={setName} />
      <button type="button" className="btn" disabled={!trimmed} onClick={save}>
        Lưu phiếu
      </button>
      {saved.length === 0 ? (
        <p className="text-muted">Chưa có phiếu nào được lưu.</p>
      ) : (
        <ul aria-label="Phiếu đã lưu" className="flex flex-col gap-2">
          {saved.map((sheet) => (
            <li key={sheet.name} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 break-words">{sheet.name}</span>
              <button
                type="button"
                className="btn"
                aria-label={`Mở ${sheet.name}`}
                onClick={() => {
                  setName(sheet.name);
                  onChange(sheet.options);
                }}
              >
                Mở
              </button>
              <button
                type="button"
                className="btn"
                aria-label={`Xoá ${sheet.name}`}
                onClick={() => {
                  if (window.confirm(`Xoá phiếu “${sheet.name}”?`)) {
                    setSaved(saved.filter((other) => other.name !== sheet.name));
                  }
                }}
              >
                Xoá
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
