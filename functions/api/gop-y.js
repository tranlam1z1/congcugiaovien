// Cloudflare Pages Function: POST nhận góp ý, GET cho chủ trang đọc (PRD mục 6).
// Cần binding D1 tên DB (bảng ở schema.sql) và secret ADMIN_PASSWORD.
// Có secret TURNSTILE_SECRET thì bắt token chống spam; web phải build với VITE_TURNSTILE_SITE_KEY.

const reply = (status, body = null, headers = {}) =>
  new Response(body, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function human(secret, token) {
  if (typeof token !== 'string' || !token) return false;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
    });
    return (await response.json()).success === true;
  } catch {
    return false;
  }
}

export async function onRequestPost({ request, env }) {
  // Chỉ nhận JSON: trang khác không gửi được kiểu này nếu không qua CORS.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415);
  const raw = await request.text();
  if (raw.length > 20_000) return reply(413);

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const message = text(data?.message, 4000);
  if (!message) return reply(400);
  if (env.TURNSTILE_SECRET && !(await human(env.TURNSTILE_SECRET, data.token))) return reply(403);

  await env.DB.prepare('INSERT INTO gop_y (subject, message, email) VALUES (?, ?, ?)')
    .bind(text(data.subject, 200), message, text(data.email, 200))
    .run();
  return reply(204);
}

export async function onRequestGet({ request, env }) {
  // Chưa đặt mật khẩu thì khoá hẳn. Trình duyệt tự hỏi mật khẩu, tên đăng nhập là "admin".
  const expected = env.ADMIN_PASSWORD && `Basic ${btoa(`admin:${env.ADMIN_PASSWORD}`)}`;
  if (!expected || request.headers.get('authorization') !== expected) {
    return reply(401, null, { 'www-authenticate': 'Basic realm="Gop y"' });
  }
  const { results } = await env.DB.prepare(
    'SELECT created_at, subject, message, email FROM gop_y ORDER BY id DESC LIMIT 200',
  ).all();
  const body = results
    .map((r) => `${r.created_at} UTC | ${r.subject} | ${r.email}\n${r.message}`)
    .join('\n\n---\n\n');
  return reply(200, body || 'Chưa có góp ý.', {
    'content-type': 'text/plain; charset=utf-8',
    'x-content-type-options': 'nosniff',
  });
}
