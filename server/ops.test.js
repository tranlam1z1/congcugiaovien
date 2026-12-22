import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { onRequestPost as gopY } from '../functions/api/gop-y.js';
import { handle, hmac, signingString } from './api.js';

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
  return {
    prepare,
    batch: async (statements) => {
      for (const s of statements) await s.run();
    },
    sqlite,
  };
}

let env;
beforeEach(() => {
  env = { DB: fakeD1(), GOOGLE_CLIENT_ID: 'google-id', ADMIN_EMAILS: 'chu@x.vn', PAYOS_CHECKSUM_KEY: 'checksum' };
});
afterEach(() => vi.unstubAllGlobals());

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
const get = async (path, cookie) => (await call(path, { cookie })).json();

async function admin() {
  const claims = { aud: 'google-id', email_verified: true, email: 'chu@x.vn', name: 'Chủ' };
  const response = await call('/api/auth/callback?code=1&state=abc', {
    cookie: 'oauth_state=abc',
    fetch: async () => Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y` }),
  });
  return response.headers.getSetCookie().find((c) => c.startsWith('sid='))?.split(';')[0];
}

const order = (code = 7) =>
  env.DB.sqlite.exec(`INSERT INTO orders (code, user_id, period, amount) VALUES (${code}, 1, 'month', 49000)`);
const pay = async (orderCode = 7, amount = 49000) => {
  const data = { orderCode, amount, code: '00' };
  return call('/api/payos/webhook', { body: { data, signature: await hmac('checksum', signingString(data)) } });
};
const proUntil = () => env.DB.sqlite.prepare('SELECT pro_until FROM users WHERE id = 1').get().pro_until;
const isPro = () =>
  env.DB.sqlite.prepare("SELECT coalesce(pro_until > datetime('now'), 0) AS pro FROM users WHERE id = 1").get().pro;

describe('hoàn tiền và log webhook', () => {
  test('hoàn tiền thu lại thời hạn, webhook gửi lại không kích hoạt', async () => {
    const cookie = await admin();
    order();
    await pay();
    expect(isPro()).toBe(1);
    expect((await call('/api/admin/orders', { cookie, body: { code: 7, action: 'refund' } })).status).toBe(204);
    expect(isPro()).toBe(0);
    const after = proUntil();
    await pay();
    await call('/api/admin/orders', { cookie, body: { code: 7 } });
    expect(proUntil()).toBe(after);
    expect((await get('/api/admin/orders', cookie)).orders[0].status).toBe('refunded');
  });

  test('chỉ hoàn đơn đã trả, hoàn hai lần không trừ thêm', async () => {
    const cookie = await admin();
    order();
    const refund = () => call('/api/admin/orders', { cookie, body: { code: 7, action: 'refund' } });
    expect((await refund()).status).toBe(409);
    await pay();
    await refund();
    expect((await refund()).status).toBe(409);
  });

  test('log ghi kết quả từng lần gọi, không giữ dữ liệu thô', async () => {
    const cookie = await admin();
    order();
    await call('/api/payos/webhook', { body: { data: { orderCode: 7 }, signature: 'sai' } });
    await pay(7, 1);
    await pay();
    await pay(999);
    const { log } = await get('/api/admin/orders', cookie);
    expect(log.map((row) => [row.code, row.result])).toEqual([
      [999, 'Đơn lạ'],
      [7, 'Đã kích hoạt'],
      [7, 'Sai số tiền'],
      [7, 'Sai chữ ký'],
    ]);
  });

  test('spam sai chữ ký không đẩy log thật ra ngoài', async () => {
    const cookie = await admin();
    order();
    await pay();
    for (let i = 0; i < 60; i++) {
      await call('/api/payos/webhook', { body: { data: { orderCode: i }, signature: 'sai' } });
    }
    const { log } = await get('/api/admin/orders', cookie);
    expect(log.filter((row) => row.result === 'Sai chữ ký')).toHaveLength(50);
    expect(log.some((row) => row.result === 'Đã kích hoạt')).toBe(true);
  });
});

describe('tổng quan, người dùng, góp ý', () => {
  test('đếm từ khoá tìm không ra và lỗi JS, không kèm danh tính', async () => {
    const cookie = await admin();
    const miss = (q) => call('/api/tim-khong-ra', { cookie, body: { q } });
    await miss('  Phiếu   Hoá ');
    await miss('phiếu hoá');
    expect((await miss('a')).status).toBe(400);
    await miss('gui lan@x.vn 0912345678');
    await call('/api/loi', { body: { message: 'TypeError: x is not a function (a.js:1:2)' } });
    await call('/api/loi', { body: { message: 'TypeError: x is not a function (a.js:1:2)' } });
    const data = await get('/api/admin/overview', cookie);
    expect(data.misses).toEqual([
      { q: 'phiếu hoá', n: 2 },
      { q: 'gui … …', n: 1 },
    ]);
    expect(data.errors).toMatchObject([{ message: 'TypeError: x is not a function (a.js:1:2)', n: 2 }]);
  });

  test('chặn bơm rác: quá 500 mục khác nhau trong ngày thì bỏ qua mục mới', async () => {
    for (let i = 0; i < 502; i++) await call('/api/loi', { body: { message: `lỗi ${i}` } });
    expect(env.DB.sqlite.prepare('SELECT count(*) AS n FROM js_errors').get().n).toBe(500);
  });

  test('top 10 công cụ và số góp ý mới', async () => {
    const cookie = await admin();
    for (let i = 0; i < 12; i++) await call('/api/event', { body: { tool: `cong-cu-${i}`, kind: 'open' } });
    env.DB.sqlite.exec("INSERT INTO gop_y (subject, message, email) VALUES ('a','b',''), ('c','d','')");
    await call('/api/admin/feedback', { cookie, body: { id: 1, status: 'xong' } });
    const data = await get('/api/admin/overview', cookie);
    expect(data.tools).toHaveLength(10);
    expect(data.newFeedback).toBe(1);
  });

  test('người dùng có lượt dùng tháng này', async () => {
    const cookie = await admin();
    env.DB.sqlite.exec(`INSERT INTO usage (user_id, day, n) VALUES
      (1, date('now', '+7 hours'), 3), (1, '2000-01-01', 50)`);
    expect((await get('/api/admin/users', cookie))[0].used_month).toBe(3);
  });

  test('nhật ký ghi email đã che khi xoá người dùng', async () => {
    const cookie = await admin();
    env.DB.sqlite.exec("INSERT INTO users (id, email) VALUES (9, 'lan.nguyen@x.vn')");
    await call('/api/admin/users', { cookie, body: { id: 9, action: 'delete', days: 30, reason: '' } });
    const [{ detail }] = await get('/api/admin/audit', cookie);
    expect(JSON.parse(detail)).toEqual({ id: 9, action: 'delete', email: 'la***@x.vn' });
  });

  test('đơn và góp ý: tìm được mục cũ, tải thêm được', async () => {
    const cookie = await admin();
    env.DB.sqlite.exec("INSERT INTO users (id, email) VALUES (9, 'lan@x.vn')");
    for (let i = 1; i <= 205; i++) {
      env.DB.sqlite.exec(`INSERT INTO orders (code, user_id, period, amount) VALUES (${1000 + i}, ${i === 1 ? 9 : 1}, 'month', 49000)`);
      env.DB.sqlite.exec(`INSERT INTO gop_y (subject, message, email) VALUES ('a', 'b', '${i === 1 ? 'Lan@x.vn' : ''}')`);
    }
    const codes = async (query) => (await get(`/api/admin/orders?${query}`, cookie)).orders.map((o) => o.code);
    expect(await codes('')).toHaveLength(200);
    expect(await codes('n=400')).toHaveLength(205);
    expect(await codes('n=-1')).toHaveLength(200);
    expect(await codes('q=1001')).toEqual([1001]);
    expect(await codes('q=LAN@')).toEqual([1001]);
    expect(await codes('q=%25')).toEqual([]);
    expect(await get('/api/admin/feedback', cookie)).toHaveLength(200);
    expect(await get('/api/admin/feedback?n=400', cookie)).toHaveLength(205);
    expect((await get('/api/admin/feedback?q=lan@', cookie)).map((g) => g.id)).toEqual([1]);
  });

  test('góp ý lưu ghi chú và công cụ, đổi trạng thái không xoá chúng', async () => {
    const cookie = await admin();
    env.DB.sqlite.exec("INSERT INTO gop_y (subject, message, email) VALUES ('a','b','')");
    const save = (body) => call('/api/admin/feedback', { cookie, body: { id: 1, ...body } });
    await save({ note: 'gọi lại', tool: 'sudoku' });
    await save({ status: 'xong' });
    expect((await get('/api/admin/feedback', cookie))[0]).toMatchObject({
      status: 'xong',
      note: 'gọi lại',
      tool: 'sudoku',
    });
    expect((await save({ tool: '../x' })).status).toBe(400);
    expect((await save({})).status).toBe(400);
  });
});

describe('Turnstile', () => {
  const send = (body) =>
    gopY({
      request: new Request('https://web.vn/api/gop-y', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: 'chào', ...body }),
      }),
      env,
    });

  test('không có secret thì bỏ qua kiểm', async () => {
    expect((await send({})).status).toBe(204);
  });

  test('có secret: thiếu hoặc sai token bị từ chối', async () => {
    env.TURNSTILE_SECRET = 's';
    vi.stubGlobal('fetch', async (_url, init) => Response.json({ success: init.body.get('response') === 'tot' }));
    expect((await send({})).status).toBe(403);
    expect((await send({ token: 'xau' })).status).toBe(403);
    expect((await send({ token: 'tot' })).status).toBe(204);
  });
});
