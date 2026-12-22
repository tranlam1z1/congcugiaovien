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

/** Xuất bản mọi bản nháp đang chờ. */
async function publishAll(cookie) {
  const { drafts } = await (await call('/api/admin/publish', { cookie })).json();
  for (const { id } of drafts) expect((await call('/api/admin/publish', { cookie, body: { id } })).status).toBe(204);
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
    await publishAll(admin);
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

  test('admin không tự khoá hay tự xoá chính mình', async () => {
    const admin = await login('chu@x.vn');
    const { id } = env.DB.sqlite.prepare("SELECT id FROM users WHERE email = 'chu@x.vn'").get();
    for (const action of ['lock', 'delete']) {
      expect((await call('/api/admin/users', { cookie: admin, body: { id, action } })).status).toBe(409);
    }
    expect((await me(admin)).user.admin).toBe(true);
  });

  test('tìm người dùng không phân biệt hoa thường, kể cả chữ có dấu', async () => {
    const admin = await login('chu@x.vn');
    env.DB.sqlite.exec("INSERT INTO users (email, name) VALUES ('anh@x.vn', 'Đặng Ánh'), ('hoa@x.vn', 'ĐỖ THỊ HOA')");
    const find = async (q) =>
      (await (await call(`/api/admin/users?q=${encodeURIComponent(q)}`, { cookie: admin })).json()).map((u) => u.email);
    for (const q of ['đặng ánh', 'ĐẶNG', 'ánh', 'ặng', 'đặng'.normalize('NFD'), 'ANH@']) expect(await find(q)).toEqual(['anh@x.vn']);
    expect(await find('đỗ thị')).toEqual(['hoa@x.vn']);
    expect(await find('không có')).toEqual([]);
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

describe('dùng thử và mã giảm giá', () => {
  const payos = async () => Response.json({ data: { checkoutUrl: 'https://pay.payos.vn/x' } });
  const userId = (email) => env.DB.sqlite.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
  const coupon = (admin, extra) =>
    call('/api/admin/coupons', {
      cookie: admin,
      body: { code: 'tet2027', percent: 50, amount: 0, expires: '', maxUses: 1, period: '', ...extra },
    });
  const buy = (cookie, extra) =>
    call('/api/orders', { cookie, body: { period: 'month', ...extra }, fetch: payos });

  test('dùng thử 7 ngày đúng một lần, xoá tài khoản rồi tạo lại cũng không được thêm', async () => {
    const admin = await login('chu@x.vn');
    let cookie = await login('lan@x.vn');
    expect((await me(cookie)).trialAvailable).toBe(true);
    expect((await call('/api/trial', { cookie, body: {} })).status).toBe(204);
    expect((await me(cookie)).user.plan).toBe('pro');
    expect((await call('/api/trial', { cookie, body: {} })).status).toBe(409);
    await call('/api/admin/users', { cookie: admin, body: { id: userId('lan@x.vn'), action: 'delete' } });
    cookie = await login('lan@x.vn');
    expect((await me(cookie)).trialAvailable).toBe(false);
  });

  test('mã giảm đúng tiền, hết lượt sau khi đơn đã trả', async () => {
    const admin = await login('chu@x.vn');
    expect((await coupon(admin)).status).toBe(204);
    const cookie = await login('lan@x.vn');
    expect((await buy(cookie, { coupon: ' Tet2027 ' })).status).toBe(200);
    const [order] = (await me(cookie)).orders;
    expect(order.amount).toBe(24500);
    const data = { orderCode: order.code, amount: 24500, code: '00' };
    await call('/api/payos/webhook', { body: { data, signature: await hmac('checksum', signingString(data)) } });
    expect((await buy(cookie, { coupon: 'TET2027' })).status).toBe(400);
  });

  test('mã sai, hết hạn, sai kỳ bị từ chối; chỉ admin tạo được mã', async () => {
    const admin = await login('chu@x.vn');
    const cookie = await login('lan@x.vn');
    expect((await coupon(cookie)).status).toBe(403);
    expect((await coupon(admin, { percent: 100 })).status).toBe(400);
    expect((await coupon(admin, { percent: 10, amount: 1000 })).status).toBe(400);
    expect((await coupon(admin, { expires: '2027-99-99' })).status).toBe(400);
    expect((await buy(cookie, { coupon: 'KHONGCO' })).status).toBe(400);
    await coupon(admin, { code: 'CU', expires: '2000-01-01' });
    await coupon(admin, { code: 'NAM', period: 'year' });
    expect((await buy(cookie, { coupon: 'CU' })).status).toBe(400);
    expect((await buy(cookie, { coupon: 'NAM' })).status).toBe(400);
  });
});

describe('doanh thu và nội dung', () => {
  test('doanh thu chỉ tính đơn đã trả', async () => {
    const admin = await login('chu@x.vn');
    env.DB.sqlite.exec(`INSERT INTO orders (code, user_id, period, amount, status, paid_at)
      VALUES (1, 1, 'month', 49000, 'paid', datetime('now')), (2, 1, 'month', 49000, 'pending', NULL)`);
    const data = await (await call('/api/admin/revenue', { cookie: admin })).json();
    expect(data.days).toEqual([{ day: expect.any(String), orders: 1, amount: 49000 }]);
    expect(data.totals).toMatchObject({ newUsers: 1, paying: 1, users: 1, expiring: 0 });
  });

  test('thông báo và trang tĩnh: admin lưu, ai cũng đọc; link lạ bị từ chối', async () => {
    const admin = await login('chu@x.vn');
    const body = {
      notice: { text: 'Đã có phiếu ôn Tết', link: '/phieu-on-tet', from: '', to: '' },
      pages: { about: '## Chào', privacy: '', faq: '' },
    };
    expect((await call('/api/admin/content', { body })).status).toBe(401);
    expect((await call('/api/admin/content', { cookie: admin, body })).status).toBe(204);
    expect((await (await call('/api/content')).json()).notice.text).toBe('');
    await publishAll(admin);
    expect(await (await call('/api/content')).json()).toEqual(body);
    for (const link of ['javascript:alert(1)', '//xau.vn', '/\\xau.vn']) {
      const bad = { ...body, notice: { ...body.notice, link } };
      expect((await call('/api/admin/content', { cookie: admin, body: bad })).status).toBe(400);
    }
  });
});

describe('lưu nội dung', () => {
  const save = (cookie, extra = {}) =>
    call('/api/saved', { cookie, body: { tool: 'bingo', name: 'Con vật', data: { words: 'cat' }, ...extra } });
  const list = async (cookie) => (await call('/api/saved', { cookie })).json();

  test('Free tối đa 10 mục, xoá thì lưu được tiếp; Pro không bị chặn ở 10', async () => {
    const cookie = await login('lan@x.vn');
    for (let i = 0; i < 10; i++) expect((await save(cookie)).status).toBe(204);
    expect((await save(cookie)).status).toBe(409);
    const [item] = await list(cookie);
    await call('/api/saved/delete', { cookie, body: { id: item.id } });
    expect((await save(cookie)).status).toBe(204);
    env.DB.sqlite.exec("UPDATE users SET pro_until = '2999-01-01'");
    expect((await save(cookie)).status).toBe(204);
  });

  test('không lưu tên học sinh, người khác không đọc và không xoá được', async () => {
    const lan = await login('lan@x.vn');
    await save(lan, { data: { words: 'cat', students: 'An', logo: 'data:x', list: 'Bình', stars: { An: 1 } } });
    const [item] = await list(lan);
    expect(item).toMatchObject({ tool: 'bingo', name: 'Con vật', data: { words: 'cat' } });
    expect(Object.keys(item.data)).toEqual(['words']);
    const other = await login('khac@x.vn');
    expect(await list(other)).toEqual([]);
    await call('/api/saved/delete', { cookie: other, body: { id: item.id } });
    expect(await list(lan)).toHaveLength(1);
  });

  test('chưa đăng nhập hoặc dữ liệu sai thì từ chối', async () => {
    expect((await save(undefined)).status).toBe(401);
    const cookie = await login('lan@x.vn');
    for (const extra of [{ tool: '../x' }, { name: ' ' }, { data: 'chữ' }, { data: [1] }]) {
      expect((await save(cookie, extra)).status).toBe(400);
    }
    expect((await save(cookie, { data: { words: 'a'.repeat(30_000) } })).status).toBe(413);
  });
});

describe('đăng ký bằng mật khẩu', () => {
  const ACCOUNT = { username: 'colan', password: 'mat-khau-dai', email: 'Lan@x.vn', phone: '+84 912 345 678' };
  const sid = (response) => response.headers.getSetCookie().find((c) => c.startsWith('sid='))?.split(';')[0];
  const register = (change) => call('/api/auth/register', { body: { ...ACCOUNT, ...change } });
  const signIn = (id, password = ACCOUNT.password) => call('/api/auth/login', { body: { id, password } });

  test('đăng ký xong có phiên, đăng nhập được bằng tên hoặc email', async () => {
    const response = await register();
    expect(response.status).toBe(204);
    expect((await me(sid(response))).user).toMatchObject({ email: 'lan@x.vn', name: 'colan', plan: 'free' });
    expect(sid(await signIn('ColAn'))).toBeTruthy();
    expect(sid(await signIn('lan@x.vn'))).toBeTruthy();
    const row = env.DB.sqlite.prepare('SELECT phone, hash FROM passwords').get();
    expect(row.phone).toBe('0912345678');
    expect(row.hash).not.toContain(ACCOUNT.password);
  });

  test('từ chối dữ liệu sai, trùng, hoặc email đã có quyền', async () => {
    for (const change of [{ username: 'a b' }, { password: 'ngan' }, { email: 'sai' }, { phone: '123' }]) {
      expect((await register(change)).status).toBe(400);
    }
    expect((await register({ email: 'chu@x.vn' })).status).toBe(409);
    await login('google@x.vn');
    expect((await register({ email: 'google@x.vn' })).status).toBe(409);
    await register();
    expect((await register({ email: 'khac@x.vn' })).status).toBe(409);
    expect((await register({ username: 'khac' })).status).toBe(409);
    expect(env.DB.sqlite.prepare('SELECT count(*) AS n FROM users').get().n).toBe(2);
  });

  test('sai 5 lần thì tạm khoá', async () => {
    await register();
    for (let i = 0; i < 5; i++) expect((await signIn('colan', 'sai-mat-khau')).status).toBe(401);
    expect((await signIn('colan')).status).toBe(429);
    expect((await signIn('khong-co')).status).toBe(401);
  });

  test('email chưa xác thực: không được dùng thử, không có quyền quản trị', async () => {
    const cookie = sid(await register());
    expect((await me(cookie)).trialAvailable).toBe(false);
    expect((await call('/api/trial', { cookie, body: {} })).status).toBe(409);
    env.ADMIN_EMAILS = 'lan@x.vn';
    expect((await call('/api/admin/users', { cookie })).status).toBe(403);
  });

  test('đăng nhập Google cùng email thì thu hồi mật khẩu và phiên cũ', async () => {
    const stranger = sid(await register());
    const owner = await login('lan@x.vn');
    expect((await me(stranger)).user).toBeNull();
    expect((await me(owner)).user.email).toBe('lan@x.vn');
    expect((await signIn('colan')).status).toBe(401);
  });
});

describe('mã đăng nhập, biên nhận, nhắc gia hạn qua email', () => {
  let sent;
  const post = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body) });
    return new Response('{}');
  };
  const mail = (path, body) => call(path, { body, fetch: post });
  const code = () => sent.at(-1).body.subject.match(/\d{6}/)[0];
  const sid = (response) => response.headers.getSetCookie()[0]?.split(';')[0];
  beforeEach(() => {
    sent = [];
    Object.assign(env, { RESEND_API_KEY: 'r', EMAIL_FROM: 'web@x.vn', CRON_SECRET: 'cron' });
  });

  test('mã đúng dùng được một lần và có quyền theo email', async () => {
    expect((await mail('/api/auth/code', { email: 'Chu@x.vn' })).status).toBe(204);
    const body = { email: 'chu@x.vn', code: code() };
    const response = await mail('/api/auth/code/login', body);
    expect((await me(sid(response))).user).toMatchObject({ email: 'chu@x.vn', admin: true });
    expect((await mail('/api/auth/code/login', body)).status).toBe(401);
  });

  test('sai 5 lần thì mã hỏng; xin mã liên tục bị chặn', async () => {
    await mail('/api/auth/code', { email: 'lan@x.vn' });
    const right = code();
    const wrong = right === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) {
      expect((await mail('/api/auth/code/login', { email: 'lan@x.vn', code: wrong })).status).toBe(401);
    }
    expect((await mail('/api/auth/code/login', { email: 'lan@x.vn', code: right })).status).toBe(401);
    expect((await mail('/api/auth/code', { email: 'lan@x.vn' })).status).toBe(429);
    const later = () => env.DB.sqlite.exec("UPDATE email_codes SET sent_at = datetime('now', '-2 minutes')");
    for (let i = 0; i < 4; i++) {
      later();
      expect((await mail('/api/auth/code', { email: 'lan@x.vn' })).status).toBe(204);
    }
    later();
    expect((await mail('/api/auth/code', { email: 'lan@x.vn' })).status).toBe(429);
  });

  test('mã qua email thu hồi mật khẩu người khác đã đặt', async () => {
    const stranger = sid(
      await mail('/api/auth/register', { username: 'colan', password: 'mat-khau-dai', email: 'lan@x.vn', phone: '0912345678' }),
    );
    expect((await call('/api/school', { cookie: stranger })).status).toBe(403);
    await mail('/api/auth/code', { email: 'lan@x.vn' });
    await mail('/api/auth/code/login', { email: 'lan@x.vn', code: code() });
    expect((await me(stranger)).user).toBeNull();
    expect((await mail('/api/auth/login', { id: 'colan', password: 'mat-khau-dai' })).status).toBe(401);
  });

  test('chưa cấu hình email thì báo 503 và trang biết để ẩn', async () => {
    delete env.RESEND_API_KEY;
    expect((await mail('/api/auth/code', { email: 'lan@x.vn' })).status).toBe(503);
    expect((await me()).emailLogin).toBe(false);
  });

  test('nhắc 7 ngày rồi 1 ngày, mỗi mốc một lần, cần khoá', async () => {
    await login('lan@x.vn');
    const until = (time) => env.DB.sqlite.prepare("UPDATE users SET pro_until = datetime('now', ?)").run(time);
    const cron = (key) =>
      handle(
        new Request('https://web.vn/api/cron/nhac-gia-han', {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
          body: '{}',
        }),
        env,
        post,
      );
    until('+5 days');
    expect((await cron('sai')).status).toBe(401);
    expect(await (await cron('cron')).json()).toEqual({ sent: 1 });
    expect(sent[0].body[0].to).toEqual(['lan@x.vn']);
    expect(await (await cron('cron')).json()).toEqual({ sent: 0 });
    until('+20 hours');
    expect(await (await cron('cron')).json()).toEqual({ sent: 1 });
  });

  test('webhook gửi một biên nhận; email lỗi vẫn kích hoạt', async () => {
    const cookie = await login('lan@x.vn');
    const { id } = env.DB.sqlite.prepare('SELECT id FROM users').get();
    const pay = async (orderCode, fetch) => {
      env.DB.sqlite.prepare("INSERT OR IGNORE INTO orders (code, user_id, period, amount) VALUES (?, ?, 'month', 49000)").run(orderCode, id);
      const data = { orderCode, amount: 49000, code: '00' };
      return call('/api/payos/webhook', { body: { data, signature: await hmac('checksum', signingString(data)) }, fetch });
    };
    await pay(1, post);
    await pay(1, post);
    expect(sent).toHaveLength(1);
    expect(sent[0].body.text).toContain('49.000');
    expect((await pay(2, async () => new Response('', { status: 500 }))).status).toBe(200);
    expect((await me(cookie)).orders.every((o) => o.status === 'paid')).toBe(true);
  });
});
