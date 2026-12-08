// API tài khoản, gói, thanh toán và quản trị (PRD mục 6, 7). Chạy trên Cloudflare Pages Functions + D1.
// Không nhận dữ liệu học sinh: chỉ email, gói, đơn hàng, số lượt dùng.
// shortcut: một file cho cả API, tách theo nhóm khi thêm gói Trường hay mã giảm giá.

export const DEFAULT_CONFIG = {
  priceMonth: 49000,
  priceYear: 399000,
  limitGuest: 5,
  limitFree: 30,
  /** Ghi đè mức truy cập trong meta.ts: { slug: 'guest' | 'free' | 'pro' }. */
  access: {},
};

const SESSION_DAYS = 30;
const MAX_SESSIONS = 3;
const FEEDBACK_STATUSES = ['moi', 'dang-xu-ly', 'xong', 'bo-qua'];
const SLUG = /^[a-z0-9-]{1,60}$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const check = (ok, status, message) => {
  if (!ok) throw new HttpError(status, message);
};

const reply = (status, body, headers = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      'cache-control': 'no-store',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
  });

const redirect = (location, cookies = []) => {
  const headers = new Headers({ location, 'cache-control': 'no-store' });
  for (const value of cookies) headers.append('set-cookie', value);
  return new Response(null, { status: 302, headers });
};

const cookie = (name, value, maxAge) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const readCookie = (request, name) =>
  request.headers
    .get('cookie')
    ?.split(/;\s*/)
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

export async function hmac(key, text) {
  const encoder = new TextEncoder();
  const imported = await crypto.subtle.importKey(
    'raw',
    encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return hex(await crypto.subtle.sign('HMAC', imported, encoder.encode(text)));
}

/** Chuỗi ký của PayOS: các khoá xếp theo bảng chữ cái, `k=v` nối bằng `&`. */
export const signingString = (data) =>
  Object.keys(data)
    .sort()
    .map((key) => {
      const value = data[key];
      if (value === null || value === undefined) return `${key}=`;
      return `${key}=${typeof value === 'object' ? JSON.stringify(value) : value}`;
    })
    .join('&');

const all = async (db, sql, ...values) => (await db.prepare(sql).bind(...values).all()).results;
const first = (db, sql, ...values) => db.prepare(sql).bind(...values).first();
const run = (db, sql, ...values) => db.prepare(sql).bind(...values).run();

/** Ngày theo giờ Việt Nam, để lượt dùng đặt lại lúc nửa đêm. */
const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

async function readConfig(db) {
  const row = await first(db, "SELECT value FROM settings WHERE key = 'config'");
  return { ...DEFAULT_CONFIG, ...(row ? JSON.parse(row.value) : {}) };
}

const isAdmin = (env, email) =>
  (env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .includes(email.toLowerCase());

async function currentUser(request, env) {
  const token = readCookie(request, 'sid');
  if (!token) return null;
  const user = await first(
    env.DB,
    `SELECT u.id, u.email, u.name, u.pro_until, u.pro_until > datetime('now') AS pro
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > datetime('now') AND u.locked = 0`,
    await sha256(token),
  );
  return user && { ...user, plan: user.pro ? 'pro' : 'free', admin: isAdmin(env, user.email) };
}

async function readJson(request) {
  const raw = await request.text();
  check(raw.length <= 20_000, 413, 'Nội dung quá lớn.');
  try {
    const data = JSON.parse(raw);
    check(data && typeof data === 'object', 400, 'Dữ liệu không hợp lệ.');
    return data;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Dữ liệu không hợp lệ.');
  }
}

// ---------- Đăng nhập Google ----------

const callbackUrl = (url) => `${url.origin}/api/auth/callback`;

function startLogin({ env, url }) {
  check(env.GOOGLE_CLIENT_ID, 503, 'Chưa cấu hình đăng nhập.');
  const state = randomToken();
  const target = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  target.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(url),
    response_type: 'code',
    scope: 'openid email profile',
    state,
  }).toString();
  return redirect(target.href, [cookie('oauth_state', state, 600)]);
}

async function finishLogin({ request, env, url, fetch }) {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state || state !== readCookie(request, 'oauth_state')) {
    return redirect('/tai-khoan?loi=dang-nhap');
  }
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: callbackUrl(url),
      grant_type: 'authorization_code',
    }),
  });
  if (!response.ok) return redirect('/tai-khoan?loi=dang-nhap');
  // Token lấy thẳng từ Google qua TLS nên không cần kiểm chữ ký, chỉ kiểm nội dung.
  const payload = (await response.json()).id_token?.split('.')[1];
  const claims =
    payload &&
    JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
      ),
    );
  if (claims?.aud !== env.GOOGLE_CLIENT_ID || !claims.email_verified || !claims.email) {
    return redirect('/tai-khoan?loi=dang-nhap');
  }

  const user = await first(
    env.DB,
    `INSERT INTO users (email, name) VALUES (?, ?)
     ON CONFLICT (email) DO UPDATE SET name = excluded.name
     RETURNING id, locked`,
    claims.email.toLowerCase(),
    String(claims.name ?? '').slice(0, 100),
  );
  if (user.locked) return redirect('/tai-khoan?loi=bi-khoa');

  const token = randomToken();
  await run(
    env.DB,
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', ?))`,
    await sha256(token),
    user.id,
    `+${SESSION_DAYS} days`,
  );
  // Tối đa 3 thiết bị: bỏ phiên cũ nhất.
  await run(
    env.DB,
    `DELETE FROM sessions WHERE user_id = ?1 AND rowid NOT IN
       (SELECT rowid FROM sessions WHERE user_id = ?1 ORDER BY rowid DESC LIMIT ${MAX_SESSIONS})`,
    user.id,
  );
  return redirect('/tai-khoan', [
    cookie('sid', token, SESSION_DAYS * 86400),
    cookie('oauth_state', '', 0),
  ]);
}

async function logout({ request, env }) {
  const token = readCookie(request, 'sid');
  if (token) await run(env.DB, 'DELETE FROM sessions WHERE token = ?', await sha256(token));
  return reply(204, undefined, { 'set-cookie': cookie('sid', '', 0) });
}

// ---------- Tài khoản, lượt dùng, thống kê ----------

async function me({ request, env }) {
  const user = await currentUser(request, env);
  const config = await readConfig(env.DB);
  if (!user) return reply(200, { user: null, config });
  const used = await first(env.DB, 'SELECT n FROM usage WHERE user_id = ? AND day = ?', user.id, today());
  const orders = await all(
    env.DB,
    'SELECT code, period, amount, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    user.id,
  );
  return reply(200, {
    config,
    orders,
    usedToday: used?.n ?? 0,
    user: {
      email: user.email,
      name: user.name,
      plan: user.plan,
      proUntil: user.pro_until,
      admin: user.admin,
    },
  });
}

/** Trừ một lượt In/PDF. Pro không giới hạn; Free đếm ở server. */
async function useOnce({ request, env }) {
  const user = await currentUser(request, env);
  check(user, 401, 'Bạn cần đăng nhập.');
  const limit = user.plan === 'pro' ? Number.MAX_SAFE_INTEGER : (await readConfig(env.DB)).limitFree;
  const row =
    limit > 0 &&
    (await first(
      env.DB,
      `INSERT INTO usage (user_id, day, n) VALUES (?, ?, 1)
       ON CONFLICT (user_id, day) DO UPDATE SET n = n + 1 WHERE n < ?
       RETURNING n`,
      user.id,
      today(),
      limit,
    ));
  check(row, 429, 'Bạn đã dùng hết lượt in hôm nay.');
  return reply(204);
}

/** Đếm ẩn danh: chỉ công cụ, loại việc, ngày. */
async function event({ env, body }) {
  check(SLUG.test(body.tool) && ['open', 'print', 'pdf'].includes(body.kind), 400, 'Sự kiện lạ.');
  await run(
    env.DB,
    `INSERT INTO events (day, tool, kind, n) VALUES (?, ?, ?, 1)
     ON CONFLICT (day, tool, kind) DO UPDATE SET n = n + 1`,
    today(),
    body.tool,
    body.kind,
  );
  return reply(204);
}

// ---------- Thanh toán PayOS ----------

async function createOrder({ request, env, url, body, fetch }) {
  const user = await currentUser(request, env);
  check(user, 401, 'Bạn cần đăng nhập.');
  check(body.period === 'month' || body.period === 'year', 400, 'Kỳ hạn không hợp lệ.');
  check(env.PAYOS_CLIENT_ID && env.PAYOS_CHECKSUM_KEY, 503, 'Chưa mở thanh toán.');
  const config = await readConfig(env.DB);
  const amount = body.period === 'year' ? config.priceYear : config.priceMonth;
  const code = Date.now() * 100 + (crypto.getRandomValues(new Uint8Array(1))[0] % 100);
  await run(
    env.DB,
    'INSERT INTO orders (code, user_id, period, amount) VALUES (?, ?, ?, ?)',
    code,
    user.id,
    body.period,
    amount,
  );
  const payment = {
    orderCode: code,
    amount,
    description: `PRO ${String(code).slice(-9)}`,
    returnUrl: `${url.origin}/tai-khoan?don=${code}`,
    cancelUrl: `${url.origin}/tai-khoan`,
  };
  const response = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-client-id': env.PAYOS_CLIENT_ID,
      'x-api-key': env.PAYOS_API_KEY,
    },
    body: JSON.stringify({
      ...payment,
      signature: await hmac(env.PAYOS_CHECKSUM_KEY, signingString(payment)),
    }),
  });
  const result = await response.json().catch(() => null);
  check(result?.data?.checkoutUrl, 502, 'Cổng thanh toán đang lỗi, bạn thử lại sau.');
  return reply(200, { checkoutUrl: result.data.checkoutUrl });
}

/** Cộng thời hạn Pro và đánh dấu đã trả trong cùng một giao dịch; gọi lại không cộng thêm. */
function activate(db, code) {
  return db.batch([
    db
      .prepare(
        `UPDATE users SET pro_until = datetime(
           max(coalesce(pro_until, ''), datetime('now')),
           CASE (SELECT period FROM orders WHERE code = ?1) WHEN 'year' THEN '+1 year' ELSE '+1 month' END)
         WHERE id = (SELECT user_id FROM orders WHERE code = ?1 AND status != 'paid')`,
      )
      .bind(code),
    db.prepare("UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE code = ? AND status != 'paid'").bind(code),
  ]);
}

async function webhook({ env, body }) {
  const { data, signature } = body;
  check(env.PAYOS_CHECKSUM_KEY && data && typeof data === 'object', 400, 'Thiếu dữ liệu.');
  check(signature === (await hmac(env.PAYOS_CHECKSUM_KEY, signingString(data))), 401, 'Sai chữ ký.');
  const order = await first(env.DB, 'SELECT amount FROM orders WHERE code = ?', data.orderCode);
  // Đơn lạ vẫn trả 200: PayOS gửi đơn mẫu khi đăng ký webhook.
  if (order && data.code === '00') {
    check(order.amount === data.amount, 400, 'Sai số tiền.');
    await activate(env.DB, data.orderCode);
  }
  return reply(200, { success: true });
}

// ---------- Quản trị ----------

async function overview({ env, url }) {
  const days = [7, 30, 90].includes(Number(url.searchParams.get('days')))
    ? Number(url.searchParams.get('days'))
    : 30;
  return reply(200, {
    tools: await all(
      env.DB,
      `SELECT tool, sum(CASE kind WHEN 'open' THEN n ELSE 0 END) AS opens,
              sum(CASE kind WHEN 'print' THEN n ELSE 0 END) AS prints,
              sum(CASE kind WHEN 'pdf' THEN n ELSE 0 END) AS pdfs
       FROM events WHERE day > date(?, ?) GROUP BY tool ORDER BY opens DESC`,
      today(),
      `-${days} days`,
    ),
    totals: await first(
      env.DB,
      `SELECT (SELECT count(*) FROM users) AS users,
              (SELECT count(*) FROM users WHERE pro_until > datetime('now')) AS pro,
              (SELECT coalesce(sum(amount), 0) FROM orders WHERE status = 'paid') AS revenue`,
    ),
  });
}

async function listUsers({ env, url }) {
  const q = `%${url.searchParams.get('q') ?? ''}%`;
  return reply(
    200,
    await all(
      env.DB,
      `SELECT id, email, name, pro_until, locked, created_at FROM users
       WHERE email LIKE ?1 OR name LIKE ?1 ORDER BY id DESC LIMIT 100`,
      q,
    ),
  );
}

async function updateUser({ env, body, admin }) {
  const user = await first(env.DB, 'SELECT id FROM users WHERE id = ?', body.id);
  check(user, 404, 'Không thấy người dùng.');
  if (body.action === 'grant') {
    const days = Number(body.days);
    const reason = String(body.reason ?? '').trim();
    check(Number.isInteger(days) && days > 0 && days <= 3660, 400, 'Số ngày không hợp lệ.');
    check(reason, 400, 'Cần ghi lý do.');
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE users SET pro_until = datetime(max(coalesce(pro_until, ''), datetime('now')), ?) WHERE id = ?`,
      ).bind(`+${days} days`, user.id),
      env.DB.prepare('INSERT INTO grants (user_id, days, reason, by_email) VALUES (?, ?, ?, ?)').bind(
        user.id,
        days,
        reason.slice(0, 200),
        admin.email,
      ),
    ]);
  } else if (body.action === 'lock' || body.action === 'unlock') {
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET locked = ? WHERE id = ?').bind(body.action === 'lock' ? 1 : 0, user.id),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    ]);
  } else if (body.action === 'delete') {
    // Đơn hàng giữ lại để đối soát, chỉ còn số id.
    await env.DB.batch(
      ['sessions', 'usage', 'grants']
        .map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(user.id))
        .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)),
    );
  } else {
    check(false, 400, 'Thao tác lạ.');
  }
  return reply(204);
}

async function listOrders({ env }) {
  return reply(
    200,
    await all(
      env.DB,
      `SELECT o.code, o.period, o.amount, o.status, o.created_at, o.paid_at, u.email
       FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 200`,
    ),
  );
}

async function activateOrder({ env, body }) {
  check(await first(env.DB, 'SELECT 1 FROM orders WHERE code = ?', body.code), 404, 'Không thấy đơn.');
  await activate(env.DB, body.code);
  return reply(204);
}

async function listFeedback({ env }) {
  return reply(
    200,
    await all(
      env.DB,
      `SELECT g.id, g.created_at, g.subject, g.message, g.email, coalesce(s.status, 'moi') AS status
       FROM gop_y g LEFT JOIN gop_y_status s ON s.id = g.id ORDER BY g.id DESC LIMIT 200`,
    ),
  );
}

async function setFeedbackStatus({ env, body }) {
  check(Number.isInteger(body.id) && FEEDBACK_STATUSES.includes(body.status), 400, 'Dữ liệu không hợp lệ.');
  await run(
    env.DB,
    `INSERT INTO gop_y_status (id, status) VALUES (?, ?)
     ON CONFLICT (id) DO UPDATE SET status = excluded.status`,
    body.id,
    body.status,
  );
  return reply(204);
}

async function saveConfig({ env, body }) {
  const config = {};
  for (const key of ['priceMonth', 'priceYear', 'limitGuest', 'limitFree']) {
    check(Number.isInteger(body[key]) && body[key] >= 0, 400, `${key} phải là số nguyên không âm.`);
    config[key] = body[key];
  }
  check(config.priceMonth >= 2000 && config.priceYear >= 2000, 400, 'Giá tối thiểu 2.000 đ.');
  const entries = Object.entries(body.access ?? {});
  check(
    entries.every(([slug, level]) => SLUG.test(slug) && ['guest', 'free', 'pro'].includes(level)),
    400,
    'Bảng quyền công cụ không hợp lệ.',
  );
  config.access = Object.fromEntries(entries);
  await run(
    env.DB,
    `INSERT INTO settings (key, value) VALUES ('config', ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(config),
  );
  return reply(204);
}

// ---------- Định tuyến ----------

const ROUTES = {
  'GET /api/auth/google': startLogin,
  'GET /api/auth/callback': finishLogin,
  'POST /api/auth/logout': logout,
  'GET /api/me': me,
  'POST /api/usage': useOnce,
  'POST /api/event': event,
  'POST /api/orders': createOrder,
  'POST /api/payos/webhook': webhook,
  'GET /api/admin/overview': overview,
  'GET /api/admin/users': listUsers,
  'POST /api/admin/users': updateUser,
  'GET /api/admin/orders': listOrders,
  'POST /api/admin/orders': activateOrder,
  'GET /api/admin/feedback': listFeedback,
  'POST /api/admin/feedback': setFeedbackStatus,
  'POST /api/admin/config': saveConfig,
};

/** `fetch` thay được khi test. */
export async function handle(request, env, fetch = globalThis.fetch) {
  const url = new URL(request.url);
  const route = ROUTES[`${request.method} ${url.pathname}`];
  if (!route) return reply(404);
  try {
    const context = { request, env, url, fetch };
    if (request.method === 'POST') {
      // Chống CSRF: trang khác không gửi được JSON nếu không qua CORS.
      check(request.headers.get('content-type')?.startsWith('application/json'), 415, 'Chỉ nhận JSON.');
      context.body = await readJson(request);
    }
    if (url.pathname.startsWith('/api/admin/')) {
      const user = await currentUser(request, env);
      check(user?.admin, user ? 403 : 401, 'Chỉ dành cho quản trị viên.');
      context.admin = user;
    }
    return await route(context);
  } catch (error) {
    if (error instanceof HttpError) return reply(error.status, { error: error.message });
    console.error(error);
    return reply(500, { error: 'Máy chủ đang lỗi, bạn thử lại sau.' });
  }
}
