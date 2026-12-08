// Nhật ký quản trị và sao lưu nội dung (PRD mục 6).
import { saveContent } from './growth.js';
import { all, check, reply, run } from './http.js';
import { checkImage, MAX_IMAGES, saveVocab } from './library.js';

export const logAction = (db, email, action, body) =>
  run(
    db,
    'INSERT INTO audit (email, action, detail) VALUES (?, ?, ?)',
    email,
    action,
    // Không chép dữ liệu ảnh hay cả file sao lưu vào nhật ký.
    action === 'backup' ? '' : JSON.stringify({ ...body, data: undefined }).slice(0, 300),
  );

export const listAudit = async ({ env }) =>
  reply(200, await all(env.DB, 'SELECT at, email, action, detail FROM audit ORDER BY id DESC LIMIT 200'));

/** Toàn bộ nội dung admin soạn. Không gồm người dùng, đơn hàng, trường. */
export async function exportBackup({ env }) {
  const settings = Object.fromEntries(
    (await all(env.DB, 'SELECT key, value FROM settings')).map((row) => [row.key, JSON.parse(row.value)]),
  );
  return reply(200, {
    ...settings,
    library: await all(env.DB, 'SELECT name, source, license, data FROM library ORDER BY id'),
  });
}

/** Kiểm hết bằng đúng các hàm lưu, gom lệnh ghi rồi chạy một lượt: file hỏng thì không đổi gì. */
export async function importBackup({ env, body }, saveConfig) {
  const writes = [];
  const later = {
    prepare: (sql) => ({
      bind: (...values) => ({ run: async () => writes.push(env.DB.prepare(sql).bind(...values)) }),
    }),
  };
  const save = (saver, data) => saver({ env: { DB: later }, body: data });
  if (body.config) await save(saveConfig, body.config);
  if (body.content) await save(saveContent, body.content);
  if (body.vocab) await save(saveVocab, { packs: body.vocab });

  // Hình chỉ thêm cái còn thiếu, không xoá hình đang có.
  const existing = new Set((await all(env.DB, 'SELECT data FROM library')).map((row) => row.data));
  check(body.library === undefined || Array.isArray(body.library), 400, 'File sao lưu không hợp lệ.');
  for (const item of body.library ?? []) {
    const values = checkImage(item ?? {});
    const data = values[3];
    if (existing.has(data)) continue;
    existing.add(data);
    writes.push(env.DB.prepare('INSERT INTO library (name, source, license, data) VALUES (?, ?, ?, ?)').bind(...values));
  }
  check(existing.size <= MAX_IMAGES, 409, `Nhập vào sẽ quá ${MAX_IMAGES} hình.`);
  check(writes.length, 400, 'File không có nội dung để nhập.');
  await env.DB.batch(writes);
  return reply(204);
}
