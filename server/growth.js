// Dùng thử Pro, mã giảm giá, doanh thu, thông báo và trang tĩnh (PRD mục 6, 7).
import { all, check, first, reply, run, sha256, today } from './http.js';

const TRIAL_DAYS = 7;
const MIN_AMOUNT = 2000; // PayOS không nhận đơn nhỏ hơn.
const CODE = /^[A-Z0-9]{2,20}$/;
const DAY = /^(\d{4}-\d{2}-\d{2})?$/;

const normalize = (code) => String(code ?? '').trim().toUpperCase();

// ---------- Dùng thử ----------

/** Nhớ theo mã băm email để xoá tài khoản rồi tạo lại không được thử thêm. */
export async function trialAvailable(db, user) {
  if (user.plan === 'pro') return false;
  return !(await first(
    db,
    `SELECT 1 AS used FROM trials WHERE email_hash = ?
     UNION ALL SELECT 1 FROM orders WHERE user_id = ? AND status = 'paid'`,
    await sha256(user.email),
    user.id,
  ));
}

export async function startTrial(db, user) {
  const claimed =
    (await trialAvailable(db, user)) &&
    (await first(
      db,
      'INSERT INTO trials (email_hash) VALUES (?) ON CONFLICT DO NOTHING RETURNING email_hash',
      await sha256(user.email),
    ));
  check(claimed, 409, 'Tài khoản này không còn lượt dùng thử.');
  await run(db, "UPDATE users SET pro_until = datetime('now', ?) WHERE id = ?", `+${TRIAL_DAYS} days`, user.id);
  return reply(204);
}

// ---------- Mã giảm giá ----------

const COUPONS = `SELECT c.code, c.percent, c.amount, c.expires, c.max_uses AS maxUses, c.period,
  (SELECT count(*) FROM order_coupons oc JOIN orders o ON o.code = oc.order_code
   WHERE oc.coupon = c.code AND o.status = 'paid') AS used
  FROM coupons c`;

// shortcut: lượt chỉ tính đơn đã trả nên nhiều đơn chờ cùng lúc có thể vượt số lượt,
// giữ chỗ khi tạo đơn nếu phát mã giới hạn chặt.
export async function applyCoupon(db, input, period, price) {
  const code = normalize(input);
  if (!code) return { amount: price, coupon: null };
  const found = await first(db, `${COUPONS} WHERE c.code = ?`, code);
  check(found, 400, 'Mã giảm giá không đúng.');
  check(!found.expires || found.expires >= today(), 400, 'Mã giảm giá đã hết hạn.');
  check(!found.maxUses || found.used < found.maxUses, 400, 'Mã giảm giá đã hết lượt.');
  check(!found.period || found.period === period, 400, 'Mã không áp dụng cho kỳ hạn này.');
  const off = found.percent ? Math.round((price * found.percent) / 100) : found.amount;
  return { amount: Math.max(MIN_AMOUNT, price - off), coupon: code };
}

export const listCoupons = async ({ env }) => reply(200, await all(env.DB, `${COUPONS} ORDER BY c.code`));

export async function saveCoupon({ env, body }) {
  const code = normalize(body.code);
  const { percent, amount, maxUses, expires, period } = body;
  check(CODE.test(code), 400, 'Mã gồm 2–20 chữ không dấu hoặc số.');
  const whole = (n) => Number.isInteger(n) && n >= 0;
  check(whole(percent) && percent <= 99 && whole(amount), 400, 'Mức giảm không hợp lệ.');
  check((percent > 0) !== (amount > 0), 400, 'Chọn một trong hai: giảm theo % hoặc theo số tiền.');
  check(whole(maxUses), 400, 'Số lượt không hợp lệ.');
  check(typeof expires === 'string' && DAY.test(expires), 400, 'Ngày hết hạn không hợp lệ.');
  check(['', 'month', 'year'].includes(period), 400, 'Kỳ hạn không hợp lệ.');
  await run(
    env.DB,
    `INSERT INTO coupons (code, percent, amount, expires, max_uses, period) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (code) DO UPDATE SET percent = excluded.percent, amount = excluded.amount,
       expires = excluded.expires, max_uses = excluded.max_uses, period = excluded.period`,
    code, percent, amount, expires, maxUses, period,
  );
  return reply(204);
}

export async function deleteCoupon({ env, body }) {
  await run(env.DB, 'DELETE FROM coupons WHERE code = ?', normalize(body.code));
  return reply(204);
}

// ---------- Doanh thu ----------

export async function revenue({ env }) {
  return reply(200, {
    // Ngày theo giờ Việt Nam.
    days: await all(
      env.DB,
      `SELECT date(paid_at, '+7 hours') AS day, count(*) AS orders, sum(amount) AS amount
       FROM orders WHERE status = 'paid' AND paid_at > datetime('now', '-90 days')
       GROUP BY day ORDER BY day DESC`,
    ),
    months: await all(
      env.DB,
      `SELECT strftime('%Y-%m', paid_at, '+7 hours') AS month, count(*) AS orders, sum(amount) AS amount
       FROM orders WHERE status = 'paid' GROUP BY month ORDER BY month DESC LIMIT 24`,
    ),
    totals: await first(
      env.DB,
      `SELECT count(*) AS users,
         coalesce(sum(created_at > datetime('now', '-30 days')), 0) AS newUsers,
         coalesce(sum(id IN (SELECT user_id FROM orders WHERE status = 'paid')), 0) AS paying,
         coalesce(sum(pro_until > datetime('now') AND pro_until <= datetime('now', '+7 days')), 0) AS expiring
       FROM users`,
    ),
  });
}

// ---------- Thông báo và trang tĩnh ----------

const PAGES = ['about', 'privacy', 'faq'];
const EMPTY = { notice: { text: '', link: '', from: '', to: '' }, pages: { about: '', privacy: '', faq: '' } };

export async function readContent({ env }) {
  const row = await first(env.DB, "SELECT value FROM settings WHERE key = 'content'");
  return reply(200, row ? JSON.parse(row.value) : EMPTY);
}

export async function saveContent({ env, body }) {
  const text = (value, max) => {
    check(typeof value === 'string' && value.length <= max, 400, `Mỗi ô tối đa ${max} ký tự.`);
    return value;
  };
  const day = (value) => {
    check(DAY.test(text(value, 10)), 400, 'Ngày không hợp lệ.');
    return value;
  };
  const { notice = {}, pages = {} } = body;
  const link = text(notice.link, 300);
  check(!link || /^(https:\/\/|\/(?![\/\\]))/.test(link), 400, 'Liên kết phải bắt đầu bằng / hoặc https://.');
  const content = {
    notice: { text: text(notice.text, 200), link, from: day(notice.from), to: day(notice.to) },
    pages: Object.fromEntries(PAGES.map((key) => [key, text(pages[key], 5000)])),
  };
  await run(
    env.DB,
    `INSERT INTO settings (key, value) VALUES ('content', ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(content),
  );
  return reply(204);
}
