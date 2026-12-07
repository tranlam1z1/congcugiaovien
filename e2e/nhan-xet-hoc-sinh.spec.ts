import { expect, test, type Page } from '@playwright/test';
import {
  downloadFile,
  expectNoSideScroll,
  findOverflow,
  openGroup,
  printFonts,
  readPdf,
  squash,
} from './helpers';

const NAMES = ['Nguyễn Minh An', 'Trần Bảo Ngọc', 'Lê Văn Bình', 'Phạm Thu Hà'];

const list = (page: Page) => page.getByRole('textbox', { name: /Học sinh \(mỗi dòng một em\)/ });
const comment = (page: Page, name: string) =>
  page.getByRole('textbox', { name: `Nhận xét của ${name}`, exact: true });

async function fill(page: Page, names = NAMES) {
  await page.goto('/nhan-xet-hoc-sinh');
  await expect(list(page)).toBeVisible();
  await list(page).fill(names.join('\n'));
  await expect(comment(page, names[0]!)).toBeVisible();
}

test('chưa có danh sách thì nhắc nhập và khoá nút in', async ({ page }) => {
  await page.goto('/nhan-xet-hoc-sinh');
  await expect(page.getByText('Chưa có học sinh.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'In ngay' })).toBeDisabled();
});

test('mức chung, mức riêng, xưng hô; viết lại giữ mức', async ({ page }) => {
  await fill(page);
  await expect(comment(page, 'Nguyễn Minh An')).toHaveValue(/^Em /);
  await openGroup(page, 'Cách viết');
  await page.getByRole('combobox', { name: 'Xưng hô' }).selectOption('ten');
  await expect(comment(page, 'Nguyễn Minh An')).toHaveValue(/^An /);

  const learning = page.getByRole('combobox', { name: 'Học tập của Trần Bảo Ngọc' });
  await learning.selectOption('htt');
  const before = await comment(page, 'Trần Bảo Ngọc').inputValue();
  await page.getByRole('button', { name: 'Viết lại nhận xét của Trần Bảo Ngọc' }).click();
  await expect(comment(page, 'Trần Bảo Ngọc')).not.toHaveValue(before);
  await expect(learning).toHaveValue('htt');

  // Đổi mức chung không đè mức riêng.
  await page.getByRole('combobox', { name: 'Học tập (mức chung cả lớp)' }).selectOption('cht');
  await expect(learning).toHaveValue('htt');
  await expect(page.getByRole('combobox', { name: 'Học tập của Lê Văn Bình' })).toHaveValue('cht');
  await expect(page.locator('.a4-page')).toContainText('HTT');
  await expect(page.locator('.a4-page')).toContainText('CHT');
});

test('sửa tay được nhớ sau khi tải lại, in đúng; xoá hết', async ({ page }) => {
  await fill(page);
  await comment(page, 'Lê Văn Bình').fill('Em rất tiến bộ trong học kỳ này.');
  await page.reload();
  await expect(comment(page, 'Lê Văn Bình')).toHaveValue('Em rất tiến bộ trong học kỳ này.');
  await expect(page.locator('.a4-page')).toContainText('Em rất tiến bộ trong học kỳ này.');

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Xoá hết' }).click();
  await expect(comment(page, 'Lê Văn Bình')).not.toHaveValue('Em rất tiến bộ trong học kỳ này.');
});

test('chép tất cả, tải CSV, tải PDF tiếng Việt đúng dấu', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await fill(page);
  await page.getByRole('button', { name: 'Chép tất cả' }).click();
  await expect(page.getByText('Đã chép.')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.split('\n')).toHaveLength(NAMES.length);
  expect(copied.split('\n')[0]!.split('\t')[0]).toBe('Nguyễn Minh An');

  const csv = await downloadFile(page, 'Tải CSV (mở bằng Excel)');
  expect(csv.name).toBe('nhan-xet-hoc-sinh-lop-cua-toi.csv');
  const text = csv.data.toString('utf8');
  expect(text.startsWith('﻿"STT","Họ và tên"')).toBe(true);
  expect(text).toContain('"1","Nguyễn Minh An","Hoàn thành","Đạt",');

  const pdf = await readPdf((await downloadFile(page, 'Tải PDF')).data);
  const all = pdf.map((p) => p.text).join('');
  for (const name of NAMES) expect(all).toContain(squash(name));
});

test('không ô nào tràn trang, với mọi font', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const many = Array.from({ length: 40 }, (_, i) => `Nguyễn Thị Phương Thương Hoài ${i + 1}`);
  await fill(page, many);
  const longText =
    'Em chăm chỉ, tích cực phát biểu xây dựng bài, tiếp thu bài nhanh, hoàn thành tốt các nhiệm vụ học tập. Đọc to, rõ ràng, lưu loát; viết đúng chính tả, chữ đẹp. Em lễ phép, đoàn kết, biết giúp đỡ bạn bè. Tiếp tục phát huy nhé! Cô mong em luôn vui vẻ.';
  const notes = Object.fromEntries(many.slice(0, 10).map((name) => [name, { text: longText }]));
  const problems: string[] = [];
  for (const [font, family] of await printFonts(page)) {
    const found = await findOverflow(
      page,
      'kcc:tool:nhan-xet-hoc-sinh',
      {
        font,
        notes,
        title: 'Nhận xét cuối học kỳ I năm học 2026–2027 lớp 3A trường tiểu học',
        school: 'Trường Tiểu học Nguyễn Thị Minh Khai',
      },
      family,
    );
    problems.push(...found.map((p) => `${font}: ${p}`));
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
});

test('điện thoại 375px không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/nhan-xet-hoc-sinh');
  await page.getByRole('button', { name: 'Tùy chọn' }).click();
  await list(page).fill(NAMES.join('\n'));
  await page.getByRole('button', { name: 'Xong' }).click();
  await expect(comment(page, NAMES[0]!)).toBeVisible();
  await expectNoSideScroll(page);
});
