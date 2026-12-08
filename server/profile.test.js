import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import { handle } from './api.js';
import { sha256 } from './http.js';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

async function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(SCHEMA);
  const prepare = (sql) => {
    let values = [];
    const statement = {
      bind: (...next) => ((values = next), statement),
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => sqlite.prepare(sql).run(...values),
    };
    return statement;
  };
  sqlite.exec("INSERT INTO users (email) VALUES ('lan@x.vn')");
  sqlite
    .prepare("INSERT INTO sessions VALUES (?, 1, datetime('now', '+1 day'))")
    .run(await sha256('t'));
  const env = { DB: { prepare } };
  const call = (body, cookie = 'sid=t') =>
    handle(
      new Request('https://web.vn/api/profile', {
        method: body ? 'POST' : 'GET',
        headers: { cookie, ...(body && { 'content-type': 'application/json' }) },
        body: body && JSON.stringify(body),
      }),
      env,
    );
  return { sqlite, call };
}

test('chưa đăng nhập thì không đọc, không ghi được', async () => {
  const { call } = await setup();
  expect((await call(undefined, '')).status).toBe(401);
  expect((await call({}, '')).status).toBe(401);
});

test('hồ sơ trống lúc đầu, lưu rồi sửa được, mọi trường tuỳ chọn', async () => {
  const { call } = await setup();
  expect(await (await call()).json()).toEqual({ school: '', level: '', subject: '' });
  expect((await call({ school: ' TH Kim Đồng ', level: 'tieu-hoc', subject: 'Toán' })).status).toBe(204);
  expect(await (await call()).json()).toEqual({ school: 'TH Kim Đồng', level: 'tieu-hoc', subject: 'Toán' });
  expect((await call({})).status).toBe(204);
  expect(await (await call()).json()).toEqual({ school: '', level: '', subject: '' });
});

test('từ chối cấp dạy lạ, chữ quá dài, sai kiểu', async () => {
  const { call } = await setup();
  for (const body of [{ level: 'dai-hoc' }, { school: 'a'.repeat(101) }, { subject: 5 }]) {
    expect((await call(body)).status).toBe(400);
  }
});

test('chạy lại schema.sql không mất hồ sơ', async () => {
  const { call, sqlite } = await setup();
  await call({ school: 'TH A' });
  sqlite.exec(SCHEMA);
  expect((await (await call()).json()).school).toBe('TH A');
});
