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
