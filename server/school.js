// Gói Trường (PRD mục 7). Người quản lý chỉ thấy email và số lượt in, không thấy nội dung.
import { all, check, first, reply, run, today } from './http.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normalize = (email) => String(email ?? '').trim().toLowerCase();

/** Gói Trường còn hạn của một email. */
export const schoolOf = (db, email) =>
  first(
    db,
    `SELECT s.name FROM school_members m JOIN schools s ON s.id = m.school_id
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
  check(/^\d{4}-\d{2}-\d{2}$/.test(expires), 400, 'Ngày hết hạn dạng 2027-01-31.');
  const values = [name, seats, manager, expires, note];
  if (id) {
    await run(env.DB, 'UPDATE schools SET name = ?, seats = ?, manager = ?, expires = ?, note = ? WHERE id = ?', ...values, id);
  } else {
    await run(env.DB, 'INSERT INTO schools (name, seats, manager, expires, note) VALUES (?, ?, ?, ?, ?)', ...values);
  }
  return reply(204);
}

export async function deleteSchool({ env, body }) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM school_members WHERE school_id = ?').bind(body.id),
    env.DB.prepare('DELETE FROM schools WHERE id = ?').bind(body.id),
  ]);
  return reply(204);
}

// ---------- Người quản lý trường ----------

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
  check(body.action === 'add' && EMAIL.test(email), 400, 'Email không hợp lệ.');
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

export const routes = {
  'GET /api/school': managedSchools,
  'POST /api/school': changeSeat,
  'GET /api/admin/schools': listSchools,
  'POST /api/admin/schools': saveSchool,
  'POST /api/admin/schools/delete': deleteSchool,
};
