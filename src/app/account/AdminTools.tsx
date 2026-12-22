import { useState } from 'react';
import { CheckboxField, SelectField, TextField } from '@/components/fields';
import { TOOLS } from '@/core/registry';
import type { Badge, ToolOverride } from '@/core/registryConfig';
import { removeDiacritics } from '@/core/vi/normalize';
import { useServerConfig } from './useServerConfig';

const BADGES: { value: Badge | ''; label: string }[] = [
  { value: '', label: 'Theo mặc định' },
  { value: 'new', label: 'Mới' },
  { value: 'featured', label: 'Nổi bật' },
  { value: 'none', label: 'Không nhãn' },
];

export function Tools() {
  const { config, setConfig, status, save } = useServerConfig();
  const [query, setQuery] = useState('');

  if (!config) return <p role="status">{status || 'Đang tải…'}</p>;

  const set = (slug: string, change: ToolOverride) =>
    setConfig({
      ...config,
      tools: { ...config.tools, [slug]: { ...config.tools?.[slug], ...change } },
    });
  const needle = removeDiacritics(query.trim().toLowerCase());

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => save(event, config)}>
      <TextField label="Lọc theo tên" value={query} onChange={setQuery} />
      <p className="text-muted">
        Thứ tự: số nhỏ đứng trước, để trống là theo mặc định. Từ khóa cách nhau bằng dấu phẩy.
      </p>
      <ul className="flex flex-col gap-3">
        {TOOLS.filter((tool) => removeDiacritics(tool.name.toLowerCase()).includes(needle)).map(
          (tool) => {
            const value = config.tools?.[tool.slug] ?? {};
            return (
              <li key={tool.slug}>
                <fieldset className="card flex flex-wrap items-end gap-3 p-3">
                  <legend className="font-semibold">{tool.name}</legend>
                  <CheckboxField
                    label="Ẩn"
                    checked={!!value.hidden}
                    onChange={(hidden) => set(tool.slug, { hidden })}
                  />
                  <TextField
                    label="Thứ tự"
                    value={String(value.order ?? '')}
                    maxLength={3}
                    onChange={(text) => {
                      const digits = text.replace(/\D/g, '');
                      set(tool.slug, { order: digits ? Number(digits) : undefined });
                    }}
                  />
                  <SelectField<Badge | ''>
                    label="Nhãn"
                    value={value.badge ?? ''}
                    onChange={(badge) => set(tool.slug, { badge: badge || undefined })}
                    options={BADGES}
                  />
                  <TextField
                    label="Từ khóa thêm"
                    value={value.keywords?.join(',') ?? ''}
                    onChange={(text) => set(tool.slug, { keywords: text ? text.split(',') : [] })}
                  />
                </fieldset>
              </li>
            );
          },
        )}
      </ul>
      {status && <p role="status">{status}</p>}
      <button type="submit" className="btn btn-primary self-start">
        Lưu nháp công cụ
      </button>
    </form>
  );
}
