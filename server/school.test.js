import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeEach, describe, expect, test } from 'vitest';
import { handle } from './api.js';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

function fakeD1() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(SCHEMA);
  const prepare = (sql) => {
    let values = [];
    const statement = {
      bind: (...next) => ((values = next), statement),
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => sqlite.prepare(sql).run(...values),
    };
    return statement;
  };
  return { prepare, batch: async (list) => { for (const s of list) await s.run(); } };
}

let env;
beforeEach(() => {
  env = { DB: fakeD1(), GOOGLE_CLIENT_ID: 'google-id', ADMIN_EMAILS: 'chu@x.vn' };
});

const call = (path, { body, cookie, fetch } = {}) =>
  handle(
    new Request(`https://web.vn${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body && { 'content-type': 'application/json' }), ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    }),
    env,
    fetch,
  );

async function login(email) {
  const claims = Buffer.from(JSON.stringify({ aud: 'google-id', email_verified: true, email }));
  const response = await call('/api/auth/callback?code=1&state=a', {
    cookie: 'oauth_state=a',
    fetch: async () => Response.json({ id_token: `x.${claims.toString('base64url')}.y` }),
  });
  return response.headers.getSetCookie().find((c) => c.startsWith('sid=')).split(';')[0];
}

const json = async (path, options) => (await call(path, options)).json();
const status = async (path, options) => (await call(path, options)).status;

const SCHOOL = { name: 'TH Kim Đồng', seats: 2, manager: 'Hieu@x.vn', expires: '2999-12-31', note: '' };

describe('gói Trường', () => {
  async function setup(extra) {
    const admin = await login('chu@x.vn');
    expect(await status('/api/admin/schools', { cookie: admin, body: { ...SCHOOL, ...extra } })).toBe(204);
    const [{ id }] = await json('/api/admin/schools', { cookie: admin });
    return { admin, id, manager: await login('hieu@x.vn') };
  }
  const seat = (cookie, id, email, action = 'add') =>
    status('/api/school', { cookie, body: { id, email, action } });

  test('thành viên có Pro, hết ghế thì chặn, thu hồi thì mất Pro', async () => {
    const { id, manager } = await setup();
    expect(await seat(manager, id, 'Lan@x.vn')).toBe(204);
    expect(await seat(manager, id, 'lan@x.vn')).toBe(204);
    expect(await seat(manager, id, 'mai@x.vn')).toBe(204);
    expect(await seat(manager, id, 'tu@x.vn')).toBe(409);
    const lan = await login('lan@x.vn');
    expect(await json('/api/me', { cookie: lan })).toMatchObject({
      user: { plan: 'pro' },
      school: { name: 'TH Kim Đồng' },
      trialAvailable: false,
    });
    expect(await status('/api/usage', { cookie: lan, body: {} })).toBe(204);
    const [school] = await json('/api/school', { cookie: manager });
    expect(school.members).toContainEqual({ email: 'lan@x.vn', prints: 1 });
    expect(await seat(manager, id, 'lan@x.vn', 'remove')).toBe(204);
    expect((await json('/api/me', { cookie: lan })).user.plan).toBe('free');
  });

  test('người không quản lý không xem, không sửa được; gói hết hạn thì không cấp Pro', async () => {
    const { id, manager } = await setup({ expires: '2000-01-01' });
    const other = await login('la@x.vn');
    expect(await json('/api/school', { cookie: other })).toEqual([]);
    expect(await seat(other, id, 'la@x.vn')).toBe(403);
    expect(await status('/api/school')).toBe(401);
    expect(await seat(manager, id, 'lan@x.vn')).toBe(409);
  });
});

describe('ngân hàng từ vựng và thư viện hình', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const image = { name: 'Ngôi sao', source: 'Tự vẽ', license: 'CC0', data: png };

  test('từ vựng: admin lưu, ai cũng đọc', async () => {
    const admin = await login('chu@x.vn');
    const packs = [{ grade: 3, topic: 'Tết', text: 'lantern|/ˈlæntən/|đèn lồng' }];
    expect(await status('/api/admin/vocab', { body: { packs } })).toBe(401);
    expect(await status('/api/admin/vocab', { cookie: admin, body: { packs } })).toBe(204);
    expect(await json('/api/vocab')).toEqual(packs);
    const bad = [{ ...packs[0], grade: 13 }];
    expect(await status('/api/admin/vocab', { cookie: admin, body: { packs: bad } })).toBe(400);
  });

  test('hình: bắt buộc nguồn và giấy phép, chỉ nhận PNG, xoá được', async () => {
    const admin = await login('chu@x.vn');
    const add = (extra) => status('/api/admin/library', { cookie: admin, body: { ...image, ...extra } });
    expect(await add({ license: ' ' })).toBe(400);
    expect(await add({ source: '' })).toBe(400);
    expect(await add({ data: 'data:image/svg+xml;base64,PHN2Zz4=' })).toBe(400);
    expect(await add({ data: png + 'A'.repeat(200_000) })).toBe(400);
    expect(await add({})).toBe(204);
    const [item] = await json('/api/library');
    expect(item).toMatchObject(image);
    expect(await status('/api/admin/library/delete', { cookie: admin, body: { id: item.id } })).toBe(204);
    expect(await json('/api/library')).toEqual([]);
  });
});

describe('biên tập viên, nhật ký, sao lưu', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const image = { name: 'Sao', source: 'Tự vẽ', license: 'CC0', data: png };

  test('biên tập viên chỉ sửa từ vựng, thư viện, góp ý', async () => {
    env.EDITOR_EMAILS = 'bt@x.vn';
    const editor = await login('bt@x.vn');
    expect((await json('/api/me', { cookie: editor })).user).toMatchObject({ admin: false, editor: true });
    expect(await status('/api/admin/library', { cookie: editor, body: image })).toBe(204);
    expect(await status('/api/admin/feedback', { cookie: editor })).toBe(200);
    for (const path of ['users', 'config', 'backup', 'audit', 'revenue']) {
      expect(await status(`/api/admin/${path}`, { cookie: editor })).toBeGreaterThanOrEqual(403);
    }
    expect(await status('/api/admin/content', { cookie: editor, body: {} })).toBe(403);
  });

  test('nhật ký ghi ai làm gì, không chép dữ liệu ảnh, không ghi thao tác lỗi', async () => {
    const admin = await login('chu@x.vn');
    await call('/api/admin/library', { cookie: admin, body: image });
    await call('/api/admin/library', { cookie: admin, body: { ...image, license: '' } });
    const log = await json('/api/admin/audit', { cookie: admin });
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ email: 'chu@x.vn', action: 'library' });
    expect(log[0].detail).not.toContain('base64');
  });

  test('sao lưu rồi nhập lại; file hỏng thì không đổi gì', async () => {
    const admin = await login('chu@x.vn');
    const packs = [{ grade: 3, topic: 'Tết', text: 'a' }];
    await call('/api/admin/vocab', { cookie: admin, body: { packs } });
    await call('/api/admin/library', { cookie: admin, body: image });
    const backup = await json('/api/admin/backup', { cookie: admin });
    expect(backup).toMatchObject({ vocab: packs, library: [image] });

    await call('/api/admin/vocab', { cookie: admin, body: { packs: [] } });
    const broken = { ...backup, library: [{ ...image, license: '' }] };
    expect(await status('/api/admin/backup', { cookie: admin, body: broken })).toBe(400);
    expect(await json('/api/vocab')).toEqual([]);

    expect(await status('/api/admin/backup', { cookie: admin, body: backup })).toBe(204);
    expect(await json('/api/vocab')).toEqual(packs);
    expect(await json('/api/library')).toHaveLength(1);
  });
});
