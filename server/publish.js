// Nháp, xuất bản, lịch sử và khôi phục (PRD mục 6). Web công khai chỉ đọc bảng `settings`.
import { cleanBank } from './bank.js';
import { cleanConfig, DEFAULT_CONFIG } from './config.js';
import { cleanContent, EMPTY_CONTENT } from './growth.js';
import { all, check, first, reply } from './http.js';
import { cleanVocab } from './library.js';

const MAX_VERSIONS = 30;
/** Mỗi mục: hàm kiểm dữ liệu và giá trị khi chưa xuất bản lần nào. */
const PARTS = {
  config: { clean: cleanConfig, empty: DEFAULT_CONFIG },
  content: { clean: cleanContent, empty: EMPTY_CONTENT },
  vocab: { clean: cleanVocab, empty: [] },
  bank: { clean: cleanBank, empty: [] },
};
const EDITOR_KEYS = ['vocab', 'bank'];
export const PART_KEYS = Object.keys(PARTS);

export const draftStatement = (db, user, key, value) =>
  db
    .prepare('INSERT OR REPLACE INTO drafts (key, value, by_email) VALUES (?, ?, ?)')
    .bind(key, JSON.stringify(PARTS[key].clean(value)), user.email);

const saveDraft = (key, pick = (body) => body) => async ({ env, body, user }) => {
  await draftStatement(env.DB, user, key, pick(body)).run();
  return reply(204);
};

/** Bản để sửa tiếp: nháp nếu có, không thì bản đang chạy. */
async function readDraft({ env, url, user }) {
  const key = url.searchParams.get('key');
  check(Object.hasOwn(PARTS, key), 400, 'Mục không hợp lệ.');
  check(user.admin || EDITOR_KEYS.includes(key), 403, 'Chỉ dành cho quản trị viên.');
  const draft = await first(env.DB, 'SELECT value FROM drafts WHERE key = ?', key);
  const row = draft ?? (await first(env.DB, 'SELECT value FROM settings WHERE key = ?', key));
  const value = row ? JSON.parse(row.value) : PARTS[key].empty;
  return reply(200, { draft: !!draft, value: key === 'config' ? { ...DEFAULT_CONFIG, ...value } : value });
}

async function listPublish({ env }) {
  const drafts = await all(
    env.DB,
    `SELECT d.id, d.key, d.value, d.by_email, d.at, s.value AS live
     FROM drafts d LEFT JOIN settings s ON s.key = d.key ORDER BY d.key`,
  );
  return reply(200, {
    drafts: drafts.map(({ value, live, ...draft }) => ({
      ...draft,
      value: JSON.parse(value),
      live: live ? JSON.parse(live) : PARTS[draft.key].empty,
    })),
    versions: await all(env.DB, 'SELECT id, key, by_email, at FROM versions ORDER BY id DESC'),
  });
}

/** Chép một dòng của `drafts` hoặc `versions` thành bản đang chạy và ghi vào lịch sử. */
const goLive = (db, table, { id, key }, email) => [
  // Lần xuất bản đầu: giữ lại bản đang chạy để còn khôi phục được.
  db
    .prepare(
      `INSERT INTO versions (key, value, by_email) SELECT key, value, '' FROM settings
       WHERE key = ?1 AND NOT EXISTS (SELECT 1 FROM versions WHERE key = ?1)`,
    )
    .bind(key),
  db
    .prepare(
      `INSERT INTO settings (key, value) SELECT key, value FROM ${table} WHERE id = ?
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    )
    .bind(id),
  db.prepare(`INSERT INTO versions (key, value, by_email) SELECT key, value, ? FROM ${table} WHERE id = ?`).bind(email, id),
  db
    .prepare(
      `DELETE FROM versions WHERE key = ?1 AND id NOT IN
         (SELECT id FROM versions WHERE key = ?1 ORDER BY id DESC LIMIT ${MAX_VERSIONS})`,
    )
    .bind(key),
];

async function publish({ env, body, user }) {
  const draft = await first(env.DB, 'SELECT id, key FROM drafts WHERE id = ?', body.id ?? 0);
  check(draft, 409, 'Bản nháp vừa được sửa hoặc đã xuất bản. Bạn tải lại để xem bản mới.');
  await env.DB.batch([
    ...goLive(env.DB, 'drafts', draft, user.email),
    env.DB.prepare('DELETE FROM drafts WHERE id = ?').bind(draft.id),
  ]);
  return reply(204);
}

async function discard({ env, body }) {
  await env.DB.prepare('DELETE FROM drafts WHERE id = ?').bind(body.id ?? 0).run();
  return reply(204);
}

async function restore({ env, body, user }) {
  const version = await first(env.DB, 'SELECT id, key FROM versions WHERE id = ?', body.id ?? 0);
  check(version, 404, 'Không thấy phiên bản này.');
  await env.DB.batch(goLive(env.DB, 'versions', version, user.email));
  return reply(204);
}

export const routes = {
  'POST /api/admin/config': saveDraft('config'),
  'POST /api/admin/content': saveDraft('content'),
  'POST /api/admin/vocab': saveDraft('vocab', (body) => body.packs),
  'POST /api/admin/bank': saveDraft('bank', (body) => body.rows),
  'GET /api/admin/draft': readDraft,
  'GET /api/admin/publish': listPublish,
  'POST /api/admin/publish': publish,
  'POST /api/admin/publish/discard': discard,
  'POST /api/admin/publish/restore': restore,
};
