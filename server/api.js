// API tài khoản, gói, thanh toán và quản trị (PRD mục 6, 7). Chạy trên Cloudflare Pages Functions + D1.
// Không nhận dữ liệu học sinh: chỉ email, gói, đơn hàng, số lượt dùng.
import { HttpError, SLUG, all, check, first, hmac, randomToken, reply, run, sha256, signingString, today } from './http.js';
import { applyCoupon, deleteCoupon, listCoupons, readContent, revenue, saveContent, saveCoupon, startTrial, trialAvailable } from './growth.js';
import { exportBackup, importBackup, listAudit, logAction } from './backup.js';
import { addImage, deleteImage, listImages, readVocab, saveVocab } from './library.js';
import { addSaved, deleteSaved, listSaved } from './saved.js';
import { readConfig, routes as configRoutes, saveConfig } from './config.js';
import { routes as opsRoutes } from './ops.js';
import { routes as profileRoutes } from './profile.js';
import { routes as schoolRoutes, schoolOf } from './school.js';

export { hmac, signingString };

const SESSION_DAYS = 30;
const MAX_SESSIONS = 3;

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

const listed = (emails, email) =>
  (emails ?? '')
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
  if (!user) return user;
  const school = await schoolOf(env.DB, user.email);
  return { ...user, school, plan: user.pro || school ? 'pro' : 'free', admin: listed(env.ADMIN_EMAILS, user.email), editor: listed(env.EDITOR_EMAILS, user.email) };
}

async function readJson(request, max = 20_000) {
  const raw = await request.text();
  check(raw.length <= max, 413, 'Nội dung quá lớn.');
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
    trialAvailable: await trialAvailable(env.DB, user),
    school: user.school,
    manager: !!(await first(env.DB, 'SELECT 1 AS yes FROM schools WHERE manager = ?', user.email)),
    user: {
      email: user.email,
      name: user.name,
      plan: user.plan,
      proUntil: user.pro_until,
      admin: user.admin,
      editor: user.editor,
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
  const price = body.period === 'year' ? config.priceYear : config.priceMonth;
  const { amount, coupon } = await applyCoupon(env.DB, body.coupon, body.period, price);
  const code = Date.now() * 100 + (crypto.getRandomValues(new Uint8Array(1))[0] % 100);
  await run(
    env.DB,
    'INSERT INTO orders (code, user_id, period, amount) VALUES (?, ?, ?, ?)',
    code,
    user.id,
    body.period,
    amount,
  );
  if (coupon) await run(env.DB, 'INSERT INTO order_coupons (order_code, coupon) VALUES (?, ?)', code, coupon);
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

// ---------- Định tuyến ----------

const ROUTES = {
  ...configRoutes,
  ...opsRoutes,
  ...profileRoutes,
  ...schoolRoutes,
  'GET /api/auth/google': startLogin,
  'GET /api/auth/callback': finishLogin,
  'POST /api/auth/logout': logout,
  'GET /api/me': me,
  'POST /api/usage': useOnce,
  'POST /api/event': event,
  'POST /api/orders': createOrder,
  'POST /api/trial': async (context) => {
    const user = await currentUser(context.request, context.env);
    check(user, 401, 'Bạn cần đăng nhập.');
    return startTrial(context.env.DB, user);
  },
  'GET /api/content': readContent,
  'GET /api/vocab': readVocab,
  'GET /api/library': listImages,
  'GET /api/saved': listSaved,
  'POST /api/saved': addSaved,
  'POST /api/saved/delete': deleteSaved,
  'GET /api/admin/coupons': listCoupons,
  'POST /api/admin/coupons': saveCoupon,
  'POST /api/admin/coupons/delete': deleteCoupon,
  'GET /api/admin/revenue': revenue,
  'POST /api/admin/content': saveContent,
  'POST /api/admin/vocab': saveVocab,
  'POST /api/admin/library': addImage,
  'POST /api/admin/library/delete': deleteImage,
  'GET /api/admin/audit': listAudit,
  'GET /api/admin/backup': exportBackup,
  'POST /api/admin/backup': (context) => importBackup(context, saveConfig),
};

// Biên tập viên: nội dung, thư viện, góp ý. Còn lại chỉ quản trị viên.
const EDITOR_PATHS = ['feedback', 'vocab', 'library', 'library/delete'].map((name) => `/api/admin/${name}`);
const BODY_LIMITS = {
  '/api/school': 400_000, // logo trường
  '/api/admin/config': 100_000, // ghi đè của mọi công cụ
  '/api/admin/library': 400_000,
  '/api/admin/vocab': 400_000,
  '/api/admin/backup': 13_000_000,
};

/** `fetch` thay được khi test. */
export async function handle(request, env, fetch = globalThis.fetch) {
  const url = new URL(request.url);
  const route = ROUTES[`${request.method} ${url.pathname}`];
  if (!route) return reply(404);
  try {
    const context = { request, env, url, fetch };
    const admin = url.pathname.startsWith('/api/admin/');
    if (admin || url.pathname.startsWith('/api/school') || url.pathname.startsWith('/api/saved') || url.pathname === '/api/profile') {
      context.user = await currentUser(request, env);
      check(context.user, 401, 'Bạn cần đăng nhập.');
      if (admin) {
        const allowed = context.user.admin || (context.user.editor && EDITOR_PATHS.includes(url.pathname));
        check(allowed, 403, 'Chỉ dành cho quản trị viên.');
        context.admin = context.user;
      }
    }
    if (request.method === 'POST') {
      // Chống CSRF: trang khác không gửi được JSON nếu không qua CORS.
      check(request.headers.get('content-type')?.startsWith('application/json'), 415, 'Chỉ nhận JSON.');
      context.body = await readJson(request, BODY_LIMITS[url.pathname]);
    }
    const response = await route(context);
    if (admin && request.method === 'POST') {
      await logAction(env.DB, context.user.email, url.pathname.slice('/api/admin/'.length), context.body);
    }
    return response;
  } catch (error) {
    if (error instanceof HttpError) return reply(error.status, { error: error.message });
    console.error(error);
    return reply(500, { error: 'Máy chủ đang lỗi, bạn thử lại sau.' });
  }
}
