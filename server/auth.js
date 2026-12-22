// Phiên đăng nhập; đăng nhập bằng mật khẩu và bằng mã gửi qua email.
// Email đăng ký kiểu này CHƯA xác thực: không được cấp quyền dựa trên email (xem currentUser).
import { check, first, hex, randomToken, reply, run, sha256, today } from './http.js';
import { mailReady, sendMail } from './mail.js';

const SESSION_DAYS = 30;
const MAX_SESSIONS = 3;
const MAX_FAILS = 5;
const WAIT = '+15 minutes';
// Trần của Cloudflare Workers cho PBKDF2.
const ITERATIONS = 100_000;

const CODE_MINUTES = 10;
const MAX_CODES_PER_DAY = 5;

const USERNAME = /^[a-z0-9._]{3,30}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^0\d{9}$/;

export const cookie = (name, value, maxAge) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

/** Tạo phiên, trả về chuỗi set-cookie. */
export async function startSession(db, userId) {
  const token = randomToken();
  await run(
    db,
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', ?))`,
    await sha256(token),
    userId,
    `+${SESSION_DAYS} days`,
  );
  // Tối đa 3 thiết bị: bỏ phiên cũ nhất.
  await run(
    db,
    `DELETE FROM sessions WHERE user_id = ?1 AND rowid NOT IN
       (SELECT rowid FROM sessions WHERE user_id = ?1 ORDER BY rowid DESC LIMIT ${MAX_SESSIONS})`,
    userId,
  );
  return cookie('sid', token, SESSION_DAYS * 86400);
}

/**
 * Đăng nhập khi đã chắc người này giữ email (Google hoặc mã qua email). Trả về `{ id, locked }`.
 * Mật khẩu đặt trước đó có thể của người lạ mượn email: bỏ cùng mọi phiên cũ.
 */
export async function verifiedUser(db, email, name = '') {
  const user = await first(
    db,
    `INSERT INTO users (email, name) VALUES (?, ?)
     ON CONFLICT (email) DO UPDATE SET name = CASE excluded.name WHEN '' THEN name ELSE excluded.name END
     RETURNING id, locked`,
    email,
    name,
  );
  if (!user.locked && (await first(db, 'SELECT 1 AS yes FROM passwords WHERE user_id = ?', user.id))) {
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
      db.prepare('DELETE FROM passwords WHERE user_id = ?').bind(user.id),
    ]);
  }
  return user;
}

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITERATIONS },
    key,
    256,
  );
  return `${salt}:${hex(bits)}`;
}

const lower = (value) => String(value ?? '').trim().toLowerCase();

// shortcut: chưa giới hạn số lượt đăng ký, đặt luật rate limit trên Cloudflare nếu bị tạo tài khoản rác.
export async function register({ env, body }) {
  const username = lower(body.username);
  const email = lower(body.email);
  const phone = String(body.phone ?? '').replace(/[\s.-]/g, '').replace(/^\+84/, '0');
  const password = String(body.password ?? '');
  check(USERNAME.test(username), 400, 'Tên đăng nhập 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.');
  check(password.length >= 8 && password.length <= 128, 400, 'Mật khẩu từ 8 đến 128 ký tự.');
  check(EMAIL.test(email) && email.length <= 200, 400, 'Email không hợp lệ.');
  check(PHONE.test(phone), 400, 'Số điện thoại gồm 10 số, bắt đầu bằng 0.');

  // Email đã được cấp quyền hay ghế trường chỉ chủ email (đăng nhập Google) mới nhận được.
  const reserved = `${env.ADMIN_EMAILS ?? ''},${env.EDITOR_EMAILS ?? ''}`.split(',').map(lower).includes(email);
  const taken = await first(
    env.DB,
    `SELECT 1 AS yes FROM users WHERE email = ?1
     UNION ALL SELECT 1 FROM schools WHERE manager = ?1
     UNION ALL SELECT 1 FROM school_members WHERE email = ?1`,
    email,
  );
  check(!reserved && !taken, 409, 'Email này đã được dùng. Bạn thử đăng nhập bằng Google.');
  check(!(await first(env.DB, 'SELECT 1 AS yes FROM passwords WHERE username = ?', username)), 409, 'Tên đăng nhập đã có người dùng.');

  const hash = await derive(password, randomToken());
  // Một batch (D1 chạy như một giao dịch): trùng giữa chừng thì không để lại tài khoản mồ côi.
  await env.DB.batch([
    env.DB.prepare('INSERT INTO users (email, name) VALUES (?, ?)').bind(email, username),
    env.DB.prepare(
      'INSERT INTO passwords (user_id, username, phone, hash) SELECT id, ?, ?, ? FROM users WHERE email = ?',
    ).bind(username, phone, hash, email),
  ]);
  const { id } = await first(env.DB, 'SELECT id FROM users WHERE email = ?', email);
  return reply(204, undefined, { 'set-cookie': await startSession(env.DB, id) });
}

export async function login({ env, body }) {
  const id = lower(body.id);
  const password = String(body.password ?? '').slice(0, 128);
  const wrong = 'Sai tên đăng nhập hoặc mật khẩu.';
  const found = await first(
    env.DB,
    `SELECT u.id, u.locked, p.hash FROM passwords p JOIN users u ON u.id = p.user_id
     WHERE p.username = ?1 OR u.email = ?1`,
    id,
  );
  check(found, 401, wrong);
  // Đếm trước khi so mật khẩu để gửi dồn dập cũng không vượt được số lần.
  const { fails } = await first(
    env.DB,
    `UPDATE passwords SET fails = CASE WHEN retry_at > datetime('now') THEN fails + 1 ELSE 1 END,
       retry_at = datetime('now', '${WAIT}') WHERE user_id = ? RETURNING fails`,
    found.id,
  );
  check(fails <= MAX_FAILS, 429, 'Nhập sai nhiều lần. Bạn chờ 15 phút rồi thử lại.');
  check((await derive(password, found.hash.split(':')[0])) === found.hash, 401, wrong);
  check(!found.locked, 403, 'Tài khoản đang bị khoá. Bạn gửi góp ý để được mở lại.');
  await run(env.DB, 'UPDATE passwords SET fails = 0 WHERE user_id = ?', found.id);
  return reply(204, undefined, { 'set-cookie': await startSession(env.DB, found.id) });
}

// ---------- Mã 6 số qua email ----------

const hashCode = (email, code) => sha256(`${email}:${code}`);

export async function sendCode({ env, body, fetch }) {
  check(mailReady(env), 503, 'Chưa mở đăng nhập bằng email.');
  const email = lower(body.email);
  check(EMAIL.test(email) && email.length <= 200, 400, 'Email không hợp lệ.');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  // Giãn cách và hạn mức nằm ngay trong câu ghi để gửi dồn dập cũng không vượt.
  const saved = await first(
    env.DB,
    `INSERT INTO email_codes (email, hash, expires_at, sent_at, day)
     VALUES (?1, ?2, datetime('now', '+${CODE_MINUTES} minutes'), datetime('now'), ?3)
     ON CONFLICT (email) DO UPDATE SET hash = excluded.hash, expires_at = excluded.expires_at, fails = 0,
       sent_at = excluded.sent_at, day = excluded.day, sent = CASE day WHEN excluded.day THEN sent + 1 ELSE 1 END
     WHERE sent_at <= datetime('now', '-1 minute') AND (day <> excluded.day OR sent < ${MAX_CODES_PER_DAY})
     RETURNING 1 AS ok`,
    email,
    await hashCode(email, code),
    today(),
  );
  check(saved, 429, 'Bạn vừa xin mã hoặc đã xin quá nhiều lần hôm nay. Chờ một phút rồi thử lại.');
  try {
    await sendMail(
      env,
      fetch,
      email,
      `Mã đăng nhập: ${code}`,
      `Mã đăng nhập của bạn là ${code}, dùng trong ${CODE_MINUTES} phút.\nNếu bạn không xin mã này, hãy bỏ qua email.`,
    );
  } catch (error) {
    console.error(error);
    check(false, 502, 'Chưa gửi được email, bạn thử lại sau một phút.');
  }
  return reply(204);
}

export async function loginWithCode({ env, body }) {
  const email = lower(body.email);
  const code = String(body.code ?? '').trim();
  // Đếm trước khi so mã, như đăng nhập bằng mật khẩu.
  const row = await first(
    env.DB,
    `UPDATE email_codes SET fails = fails + 1
     WHERE email = ? AND expires_at > datetime('now') AND fails < ${MAX_FAILS} RETURNING hash`,
    email,
  );
  check(row && row.hash === (await hashCode(email, code)), 401, 'Mã không đúng hoặc đã hết hạn.');
  // Mỗi mã dùng một lần; dòng vẫn giữ lại để tính hạn mức trong ngày.
  const used = await first(
    env.DB,
    "UPDATE email_codes SET expires_at = '' WHERE email = ? AND hash = ? AND expires_at <> '' RETURNING 1 AS ok",
    email,
    row.hash,
  );
  check(used, 401, 'Mã không đúng hoặc đã hết hạn.');
  const user = await verifiedUser(env.DB, email);
  check(!user.locked, 403, 'Tài khoản đang bị khoá. Bạn gửi góp ý để được mở lại.');
  return reply(204, undefined, { 'set-cookie': await startSession(env.DB, user.id) });
}
