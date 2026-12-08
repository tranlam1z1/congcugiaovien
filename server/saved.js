// Nội dung giáo viên bấm Lưu (PRD mục 7). Không nhận dữ liệu học sinh.
import { readConfig } from './config.js';
import { all, check, reply, run } from './http.js';

// Free: admin ghi đè bằng savedFree. 200 là trần chống lạm dụng của Pro.
const MAX_FREE = 10;
const MAX_PRO = 200;
/** Khoá chứa tên học sinh hoặc ảnh: bỏ dù trình duyệt có gửi lên. */
export const PRIVATE_KEYS = ['students', 'logo', 'list', 'stars'];

export async function listSaved({ env, user }) {
  const rows = await all(
    env.DB,
    'SELECT id, tool, name, data, created_at FROM saved WHERE user_id = ? ORDER BY id DESC',
    user.id,
  );
  return reply(200, rows.map((row) => ({ ...row, data: JSON.parse(row.data) })));
}

export async function addSaved({ env, body, user }) {
  const name = String(body.name ?? '').trim().slice(0, 80);
  const { tool, data } = body;
  check(/^[a-z0-9-]{1,60}$/.test(tool), 400, 'Công cụ không hợp lệ.');
  check(name, 400, 'Cần đặt tên.');
  check(data && typeof data === 'object' && !Array.isArray(data), 400, 'Dữ liệu không hợp lệ.');
  const clean = Object.fromEntries(Object.entries(data).filter(([key]) => !PRIVATE_KEYS.includes(key)));
  const max = user.plan === 'pro' ? MAX_PRO : ((await readConfig(env.DB)).savedFree ?? MAX_FREE);
  // Đếm ngay trong câu chèn để hai lượt lưu cùng lúc không vượt giới hạn.
  const result = await run(
    env.DB,
    `INSERT INTO saved (user_id, tool, name, data)
     SELECT ?1, ?2, ?3, ?4 WHERE (SELECT count(*) FROM saved WHERE user_id = ?1) < ?5`,
    user.id,
    tool,
    name,
    JSON.stringify(clean),
    max,
  );
  // D1 trả `meta.changes`, SQLite giả trả `changes`.
  check(result.meta?.changes ?? result.changes, 409, `Đã đủ ${max} mục đã lưu. Xoá bớt hoặc nâng cấp.`);
  return reply(204);
}

export async function deleteSaved({ env, body, user }) {
  await run(env.DB, 'DELETE FROM saved WHERE id = ? AND user_id = ?', body.id, user.id);
  return reply(204);
}
