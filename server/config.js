// Cấu hình gói và quyền công cụ.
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

async function saveConfig({ env, body }) {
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
