// Gửi email qua Resend: biên nhận, nhắc gia hạn (PRD mục 7). Mã đăng nhập ở auth.js.
import { all, check, first, reply, run, sha256 } from './http.js';

const API = 'https://api.resend.com/emails';
const MAX_REMINDERS = 100; // Trần của Resend cho một lần gửi gộp.

export const mailReady = (env) => !!(env.RESEND_API_KEY && env.EMAIL_FROM);

async function post(env, fetch, url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_API_KEY}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Resend trả ${response.status}`);
}

export const sendMail = (env, fetch, to, subject, text) =>
  post(env, fetch, API, { from: env.EMAIL_FROM, to: [to], subject, text });

const date = (utc) => new Date(`${utc.replace(' ', 'T')}Z`).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

/** Email lỗi không được làm hỏng việc kích hoạt gói. Chỉ gửi tới email đã xác thực. */
export async function sendReceipt(env, fetch, code) {
  if (!mailReady(env)) return;
  try {
    const order = await first(
      env.DB,
      `SELECT o.amount, o.period, u.email, u.pro_until FROM orders o JOIN users u ON u.id = o.user_id
       WHERE o.code = ? AND o.status = 'paid' AND NOT EXISTS (SELECT 1 FROM passwords WHERE user_id = u.id)`,
      code,
    );
    if (!order) return;
    await sendMail(
      env,
      fetch,
      order.email,
      `Biên nhận đơn ${code}`,
      [
        'Cảm ơn bạn đã thanh toán.',
        '',
        `Mã đơn: ${code}`,
        `Gói: Pro ${order.period === 'year' ? '1 năm' : '1 tháng'}`,
        `Số tiền: ${order.amount.toLocaleString('vi-VN')} đ`,
        `Dùng đến ngày: ${date(order.pro_until)}`,
      ].join('\n'),
    );
  } catch (error) {
    console.error(error);
  }
}

/** Pages không có lịch chạy: một dịch vụ hẹn giờ gọi mỗi ngày, kèm CRON_SECRET. */
export async function sendReminders({ request, env, url, fetch }) {
  const given = request.headers.get('authorization') ?? '';
  check(env.CRON_SECRET && (await sha256(given)) === (await sha256(`Bearer ${env.CRON_SECRET}`)), 401, 'Sai khoá.');
  check(mailReady(env), 503, 'Chưa cấu hình gửi email.');
  const due = await all(
    env.DB,
    `SELECT * FROM (
       SELECT id, email, pro_until, CASE WHEN pro_until <= datetime('now', '+1 day') THEN 1 ELSE 7 END AS days
       FROM users WHERE pro_until > datetime('now') AND pro_until <= datetime('now', '+7 days') AND locked = 0
         AND NOT EXISTS (SELECT 1 FROM passwords WHERE user_id = users.id)) d
     WHERE NOT EXISTS (SELECT 1 FROM reminders r WHERE r.user_id = d.id AND r.pro_until = d.pro_until AND r.days = d.days)
     ORDER BY pro_until LIMIT ${MAX_REMINDERS}`,
  );
  if (due.length) {
    await post(
      env,
      fetch,
      `${API}/batch`,
      due.map((user) => ({
        from: env.EMAIL_FROM,
        to: [user.email],
        subject: `Gói Pro hết hạn ngày ${date(user.pro_until)}`,
        text: `Gói Pro của bạn dùng đến ngày ${date(user.pro_until)}.\nGia hạn tại ${url.origin}/tai-khoan\n\nHết hạn, tài khoản về gói Free, nội dung đã lưu vẫn còn.`,
      })),
    );
    // Ghi sau khi gửi được: lần gửi lỗi sẽ được thử lại ở lượt sau.
    await run(
      env.DB,
      `INSERT INTO reminders (user_id, pro_until, days)
       SELECT value ->> 'id', value ->> 'pro_until', value ->> 'days' FROM json_each(?) WHERE true ON CONFLICT DO NOTHING`,
      JSON.stringify(due),
    );
  }
  return reply(200, { sent: due.length });
}
