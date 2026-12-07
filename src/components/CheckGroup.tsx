import { useState } from 'react';
import { CheckboxField } from './fields';

/** Nhóm ô đánh dấu, bắt buộc còn ít nhất một mục. */
export function CheckGroup<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: readonly T[];
  options: readonly { value: T; label: string }[];
  onChange: (value: T[]) => void;
}) {
  const [needOne, setNeedOne] = useState(false);
  return (
    <fieldset>
      <legend className="font-medium">{label}</legend>
      {options.map((option) => (
        <CheckboxField
          key={option.value}
          label={option.label}
          checked={value.includes(option.value)}
          onChange={(checked) => {
            const next = options
              .map((o) => o.value)
              .filter((v) => (v === option.value ? checked : value.includes(v)));
            setNeedOne(next.length === 0);
            if (next.length) onChange(next);
          }}
        />
      ))}
      <p role="status" className="text-accent">
        {needOne ? 'Cần giữ ít nhất một mục.' : ''}
      </p>
    </fieldset>
  );
}
