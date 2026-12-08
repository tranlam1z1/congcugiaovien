// Cấu hình gói, quyền, ghi đè công cụ và thông tin site.
import { SLUG, check, first, reply, run } from './http.js';

export const DEFAULT_CONFIG = {
  priceMonth: 49000,
  priceYear: 399000,
  limitGuest: 5,
  limitFree: 30,
  /** Ghi đè mức truy cập trong meta.ts: { slug: 'guest' | 'free' | 'pro' }. */
  access: {},
};

export async function readConfig(db) {
  const row = await first(db, "SELECT value FROM settings WHERE key = 'config'");
  return { ...DEFAULT_CONFIG, ...(row ? JSON.parse(row.value) : {}) };
}

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const nonEmpty = (object) => Object.keys(object).length > 0;

function text(value, max, label) {
  check(typeof value === 'string' && value.trim().length <= max, 400, `${label} tối đa ${max} ký tự.`);
  return value.trim();
}

function whole(value, min, max, label) {
  check(Number.isInteger(value) && value >= min && value <= max, 400, `${label} phải là số từ ${min} đến ${max}.`);
  return value;
}

function override(slug, value) {
  check(SLUG.test(slug) && isObject(value), 400, 'Ghi đè công cụ không hợp lệ.');
  const out = {};
  const { hidden, order, badge, keywords = [] } = value;
  if (hidden) out.hidden = true;
  if (order !== undefined) out.order = whole(order, 0, 999, 'Thứ tự');
  if (badge !== undefined) {
    check(['new', 'featured', 'none'].includes(badge), 400, 'Nhãn công cụ không hợp lệ.');
    out.badge = badge;
  }
  check(Array.isArray(keywords) && keywords.length <= 10, 400, 'Tối đa 10 từ khóa mỗi công cụ.');
  const words = keywords.map((word) => text(word, 40, 'Từ khóa')).filter(Boolean);
  if (words.length) out.keywords = words;
  return out;
}

function holiday(value) {
  const date = String(value?.date);
  const parsed = new Date(`${date}T00:00:00Z`);
  // So lại chuỗi để loại ngày không có thật như 30/02.
  const real = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(+parsed) && parsed.toISOString().startsWith(date);
  check(real, 400, `Ngày lễ "${date}" phải có dạng năm-tháng-ngày.`);
  const name = text(value.name, 60, 'Tên ngày lễ');
  check(name, 400, `Ngày lễ ${date} chưa có tên.`);
  return { date, name };
}

/** Trường tùy chọn: chỉ lưu khi có giá trị, nên sao lưu cũ vẫn nhập được. */
function extras(body) {
  const config = {};

  const tools = Object.entries(body.tools ?? {})
    .map(([slug, value]) => [slug, override(slug, value)])
    .filter(([, value]) => nonEmpty(value));
  if (tools.length) config.tools = Object.fromEntries(tools);

  const names = ['guest', 'free', 'pro']
    .map((plan) => [plan, text(body.planNames?.[plan] ?? '', 30, 'Tên gói')])
    .filter(([, name]) => name);
  if (names.length) config.planNames = Object.fromEntries(names);

  for (const [key, min, label] of [
    ['copiesGuest', 1, 'Số đề mỗi lượt của khách'],
    ['copiesFree', 1, 'Số đề mỗi lượt của Free'],
    ['savedFree', 0, 'Số mục lưu của Free'],
  ]) {
    if (body[key] !== undefined) config[key] = whole(body[key], min, 200, label);
  }

  const siteName = text(body.siteName ?? '', 60, 'Tên site');
  if (siteName) config.siteName = siteName;

  const email = text(body.contactEmail ?? '', 100, 'Email liên hệ');
  check(!email || /^\S+@\S+\.\S+$/.test(email), 400, 'Email liên hệ không hợp lệ.');
  if (email) config.contactEmail = email;

  const year = text(body.schoolYear ?? '', 9, 'Năm học');
  check(!year || /^\d{4}-\d{4}$/.test(year), 400, 'Năm học có dạng 2026-2027.');
  if (year) config.schoolYear = year;

  const holidays = body.holidays ?? [];
  check(Array.isArray(holidays) && holidays.length <= 60, 400, 'Tối đa 60 ngày lễ.');
  if (holidays.length) config.holidays = holidays.map(holiday);

  return config;
}

export async function saveConfig({ env, body }) {
  const config = {};
  for (const key of ['priceMonth', 'priceYear', 'limitGuest', 'limitFree']) {
    check(Number.isInteger(body[key]) && body[key] >= 0, 400, `${key} phải là số nguyên không âm.`);
    config[key] = body[key];
  }
  check(config.priceMonth >= 2000 && config.priceYear >= 2000, 400, 'Giá tối thiểu 2.000 đ.');
  const entries = Object.entries(body.access ?? {});
  check(
    entries.every(([slug, level]) => SLUG.test(slug) && ['guest', 'free', 'pro'].includes(level)),
    400,
    'Bảng quyền công cụ không hợp lệ.',
  );
  config.access = Object.fromEntries(entries);
  Object.assign(config, extras(body));
  await run(
    env.DB,
    `INSERT INTO settings (key, value) VALUES ('config', ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(config),
  );
  return reply(204);
}

export const routes = {
  'POST /api/admin/config': saveConfig,
};
