// Gói Trường (PRD mục 7). Người quản lý chỉ thấy email và số lượt in, không thấy nội dung.
import { SLUG, all, check, first, isDay, reply, run, today } from './http.js';
import { PRIVATE_KEYS } from './saved.js';
import { checkImage } from './library.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalize = (email) => String(email ?? '').trim().toLowerCase();
// 32 ký tự, bỏ 0/O và 1/I cho dễ đọc.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => CODE_CHARS[b % 32]).join('');
const MAX_ITEMS = 200;

/** Gói Trường còn hạn của một email. */
export const schoolOf = (db, email) =>
  first(
    db,
    `SELECT s.id, s.name FROM school_members m JOIN schools s ON s.id = m.school_id
     WHERE m.email = ? AND s.expires >= ?`,
    email,
    today(),
  );

const SCHOOLS = `SELECT id, name, seats, manager, expires, note,
  (SELECT count(*) FROM school_members WHERE school_id = schools.id) AS used FROM schools`;

export const listSchools = async ({ env }) => reply(200, await all(env.DB, `${SCHOOLS} ORDER BY id DESC`));

export async function saveSchool({ env, body }) {
  const name = String(body.name ?? '').trim().slice(0, 100);
  const note = String(body.note ?? '').slice(0, 500);
  const manager = normalize(body.manager);
  const { id, seats, expires } = body;
  check(name, 400, 'Cần tên trường.');
  check(Number.isInteger(seats) && seats > 0 && seats <= 1000, 400, 'Số ghế từ 1 đến 1000.');
  check(EMAIL.test(manager), 400, 'Email người quản lý không hợp lệ.');
  check(isDay(expires), 400, 'Ngày hết hạn phải có thật, dạng 2027-01-31.');
  const values = [name, seats, manager, expires, note];
  if (id) {
    const result = await run(env.DB, 'UPDATE schools SET name = ?, seats = ?, manager = ?, expires = ?, note = ? WHERE id = ?', ...values, id);
    check(result.meta?.changes ?? result.changes, 404, 'Gói trường này đã bị xoá.');
  } else {
    await run(env.DB, 'INSERT INTO schools (name, seats, manager, expires, note) VALUES (?, ?, ?, ?, ?)', ...values);
  }
  return reply(204);
}

export async function deleteSchool({ env, body }) {
  await env.DB.batch([
    ...['school_members', 'school_codes', 'school_logos', 'school_items'].map((table) =>
      env.DB.prepare(`DELETE FROM ${table} WHERE school_id = ?`).bind(body.id),
    ),
    env.DB.prepare('DELETE FROM schools WHERE id = ?').bind(body.id),
  ]);
  return reply(204);
}

// ---------- Người quản lý trường ----------

const logoOf = async (db, id) => (await first(db, 'SELECT data FROM school_logos WHERE school_id = ?', id))?.data ?? '';

export async function managedSchools({ env, user }) {
  const schools = await all(env.DB, `${SCHOOLS} WHERE manager = ? ORDER BY id`, user.email);
  for (const school of schools) {
    school.members = await all(
      env.DB,
      `SELECT m.email, coalesce(sum(g.n), 0) AS prints
       FROM school_members m
       LEFT JOIN users u ON u.email = m.email
       LEFT JOIN usage g ON g.user_id = u.id AND g.day > date(?, '-30 days')
       WHERE m.school_id = ? GROUP BY m.email ORDER BY m.email`,
      today(),
      school.id,
    );
    delete school.note; // Ghi chú hợp đồng chỉ dành cho admin.
    school.code = (await first(env.DB, 'SELECT code FROM school_codes WHERE school_id = ?', school.id))?.code ?? '';
    school.logo = await logoOf(env.DB, school.id);
    school.items = await all(env.DB, 'SELECT id, tool, name, author FROM school_items WHERE school_id = ? ORDER BY id DESC', school.id);
  }
  return reply(200, schools);
}

export async function changeSeat({ env, body, user }) {
  const school = await first(env.DB, 'SELECT id, seats, expires FROM schools WHERE id = ? AND manager = ?', body.id, user.email);
  check(school, 403, 'Bạn không quản lý trường này.');
  const email = normalize(body.email);
  if (body.action === 'remove') {
    await run(env.DB, 'DELETE FROM school_members WHERE email = ? AND school_id = ?', email, school.id);
    return reply(204);
  }
  if (body.action === 'code') {
    await run(
      env.DB,
      'INSERT INTO school_codes (school_id, code) VALUES (?, ?) ON CONFLICT (school_id) DO UPDATE SET code = excluded.code',
      school.id,
      newCode(),
    );
    return reply(204);
  }
  if (body.action === 'code-off') {
    await run(env.DB, 'DELETE FROM school_codes WHERE school_id = ?', school.id);
    return reply(204);
  }
  if (body.action === 'logo') {
    if (!body.data) {
      await run(env.DB, 'DELETE FROM school_logos WHERE school_id = ?', school.id);
    } else {
      const [, , , data] = checkImage({ name: 'logo', source: 'trường', license: 'trường', data: body.data });
      await run(
        env.DB,
        'INSERT INTO school_logos (school_id, data) VALUES (?, ?) ON CONFLICT (school_id) DO UPDATE SET data = excluded.data',
        school.id,
        data,
      );
    }
    return reply(204);
  }
  check(body.action === 'add' && EMAIL.test(email), 400, 'Email không hợp lệ.');
  return takeSeat(env, school, email);
}

async function takeSeat(env, school, email) {
  check(school.expires >= today(), 409, 'Gói trường đã hết hạn.');
  // Đếm ghế ngay trong câu chèn để hai lượt mời cùng lúc không vượt số ghế.
  await run(
    env.DB,
    `INSERT INTO school_members (email, school_id)
     SELECT ?1, ?2 WHERE (SELECT count(*) FROM school_members WHERE school_id = ?2) < ?3
     ON CONFLICT (email) DO NOTHING`,
    email,
    school.id,
    school.seats,
  );
  const member = await first(env.DB, 'SELECT school_id FROM school_members WHERE email = ?', email);
  check(member, 409, 'Đã hết ghế.');
  check(member.school_id === school.id, 409, 'Email này đang thuộc trường khác.');
  return reply(204);
}

// ---------- Giáo viên trong trường ----------

export async function joinSchool({ env, body, user }) {
  const code = String(body.code ?? '').trim().toUpperCase();
  const school = await first(
    env.DB,
    'SELECT s.id, s.seats, s.expires FROM school_codes c JOIN schools s ON s.id = c.school_id WHERE c.code = ?',
    code,
  );
  check(school, 404, 'Mã mời không đúng hoặc đã tắt.');
  return takeSeat(env, school, user.email);
}

export async function readShared({ env, user }) {
  if (!user.school) return reply(200, { logo: '', items: [] });
  const rows = await all(
    env.DB,
    'SELECT id, tool, name, data, author FROM school_items WHERE school_id = ? ORDER BY id DESC',
    user.school.id,
  );
  return reply(200, {
    logo: await logoOf(env.DB, user.school.id),
    items: rows.map(({ author, data, ...row }) => ({ ...row, data: JSON.parse(data), mine: author === user.email })),
  });
}

export async function addShared({ env, body, user }) {
  check(user.school, 403, 'Bạn chưa thuộc trường nào.');
  const name = String(body.name ?? '').trim().slice(0, 80);
  const { tool, data } = body;
  check(SLUG.test(tool), 400, 'Công cụ không hợp lệ.');
  check(name, 400, 'Cần đặt tên.');
  check(data && typeof data === 'object' && !Array.isArray(data), 400, 'Dữ liệu không hợp lệ.');
  const clean = JSON.stringify(Object.fromEntries(Object.entries(data).filter(([key]) => !PRIVATE_KEYS.includes(key))));
  check(clean.length <= 20_000, 413, 'Nội dung quá lớn.');
  const result = await run(
    env.DB,
    `INSERT INTO school_items (school_id, author, tool, name, data)
     SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT count(*) FROM school_items WHERE school_id = ?1) < ?6`,
    user.school.id,
    user.email,
    tool,
    name,
    clean,
    MAX_ITEMS,
  );
  check(result.meta?.changes ?? result.changes, 409, `Thư viện trường đã đủ ${MAX_ITEMS} mục, xoá bớt trước.`);
  return reply(204);
}

/** Người quản lý xoá mọi mục; giáo viên còn trong trường xoá mục của mình. */
export async function deleteShared({ env, body, user }) {
  const result = await run(
    env.DB,
    `DELETE FROM school_items WHERE id = ?1 AND (
       (author = ?2 AND school_id = ?3) OR school_id IN (SELECT id FROM schools WHERE manager = ?2))`,
    body.id,
    user.email,
    user.school?.id ?? 0,
  );
  check(result.meta?.changes ?? result.changes, 403, 'Bạn không xoá được mục này.');
  return reply(204);
}

export const routes = {
  'POST /api/school/join': joinSchool,
  'GET /api/school/shared': readShared,
  'POST /api/school/shared': addShared,
  'POST /api/school/shared/delete': deleteShared,
  'GET /api/school': managedSchools,
  'POST /api/school': changeSeat,
  'GET /api/admin/schools': listSchools,
  'POST /api/admin/schools': saveSchool,
  'POST /api/admin/schools/delete': deleteSchool,
};
