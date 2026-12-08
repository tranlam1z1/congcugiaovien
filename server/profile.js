// Hồ sơ giáo viên (PRD mục 7). api.js bắt đăng nhập cho /api/profile.
import { check, first, reply, run } from './http.js';

const LEVELS = ['', 'mam-non', 'tieu-hoc', 'thcs', 'thpt'];
const EMPTY = { school: '', level: '', subject: '' };

async function readProfile({ env, user }) {
  const row = await first(env.DB, 'SELECT school, level, subject FROM profiles WHERE user_id = ?', user.id);
  return reply(200, row ?? EMPTY);
}

async function saveProfile({ env, user, body }) {
  const { school, level, subject } = { ...EMPTY, ...body };
  check(
    [school, subject].every((text) => typeof text === 'string' && text.length <= 100),
    400,
    'Tên trường và môn tối đa 100 ký tự.',
  );
  check(LEVELS.includes(level), 400, 'Cấp dạy không hợp lệ.');
  await run(
    env.DB,
    `INSERT INTO profiles (user_id, school, level, subject) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET school = excluded.school, level = excluded.level, subject = excluded.subject`,
    user.id,
    school.trim(),
    level,
    subject.trim(),
  );
  return reply(204);
}

export const routes = {
  'GET /api/profile': readProfile,
  'POST /api/profile': saveProfile,
};
