// Vận hành: webhook thanh toán, tổng quan, người dùng, đơn hàng, góp ý.
import { all, check, first, hmac, reply, run, signingString, today } from './http.js';

const FEEDBACK_STATUSES = ['moi', 'dang-xu-ly', 'xong', 'bo-qua'];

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
  const user = await first(env.DB, 'SELECT id, email FROM users WHERE id = ?', body.id);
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
      ['sessions', 'usage', 'grants', 'saved']
        .map((table) => env.DB.prepare(`DELETE FROM ${table} WHERE user_id = ?`).bind(user.id))
        .concat(
          env.DB.prepare('DELETE FROM school_members WHERE email = ?').bind(user.email),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
        ),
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

export const routes = {
  'POST /api/payos/webhook': webhook,
  'GET /api/admin/overview': overview,
  'GET /api/admin/users': listUsers,
  'POST /api/admin/users': updateUser,
  'GET /api/admin/orders': listOrders,
  'POST /api/admin/orders': activateOrder,
  'GET /api/admin/feedback': listFeedback,
  'POST /api/admin/feedback': setFeedbackStatus,
};
