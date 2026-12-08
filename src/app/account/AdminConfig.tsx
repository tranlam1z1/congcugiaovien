import { useEffect, useState, type FormEvent } from 'react';
import { NumberField, SelectField } from '@/components/fields';
import { api, useMe, type Config, type Me } from '@/core/account';
import { TOOLS } from '@/core/registry';
import type { Access } from '@/core/types';

const LIMITS = [
  ['priceMonth', 'Giá 1 tháng (đ)'],
  ['priceYear', 'Giá 1 năm (đ)'],
  ['limitGuest', 'Lượt in mỗi ngày của khách'],
  ['limitFree', 'Lượt in mỗi ngày của Free'],
] as const;

export function Settings() {
  const [me, setMe] = useMe();
  const [config, setConfig] = useState<Config>();
  const [status, setStatus] = useState('');

  // Lấy bản đang chạy từ server, không dùng bản nhớ trên máy.
  useEffect(() => {
    api<Me>('me').then(
      (next) => setConfig(next.config),
      (cause: Error) => setStatus(cause.message),
    );
  }, []);

  if (!config) return <p role="status">{status || 'Đang tải…'}</p>;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api('admin/config', config);
      setMe({ ...me, config });
      setStatus('Đã lưu, áp dụng ngay.');
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };

  const setAccess = (slug: string, level: Access) =>
    setConfig({ ...config, access: { ...config.access, [slug]: level } });

  return (
    <form className="flex flex-col gap-4" onSubmit={save}>
      <div className="flex flex-wrap gap-3">
        {LIMITS.map(([key, label]) => (
          <NumberField
            key={key}
            label={label}
            value={config[key]}
            min={0}
            max={100_000_000}
            onChange={(value) => setConfig({ ...config, [key]: value })}
          />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map((tool) => (
          <SelectField<Access>
            key={tool.slug}
            label={tool.name}
            value={config.access[tool.slug] ?? tool.access}
            onChange={(level) => setAccess(tool.slug, level)}
            options={[
              { value: 'guest', label: 'Khách' },
              { value: 'free', label: 'Free' },
              { value: 'pro', label: 'Pro' },
            ]}
          />
        ))}
      </div>
      {status && <p role="status">{status}</p>}
      <button type="submit" className="btn btn-primary self-start">
        Lưu cấu hình
      </button>
    </form>
  );
}
