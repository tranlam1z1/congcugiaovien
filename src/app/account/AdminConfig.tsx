import { useState } from 'react';
import { NumberField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { TOOLS } from '@/core/registry';
import type { Access } from '@/core/types';
import { useServerConfig } from './useServerConfig';

const LIMITS = [
  ['priceMonth', 'Giá 1 tháng (đ)'],
  ['priceYear', 'Giá 1 năm (đ)'],
  ['limitGuest', 'Lượt in mỗi ngày của khách'],
  ['limitFree', 'Lượt in mỗi ngày của Free'],
] as const;

// Mặc định khớp MAX_COPIES ở account.ts và MAX_FREE ở server/saved.js.
const PLAN_LIMITS = [
  ['copiesGuest', 'Số đề mỗi lượt của khách', 1, 1],
  ['copiesFree', 'Số đề mỗi lượt của Free', 3, 1],
  ['savedFree', 'Số mục lưu của Free', 10, 0],
] as const;

const PLANS = [
  ['guest', 'Khách'],
  ['free', 'Free'],
  ['pro', 'Pro'],
] as const;

export function Settings() {
  const { config, setConfig, status, save } = useServerConfig();
  // Giữ chữ đang gõ; chỉ tách thành danh sách lúc lưu.
  const [holidayText, setHolidayText] = useState<string>();

  if (!config) return <p role="status">{status || 'Đang tải…'}</p>;

  const holidayLines =
    holidayText ?? (config.holidays ?? []).map((h) => `${h.date} ${h.name}`).join('\n');
  const withHolidays = () => ({
    ...config,
    holidays: holidayLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [date = '', ...name] = line.split(/\s+/);
        return { date, name: name.join(' ') };
      }),
  });

  const setAccess = (slug: string, level: Access) =>
    setConfig({ ...config, access: { ...config.access, [slug]: level } });

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => save(event, withHolidays())}>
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
      <fieldset className="flex flex-col gap-3">
        <legend className="font-semibold">Tên gói và giới hạn</legend>
        <div className="flex flex-wrap gap-3">
          {PLANS.map(([plan, label]) => (
            <TextField
              key={plan}
              label={`Tên gói ${label}`}
              value={config.planNames?.[plan] ?? ''}
              placeholder={label}
              maxLength={30}
              onChange={(name) =>
                setConfig({ ...config, planNames: { ...config.planNames, [plan]: name } })
              }
            />
          ))}
          {PLAN_LIMITS.map(([key, label, fallback, min]) => (
            <NumberField
              key={key}
              label={label}
              value={config[key] ?? fallback}
              min={min}
              max={200}
              onChange={(value) => setConfig({ ...config, [key]: value })}
            />
          ))}
        </div>
        <p className="text-muted">
          Số đề và số mục lưu mới được ghi lại, chưa áp dụng khi in và khi lưu.
        </p>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="font-semibold">Thông tin site</legend>
        <div className="flex flex-wrap gap-3">
          <TextField
            label="Tên site"
            value={config.siteName ?? ''}
            maxLength={60}
            onChange={(siteName) => setConfig({ ...config, siteName })}
          />
          <TextField
            label="Email liên hệ"
            value={config.contactEmail ?? ''}
            maxLength={100}
            onChange={(contactEmail) => setConfig({ ...config, contactEmail })}
          />
          <TextField
            label="Năm học"
            value={config.schoolYear ?? ''}
            placeholder="2026-2027"
            maxLength={9}
            onChange={(schoolYear) => setConfig({ ...config, schoolYear })}
          />
        </div>
        <TextAreaField
          label="Ngày lễ và lịch nghỉ"
          value={holidayLines}
          placeholder="2027-02-06 Nghỉ Tết"
          hint="Mỗi dòng: năm-tháng-ngày rồi tên."
          onChange={setHolidayText}
        />
        <p className="text-muted">Thông tin site mới được ghi lại, chưa hiện trên web.</p>
      </fieldset>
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
