// Ngân hàng từ vựng và thư viện hình (PRD mục 6).
import { all, check, first, reply, run } from './http.js';

// shortcut: hình PNG nằm trong D1, tối đa 60 hình; chuyển sang R2 khi cần nhiều hơn, SVG hay font.
export const MAX_IMAGES = 60;
const MAX_IMAGE_CHARS = 200_000;
const PNG = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;

export async function readVocab({ env }) {
  const row = await first(env.DB, "SELECT value FROM settings WHERE key = 'vocab'");
  return reply(200, row ? JSON.parse(row.value) : []);
}

export async function saveVocab({ env, body }) {
  check(Array.isArray(body.packs) && body.packs.length <= 100, 400, 'Tối đa 100 chủ đề.');
  const packs = body.packs.map(({ grade, topic, text } = {}) => {
    check(Number.isInteger(grade) && grade >= 1 && grade <= 12, 400, 'Lớp từ 1 đến 12.');
    check(typeof topic === 'string' && topic.trim() && topic.length <= 60, 400, 'Cần tên chủ đề (tối đa 60 ký tự).');
    check(typeof text === 'string' && text.trim() && text.length <= 3000, 400, `Chủ đề “${topic}” trống hoặc quá dài.`);
    return { grade, topic: topic.trim(), text };
  });
  await run(
    env.DB,
    `INSERT INTO settings (key, value) VALUES ('vocab', ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(packs),
  );
  return reply(204);
}

export const listImages = async ({ env }) =>
  reply(200, await all(env.DB, 'SELECT id, name, source, license, data FROM library ORDER BY id DESC'));

export function checkImage(body) {
  const [name, source, license] = ['name', 'source', 'license'].map((key) =>
    String(body[key] ?? '').trim().slice(0, 100),
  );
  check(name && source && license, 400, 'Cần đủ tên, nguồn và giấy phép.');
  check(
    typeof body.data === 'string' && body.data.length <= MAX_IMAGE_CHARS && PNG.test(body.data),
    400,
    'Chỉ nhận ảnh PNG dưới 150 KB.',
  );
  return [name, source, license, body.data];
}

export async function addImage({ env, body }) {
  const values = checkImage(body);
  const { n } = await first(env.DB, 'SELECT count(*) AS n FROM library');
  check(n < MAX_IMAGES, 409, `Thư viện đã đủ ${MAX_IMAGES} hình, xoá bớt trước.`);
  await run(env.DB, 'INSERT INTO library (name, source, license, data) VALUES (?, ?, ?, ?)', ...values);
  return reply(204);
}

export async function deleteImage({ env, body }) {
  await run(env.DB, 'DELETE FROM library WHERE id = ?', body.id);
  return reply(204);
}
