// Vận hành: webhook thanh toán, tổng quan, người dùng, đơn hàng, góp ý.
import { sendReceipt } from './mail.js';
import { SLUG, all, check, first, hmac, reply, run, signingString, today } from './http.js';

const FEEDBACK_STATUSES = ['moi', 'dang-xu-ly', 'xong', 'bo-qua'];
const BAD_SIGNATURE = 'Sai chữ ký';
const MAX_DAILY_REPORTS = 500;
const REPORT_DAYS = 90;
// Đơn đã hoàn tiền thì webhook gửi lại hay kích hoạt tay cũng không cộng Pro nữa.
const OPEN = "status NOT IN ('paid', 'refunded')";

/** Cộng thời hạn Pro và đánh dấu đã trả trong cùng một giao dịch; gọi lại không cộng thêm. */
function activate(db, code) {
  return db.batch([
    db
      .prepare(
        `UPDATE users SET pro_until = datetime(
           max(coalesce(pro_until, ''), datetime('now')),
           CASE (SELECT period FROM orders WHERE code = ?1) WHEN 'year' THEN '+1 year' ELSE '+1 month' END)
         WHERE id = (SELECT user_id FROM orders WHERE code = ?1 AND ${OPEN})`,
      )
      .bind(code),
    db.prepare(`UPDATE orders SET status = 'paid', paid_at = datetime('now') WHERE code = ? AND ${OPEN}`).bind(code),
  ]);
}

/** Chỉ giữ mã đơn và kết quả. Lời gọi sai chữ ký có hạn mức riêng để spam không đẩy log thật ra ngoài. */
async function logWebhook(db, code, result) {
  const bad = result === BAD_SIGNATURE ? 1 : 0;
  await run(db, 'INSERT INTO webhook_log (code, result) VALUES (?, ?)', Number.isSafeInteger(code) ? code : null, result);
  await run(
    db,
    `DELETE FROM webhook_log WHERE (result = ?1) = ?2 AND id NOT IN
       (SELECT id FROM webhook_log WHERE (result = ?1) = ?2 ORDER BY id DESC LIMIT ?3)`,
    BAD_SIGNATURE,
    bad,
    bad ? 50 : 500,
  );
}

async function webhook({ env, body, fetch }) {
  const { data, signature } = body;
  check(env.PAYOS_CHECKSUM_KEY && data && typeof data === 'object', 400, 'Thiếu dữ liệu.');
  if (signature !== (await hmac(env.PAYOS_CHECKSUM_KEY, signingString(data)))) {
    await logWebhook(env.DB, data.orderCode, BAD_SIGNATURE);
    check(false, 401, 'Sai chữ ký.');
  }
  const order = await first(env.DB, 'SELECT amount, status FROM orders WHERE code = ?', data.orderCode);
  // Đơn lạ vẫn trả 200: PayOS gửi đơn mẫu khi đăng ký webhook.
  let result = !order ? 'Đơn lạ' : data.code !== '00' ? 'Chưa thanh toán' : 'Đã kích hoạt';
  if (result === 'Đã kích hoạt') {
    if (order.amount !== data.amount) {
      await logWebhook(env.DB, data.orderCode, 'Sai số tiền');
      check(false, 400, 'Sai số tiền.');
    }
    if (order.status === 'paid' || order.status === 'refunded') result = 'Bỏ qua (đã xử lý)';
    else {
      await activate(env.DB, data.orderCode);
      await sendReceipt(env, fetch, data.orderCode);
    }
  }
  await logWebhook(env.DB, data.orderCode, result);
  return reply(200, { success: true });
}

// ---------- Đếm ẩn danh: từ khoá tìm không ra, lỗi JS. Không IP, không ID. ----------

/** Cộng dồn theo ngày. Ai cũng gọi được nên chặn số mục khác nhau mỗi ngày. */
async function countReport(db, table, column, value) {
  await run(db, `DELETE FROM ${table} WHERE day <= date(?, ?)`, today(), `-${REPORT_DAYS} days`);
  await run(
    db,
    `INSERT INTO ${table} (day, ${column}, n)
     SELECT ?1, ?2, 1 WHERE (SELECT count(*) FROM ${table} WHERE day = ?1) < ${MAX_DAILY_REPORTS}
       OR EXISTS (SELECT 1 FROM ${table} WHERE day = ?1 AND ${column} = ?2)
     ON CONFLICT (day, ${column}) DO UPDATE SET n = n + 1`,
    today(),
    value,
  );
}

async function searchMiss({ env, body }) {
  const q = String(body.q ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\S+@\S+|\d{4,}/g, '…')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  check(q.length >= 2, 400, 'Từ khoá quá ngắn.');
  await countReport(env.DB, 'search_miss', 'q', q);
  return reply(204);
}

async function jsError({ env, body }) {
  const message = String(body.message ?? '').trim().slice(0, 200);
  check(message, 400, 'Thiếu nội dung.');
  await countReport(env.DB, 'js_errors', 'message', message);
  return reply(204);
}

// ---------- Quản trị ----------

async function overview({ env, url }) {
  const days = [7, 30, 90].includes(Number(url.searchParams.get('days')))
    ? Number(url.searchParams.get('days'))
    : 30;
  const since = [today(), `-${days} days`];
  return reply(200, {
    tools: await all(
      env.DB,
      `SELECT tool, sum(CASE kind WHEN 'open' THEN n ELSE 0 END) AS opens,
              sum(CASE kind WHEN 'print' THEN n ELSE 0 END) AS prints,
              sum(CASE kind WHEN 'pdf' THEN n ELSE 0 END) AS pdfs
       FROM events WHERE day > date(?, ?) GROUP BY tool ORDER BY opens DESC LIMIT 10`,
      ...since,
    ),
    misses: await all(
      env.DB,
      'SELECT q, sum(n) AS n FROM search_miss WHERE day > date(?, ?) GROUP BY q ORDER BY n DESC, q DESC LIMIT 20',
      ...since,
    ),
    errors: await all(
      env.DB,
      `SELECT message, sum(n) AS n, max(day) AS last FROM js_errors WHERE day > date(?, ?)
       GROUP BY message ORDER BY last DESC, n DESC LIMIT 20`,
      ...since,
    ),
    newFeedback: (
      await first(
        env.DB,
        `SELECT count(*) AS n FROM gop_y g LEFT JOIN gop_y_status s ON s.id = g.id
         WHERE coalesce(s.status, 'moi') = 'moi'`,
      )
    ).n,
    totals: await first(
      env.DB,
      `SELECT (SELECT count(*) FROM users) AS users,
              (SELECT count(*) FROM users WHERE pro_until > datetime('now')) AS pro,
              (SELECT coalesce(sum(amount), 0) FROM orders WHERE status = 'paid') AS revenue`,
    ),
  });
}

/** LIKE của SQLite chỉ bỏ qua hoa thường với chữ không dấu: tìm thêm dạng thường, hoa, hoa đầu từ. */
function spellings(q) {
  const lower = q.normalize('NFC').toLowerCase();
  return [lower, lower.toUpperCase(), lower.replace(/(^|\s)\S/gu, (start) => start.toUpperCase())];
}

async function listUsers({ env, url }) {
  const names = spellings(url.searchParams.get('q') ?? '').map((q) => `%${q}%`);
  return reply(
    200,
    await all(
      env.DB,
      `SELECT id, email, name, pro_until, locked, created_at,
              (SELECT coalesce(sum(n), 0) FROM usage WHERE user_id = users.id AND day LIKE ?4) AS used_month
       FROM users WHERE email LIKE ?1 OR name LIKE ?1 OR name LIKE ?2 OR name LIKE ?3 ORDER BY id DESC LIMIT 100`,
      ...names,
      `${today().slice(0, 7)}%`,
    ),
  );
}

/** Đủ để nhận ra người khi tra nhật ký mà không giữ nguyên email sau khi xoá tài khoản. */
const maskEmail = (email) => email.replace(/^(.{1,2})[^@]*/, '$1***');

async function updateUser(context) {
  const { env, body, admin } = context;
  const user = await first(env.DB, 'SELECT id, email FROM users WHERE id = ?', body.id);
  check(user, 404, 'Không thấy người dùng.');
  const onSelf = user.id === admin.id && ['lock', 'delete'].includes(body.action);
  check(!onSelf, 409, 'Bạn không thể khoá hay xoá tài khoản đang đăng nhập.');
  context.logged = { id: user.id, action: body.action, email: maskEmail(user.email) };
  if (body.action === 'grant') {
    const days = Number(body.days);
    const reason = String(body.reason ?? '').trim();
    check(Number.isInteger(days) && days > 0 && days <= 3660, 400, 'Số ngày không hợp lệ.');
    check(reason, 400, 'Cần ghi lý do.');
    Object.assign(context.logged, { days, reason });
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
      ['sessions', 'usage', 'grants', 'saved', 'profiles', 'passwords', 'reminders']
        .map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(user.id))
        .concat(
          env.DB.prepare('DELETE FROM school_members WHERE email = ?').bind(user.email),
          env.DB.prepare('DELETE FROM email_codes WHERE email = ?').bind(user.email),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
        ),
    );
  } else {
    check(false, 400, 'Thao tác lạ.');
  }
  return reply(204);
}

/** `?n=` là số mục cần hiện, `?q=` là chữ cần tìm. */
function page(url) {
  const n = Number(url.searchParams.get('n'));
  return { q: (url.searchParams.get('q') ?? '').trim(), limit: Number.isInteger(n) && n > 0 ? n : 200 };
}

async function listOrders({ env, url }) {
  const { q, limit } = page(url);
  return reply(200, {
    orders: await all(
      env.DB,
      `SELECT o.code, o.period, o.amount, o.status, o.created_at, o.paid_at, u.email
       FROM orders o LEFT JOIN users u ON u.id = o.user_id
       WHERE ?1 = '' OR instr(o.code, ?1) OR instr(lower(u.email), lower(?1))
       ORDER BY o.created_at DESC, o.code DESC LIMIT ?2`,
      q,
      // `?all=1`: xuất Excel cần đủ đơn.
      url.searchParams.get('all') ? -1 : limit,
    ),
    log: await all(env.DB, 'SELECT id, at, code, result FROM webhook_log ORDER BY id DESC LIMIT 550'),
  });
}

/** Mặc định: kích hoạt tay. `refund`: ghi đã hoàn tiền và thu lại đúng kỳ đã cộng. */
async function updateOrder({ env, body, fetch }) {
  const order = await first(env.DB, 'SELECT status FROM orders WHERE code = ?', body.code);
  check(order, 404, 'Không thấy đơn.');
  if (body.action === 'refund') {
    check(order.status === 'paid', 409, 'Chỉ hoàn được đơn đã thanh toán.');
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE users SET pro_until = datetime(pro_until,
           CASE (SELECT period FROM orders WHERE code = ?1) WHEN 'year' THEN '-1 year' ELSE '-1 month' END)
         WHERE id = (SELECT user_id FROM orders WHERE code = ?1 AND status = 'paid')`,
      ).bind(body.code),
      env.DB.prepare("UPDATE orders SET status = 'refunded' WHERE code = ? AND status = 'paid'").bind(body.code),
    ]);
  } else {
    await activate(env.DB, body.code);
    // Đơn đã trả từ trước thì kích hoạt lại không đổi gì, không gửi thêm biên nhận.
    if (order.status === 'pending') await sendReceipt(env, fetch, body.code);
  }
  return reply(204);
}

async function listFeedback({ env, url }) {
  const { q, limit } = page(url);
  return reply(
    200,
    await all(
      env.DB,
      `SELECT g.id, g.created_at, g.subject, g.message, g.email, coalesce(s.status, 'moi') AS status,
              coalesce(x.note, '') AS note, coalesce(x.tool, '') AS tool
       FROM gop_y g LEFT JOIN gop_y_status s ON s.id = g.id LEFT JOIN gop_y_note x ON x.id = g.id
       WHERE ?1 = '' OR instr(lower(g.email), lower(?1)) ORDER BY g.id DESC LIMIT ?2`,
      q,
      limit,
    ),
  );
}

/** Gửi trường nào thì sửa trường đó. */
async function updateFeedback({ env, body }) {
  const { id, status, note, tool } = body;
  const given = [status, note, tool].filter((value) => value !== undefined);
  check(
    Number.isInteger(id) &&
      given.length > 0 &&
      (status === undefined || FEEDBACK_STATUSES.includes(status)) &&
      (note === undefined || typeof note === 'string') &&
      (tool === undefined || tool === '' || SLUG.test(tool)),
    400,
    'Dữ liệu không hợp lệ.',
  );
  if (status !== undefined) {
    await run(
      env.DB,
      `INSERT INTO gop_y_status (id, status) VALUES (?, ?)
       ON CONFLICT (id) DO UPDATE SET status = excluded.status`,
      id,
      status,
    );
  }
  if (note !== undefined || tool !== undefined) {
    await run(
      env.DB,
      `INSERT INTO gop_y_note (id, note, tool) VALUES (?1, coalesce(?2, ''), coalesce(?3, ''))
       ON CONFLICT (id) DO UPDATE SET note = coalesce(?2, note), tool = coalesce(?3, tool)`,
      id,
      note === undefined ? null : note.slice(0, 2000),
      tool ?? null,
    );
  }
  return reply(204);
}

export const routes = {
  'POST /api/payos/webhook': webhook,
  'POST /api/tim-khong-ra': searchMiss,
  'POST /api/loi': jsError,
  'GET /api/admin/overview': overview,
  'GET /api/admin/users': listUsers,
  'POST /api/admin/users': updateUser,
  'GET /api/admin/orders': listOrders,
  'POST /api/admin/orders': updateOrder,
  'GET /api/admin/feedback': listFeedback,
  'POST /api/admin/feedback': updateFeedback,
};
