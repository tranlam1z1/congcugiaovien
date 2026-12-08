import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeEach, describe, expect, test } from 'vitest';
import { handle, hmac, signingString } from './api.js';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

/** D1 giả trên SQLite thật. */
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
  env = {
    DB: fakeD1(),
    GOOGLE_CLIENT_ID: 'google-id',
    GOOGLE_CLIENT_SECRET: 's',
    ADMIN_EMAILS: 'chu@x.vn',
    PAYOS_CLIENT_ID: 'c',
    PAYOS_API_KEY: 'k',
    PAYOS_CHECKSUM_KEY: 'checksum',
  };
});

const google = (claims) => async () =>
  Response.json({
    id_token: `x.${Buffer.from(JSON.stringify({ aud: 'google-id', email_verified: true, ...claims })).toString('base64url')}.y`,
  });

const call = (path, { body, cookie, fetch, type = 'application/json' } = {}) =>
  handle(
    new Request(`https://web.vn${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(body && { 'content-type': type }), ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    }),
    env,
    fetch,
  );

async function login(email, claims = {}) {
  const response = await call('/api/auth/callback?code=1&state=abc', {
    cookie: 'oauth_state=abc',
    fetch: google({ email, name: 'Cô Lan', ...claims }),
  });
  return response.headers.getSetCookie().find((c) => c.startsWith('sid='))?.split(';')[0];
}

const me = async (cookie) => (await call('/api/me', { cookie })).json();

describe('đăng nhập', () => {
  test('tạo tài khoản Free và nhận phiên', async () => {
    const cookie = await login('lan@x.vn');
    expect((await me(cookie)).user).toMatchObject({ email: 'lan@x.vn', plan: 'free', admin: false });
  });

  test('từ chối khi sai state hoặc token của ứng dụng khác', async () => {
    const bad = await call('/api/auth/callback?code=1&state=abc', {
      cookie: 'oauth_state=khac',
      fetch: google({ email: 'a@x.vn' }),
    });
    expect(bad.headers.get('location')).toContain('loi=');
    expect(await login('a@x.vn', { aud: 'app-khac' })).toBeUndefined();
    expect(await login('a@x.vn', { email_verified: false })).toBeUndefined();
  });

  test('giữ tối đa 3 thiết bị', async () => {
    const cookies = [];
    for (let i = 0; i < 4; i++) cookies.push(await login('lan@x.vn'));
    expect((await me(cookies[0])).user).toBeNull();
    expect((await me(cookies[3])).user).not.toBeNull();
  });
});

describe('lượt dùng', () => {
  test('Free hết lượt thì chặn, khách chưa đăng nhập bị từ chối', async () => {
    const admin = await login('chu@x.vn');
    await call('/api/admin/config', {
      cookie: admin,
      body: { priceMonth: 49000, priceYear: 399000, limitGuest: 5, limitFree: 2, access: {} },
    });
    const cookie = await login('lan@x.vn');
    const use = async () => (await call('/api/usage', { cookie, body: {} })).status;
    expect([await use(), await use(), await use()]).toEqual([204, 204, 429]);
    expect((await call('/api/usage', { body: {} })).status).toBe(401);
  });
});

describe('thanh toán', () => {
  const payos = async () => Response.json({ data: { checkoutUrl: 'https://pay.payos.vn/x' } });
  const send = async (data, signature) =>
    call('/api/payos/webhook', {
      body: { data, signature: signature ?? (await hmac('checksum', signingString(data))) },
    });

  async function order() {
    const cookie = await login('lan@x.vn');
    await call('/api/orders', { cookie, body: { period: 'month' }, fetch: payos });
    return { cookie, code: (await me(cookie)).orders[0].code };
  }

  test('webhook hợp lệ lên Pro một lần, gửi lại không cộng thêm', async () => {
    const { cookie, code } = await order();
    const data = { orderCode: code, amount: 49000, code: '00' };
    expect((await send(data)).status).toBe(200);
    const until = (await me(cookie)).user.proUntil;
    await send(data);
    expect((await me(cookie)).user).toMatchObject({ plan: 'pro', proUntil: until });
  });

  test('sai chữ ký hoặc sai số tiền thì không kích hoạt', async () => {
    const { cookie, code } = await order();
    expect((await send({ orderCode: code, amount: 49000, code: '00' }, 'sai')).status).toBe(401);
    expect((await send({ orderCode: code, amount: 1000, code: '00' })).status).toBe(400);
    expect((await me(cookie)).user.plan).toBe('free');
  });
});

describe('quản trị', () => {
  test('chỉ email trong ADMIN_EMAILS vào được', async () => {
    expect((await call('/api/admin/users')).status).toBe(401);
    expect((await call('/api/admin/users', { cookie: await login('lan@x.vn') })).status).toBe(403);
    expect((await call('/api/admin/users', { cookie: await login('chu@x.vn') })).status).toBe(200);
  });

  test('cấp gói cần lý do; khoá tài khoản thì mất phiên', async () => {
    const admin = await login('chu@x.vn');
    const cookie = await login('lan@x.vn');
    const { id } = env.DB.sqlite.prepare("SELECT id FROM users WHERE email = 'lan@x.vn'").get();
    const act = async (body) => (await call('/api/admin/users', { cookie: admin, body: { id, ...body } })).status;
    expect(await act({ action: 'grant', days: 30 })).toBe(400);
    expect(await act({ action: 'grant', days: 30, reason: 'tặng' })).toBe(204);
    expect((await me(cookie)).user.plan).toBe('pro');
    expect(await act({ action: 'lock' })).toBe(204);
    expect((await me(cookie)).user).toBeNull();
  });

  test('tổng quan đếm sự kiện ẩn danh', async () => {
    await call('/api/event', { body: { tool: 'sudoku', kind: 'print' } });
    const admin = await login('chu@x.vn');
    const data = await (await call('/api/admin/overview', { cookie: admin })).json();
    expect(data.tools).toEqual([{ tool: 'sudoku', opens: 0, prints: 1, pdfs: 0 }]);
  });
});

test('POST không phải JSON bị từ chối (CSRF)', async () => {
  expect((await call('/api/auth/logout', { body: {}, type: 'text/plain' })).status).toBe(415);
});
