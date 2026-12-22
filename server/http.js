// Phần dùng chung của API.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const check = (ok, status, message) => {
  if (!ok) throw new HttpError(status, message);
};

export const reply = (status, body, headers = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: {
      'cache-control': 'no-store',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers,
    },
  });

export const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha256 = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

export const all = async (db, sql, ...values) => (await db.prepare(sql).bind(...values).all()).results;
export const first = (db, sql, ...values) => db.prepare(sql).bind(...values).first();
export const run = (db, sql, ...values) => db.prepare(sql).bind(...values).run();

/** Ngày theo giờ Việt Nam, để lượt dùng đặt lại lúc nửa đêm. */
export const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

/** Ngày có thật dạng năm-tháng-ngày. So lại chuỗi để loại ngày như 30/02. */
export function isDay(value) {
  const date = String(value);
  const parsed = new Date(`${date}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(+parsed) && parsed.toISOString().startsWith(date);
}

export const SLUG = /^[a-z0-9-]{1,60}$/;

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
