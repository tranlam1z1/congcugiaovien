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

async function publishAll(cookie) {
  const { drafts } = await json('/api/admin/publish', { cookie });
  for (const { id } of drafts) expect(await status('/api/admin/publish', { cookie, body: { id } })).toBe(204);
}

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

  test('hạn dùng phải là ngày có thật; sửa trường đã xoá thì báo lỗi', async () => {
    const admin = await login('chu@x.vn');
    const save = (extra) => status('/api/admin/schools', { cookie: admin, body: { ...SCHOOL, ...extra } });
    expect(await save({ expires: '2027-99-99' })).toBe(400);
    expect(await save({ expires: '2027-02-30' })).toBe(400);
    expect(await save({ id: 99 })).toBe(404);
    expect(await save({})).toBe(204);
    const [{ id }] = await json('/api/admin/schools', { cookie: admin });
    expect(await save({ id, name: 'Tên mới' })).toBe(204);
    expect((await json('/api/admin/schools', { cookie: admin }))[0].name).toBe('Tên mới');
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
    expect(await json('/api/vocab')).toEqual([]);
    await publishAll(admin);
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
    for (const path of ['users', 'config', 'backup', 'audit', 'revenue', 'publish', 'draft?key=config']) {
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
    await publishAll(admin);
    await call('/api/admin/library', { cookie: admin, body: image });
    const backup = await json('/api/admin/backup', { cookie: admin });
    expect(backup).toMatchObject({ vocab: packs, library: [image] });

    await call('/api/admin/vocab', { cookie: admin, body: { packs: [] } });
    await publishAll(admin);
    const broken = { ...backup, library: [{ ...image, license: '' }] };
    expect(await status('/api/admin/backup', { cookie: admin, body: broken })).toBe(400);
    expect(await json('/api/vocab')).toEqual([]);

    expect(await status('/api/admin/backup', { cookie: admin, body: backup })).toBe(204);
    await publishAll(admin);
    expect(await json('/api/vocab')).toEqual(packs);
    expect(await json('/api/library')).toHaveLength(1);
  });
});

describe('gói Trường: mã mời, logo, thư viện chung', () => {
  const logo = 'data:image/png;base64,iVBORw0KGgo=';
  async function setup(extra) {
    const admin = await login('chu@x.vn');
    await call('/api/admin/schools', { cookie: admin, body: { ...SCHOOL, seats: 2, ...extra } });
    const [{ id }] = await json('/api/admin/schools', { cookie: admin });
    const manager = await login('hieu@x.vn');
    const act = (action, more) => status('/api/school', { cookie: manager, body: { id, action, ...more } });
    const mine = async () => (await json('/api/school', { cookie: manager }))[0];
    const join = (cookie, code) => status('/api/school/join', { cookie, body: { code } });
    return { admin, id, manager, act, mine, join };
  }

  test('vào trường bằng mã, hết ghế thì chặn, tắt mã thì hết dùng được', async () => {
    const { act, mine, join } = await setup();
    expect(await act('code')).toBe(204);
    const { code } = await mine();
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    const lan = await login('lan@x.vn');
    expect(await join(lan, 'SAIMA234')).toBe(404);
    expect(await join(lan, ` ${code.toLowerCase()} `)).toBe(204);
    expect(await join(lan, code)).toBe(204);
    expect((await json('/api/me', { cookie: lan })).user.plan).toBe('pro');
    expect(await join(await login('mai@x.vn'), code)).toBe(204);
    expect(await join(await login('tu@x.vn'), code)).toBe(409);
    expect(await act('code-off')).toBe(204);
    expect(await join(lan, code)).toBe(404);
    expect(await status('/api/school/join', { body: { code } })).toBe(401);
  });

  test('logo: chỉ quản lý đặt được, chỉ thành viên đọc được', async () => {
    const { id, act, join, mine } = await setup();
    expect(await act('logo', { data: 'data:image/svg+xml;base64,PHN2Zz4=' })).toBe(400);
    expect(await act('logo', { data: 'data:image/png;base64,' + 'A'.repeat(30_000) })).toBe(204);
    expect(await act('logo', { data: logo })).toBe(204);
    await act('code');
    const lan = await login('lan@x.vn');
    expect(await status('/api/school', { cookie: lan, body: { id, action: 'logo', data: logo } })).toBe(403);
    expect(await json('/api/school/shared', { cookie: lan })).toEqual({ logo: '', items: [] });
    await join(lan, (await mine()).code);
    expect((await json('/api/school/shared', { cookie: lan })).logo).toBe(logo);
    expect(await act('logo', { data: '' })).toBe(204);
    expect((await json('/api/school/shared', { cookie: lan })).logo).toBe('');
  });

  test('thư viện chung: bỏ dữ liệu học sinh, chỉ tác giả hoặc quản lý xoá, xoá gói thì xoá hết', async () => {
    const { admin, id, manager, act, mine } = await setup();
    for (const email of ['lan@x.vn', 'mai@x.vn']) await act('add', { email });
    const [lan, mai, other] = [await login('lan@x.vn'), await login('mai@x.vn'), await login('la@x.vn')];
    const item = { tool: 'phieu-toan', name: 'Đề tuần 1', data: { count: 5, students: 'An', logo } };
    const share = (cookie, body = item) => status('/api/school/shared', { cookie, body });
    expect(await share(other)).toBe(403);
    expect(await share(lan, { ...item, name: ' ' })).toBe(400);
    expect(await share(lan)).toBe(204);
    const { items } = await json('/api/school/shared', { cookie: mai });
    expect(items).toMatchObject([{ name: 'Đề tuần 1', data: { count: 5 }, mine: false }]);
    expect(items[0].data).toEqual({ count: 5 });
    expect((await mine()).items).toHaveLength(1);

    const remove = (cookie) => status('/api/school/shared/delete', { cookie, body: { id: items[0].id } });
    expect(await remove(mai)).toBe(403);
    expect(await remove(other)).toBe(403);
    expect(await remove(manager)).toBe(204);
    await share(lan);
    const [again] = (await json('/api/school/shared', { cookie: lan })).items;
    expect(again.mine).toBe(true);
    expect(await status('/api/school/shared/delete', { cookie: lan, body: { id: again.id } })).toBe(204);

    await share(lan);
    await status('/api/admin/schools/delete', { cookie: admin, body: { id } });
    for (const table of ['school_codes', 'school_logos', 'school_items']) {
      expect(await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first()).toEqual({ n: 0 });
    }
  });
});

describe('nháp, xuất bản, khôi phục', () => {
  const rows = (text) => [{ kind: 'danh-hieu', group: '', text }];
  const save = (cookie, text) => status('/api/admin/bank', { cookie, body: { rows: rows(text) } });
  const live = async () => (await json('/api/bank'))[0]?.text;

  test('biên tập viên gửi nháp, admin duyệt đúng bản đã xem, khôi phục được', async () => {
    env.EDITOR_EMAILS = 'bt@x.vn';
    const editor = await login('bt@x.vn');
    const admin = await login('chu@x.vn');
    expect(await save(editor, 'Bản một')).toBe(204);
    expect(await live()).toBeUndefined();
    expect(await json('/api/admin/draft?key=bank', { cookie: editor })).toEqual({ draft: true, value: rows('Bản một') });
    const { drafts } = await json('/api/admin/publish', { cookie: admin });
    expect(drafts[0]).toMatchObject({ key: 'bank', by_email: 'bt@x.vn', live: [] });
    expect(await status('/api/admin/publish', { cookie: editor, body: { id: drafts[0].id } })).toBe(403);

    await save(editor, 'Bản hai');
    expect(await status('/api/admin/publish', { cookie: admin, body: { id: drafts[0].id } })).toBe(409);
    await publishAll(admin);
    expect(await live()).toBe('Bản hai');

    await save(admin, 'Bản ba');
    await publishAll(admin);
    const { versions } = await json('/api/admin/publish', { cookie: admin });
    expect(versions).toHaveLength(2);
    expect(await status('/api/admin/publish/restore', { cookie: admin, body: { id: versions[1].id } })).toBe(204);
    expect(await live()).toBe('Bản hai');
  });

  test('lần xuất bản đầu giữ lại bản đang chạy từ trước', async () => {
    const admin = await login('chu@x.vn');
    await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('bank', ?)").bind(JSON.stringify(rows('Cũ'))).run();
    await save(admin, 'Mới');
    await publishAll(admin);
    const { versions } = await json('/api/admin/publish', { cookie: admin });
    await status('/api/admin/publish/restore', { cookie: admin, body: { id: versions.at(-1).id } });
    expect(await live()).toBe('Cũ');
  });

  test('tranh chỉ nhận đường nét, cần nguồn và giấy phép', async () => {
    const admin = await login('chu@x.vn');
    const picture = { kind: 'tranh', group: 'Cá', text: '0 0 24 24\nM1 1L5 5Z', source: 'Tự vẽ', license: 'CC0' };
    const send = (patch) => status('/api/admin/bank', { cookie: admin, body: { rows: [{ ...picture, ...patch }] } });
    expect(await send({})).toBe(204);
    expect(await send({ license: '' })).toBe(400);
    expect(await send({ text: '0 0 24 24\nM1 1"/><script>' })).toBe(400);
    expect(await send({ kind: 'la' })).toBe(400);
  });
});
