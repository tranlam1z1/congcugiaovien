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

const sheets = (page: Page) => page.locator('.a4-page:not([data-plain])');
const wordList = (page: Page) => page.getByRole('textbox', { name: /Danh sách từ/ });

async function open(page: Page) {
  await page.goto('/o-chu-tim-tu');
  await expect(page.getByText(/^[1-9]\d* trang A4$/)).toBeVisible();
}

test('mặc định: bảng tìm từ 12×12, danh sách 8 từ, kèm trang đáp án', async ({ page }) => {
  await open(page);
  await expect(page.getByText('2 trang A4')).toBeVisible();
  const cells = sheets(page).locator('[data-item].grid > div');
  await expect(cells).toHaveCount(144);
  await expect(sheets(page).locator('ol li')).toHaveCount(8);
  await expect(sheets(page)).toContainText('TRƯỜNG HỌC');
  // Đáp án tô nền đúng số ô của các từ (ô giao nhau chỉ tính một lần).
  const shaded = await page
    .locator('.a4-page[data-plain] [data-item] > div')
    .evaluateAll((els) => els.filter((el) => (el as HTMLElement).style.background).length);
  expect(shaded).toBeGreaterThan(10);
});

test('báo từ quá dài và từ không xếp được', async ({ page }) => {
  await open(page);
  await wordList(page).fill('mèo\nchim\nthành phố hồ chí minh');
  await expect(page.getByText(/thành phố hồ chí minh \(dài hơn lưới 12 ô\)/)).toBeVisible();
  await openGroup(page, 'Lưới');
  await page.getByRole('spinbutton', { name: /Kích thước lưới/ }).fill('20');
  await expect(page.getByText(/dài hơn lưới/)).toBeHidden();
  await expect(sheets(page).locator('ol li')).toHaveCount(3);
});

test('ô chữ: đánh số, gợi ý ngang dọc, đáp án điền chữ; PDF giữ dấu', async ({ page }) => {
  await open(page);
  await page.getByRole('combobox', { name: 'Loại' }).selectOption('o-chu');
  await expect(sheets(page)).toContainText('Hàng ngang');
  await expect(sheets(page)).toContainText('Con vật kêu meo meo');
  await expect(sheets(page).getByText(/\(\d+ chữ cái\)/).first()).toBeVisible();

  const answer = page.locator('.a4-page[data-plain]');
  await expect(answer).toContainText('M');
  const pdf = await readPdf((await downloadFile(page, 'Tải PDF')).data);
  const all = pdf.map((p) => p.text).join('');
  expect(all).toContain(squash('Hàng ngang'));
  expect(all).toContain(squash('Nơi em đến học mỗi ngày'));
  expect(pdf[0]!.width).toBeCloseTo(210, 0);
});

test('nhớ tùy chọn sau khi tải lại; về mặc định', async ({ page }) => {
  await open(page);
  await wordList(page).fill('mèo\nchó');
  await page.reload();
  await expect(wordList(page)).toHaveValue('mèo\nchó');
  await page.getByRole('button', { name: 'Về mặc định' }).first().click();
  await expect(wordList(page)).toHaveValue(/con mèo/);
});

test('không tràn trang với mọi font, cỡ chữ, cả hai loại', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await open(page);
  const long = Array.from(
    { length: 40 },
    (_, i) =>
      `${['hành tinh xanh', 'cầu vồng bảy sắc', 'nghìn năm văn hiến', 'trường tiểu học'][i % 4]} ${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))} | Gợi ý khá dài để kiểm tra việc xuống dòng của phần gợi ý ô chữ số ${i + 1} trên trang giấy A4`,
  ).join('\n');
  const problems: string[] = [];
  for (const [font, family] of await printFonts(page)) {
    for (const largeText of [false, true]) {
      for (const kind of ['tim-tu', 'o-chu']) {
        const found = await findOverflow(
          page,
          'kcc:tool:o-chu-tim-tu',
          {
            font,
            largeText,
            kind,
            size: 20,
            words: long,
            title: 'Ô chữ ôn tập cuối tuần môn Tiếng Việt lớp 3 chủ đề thiên nhiên',
            school: 'Trường Tiểu học Nguyễn Thị Minh Khai',
          },
          family,
        );
        problems.push(...found.map((p) => `${font} ${largeText} ${kind}: ${p}`));
      }
    }
  }
  expect(problems).toEqual([]);
  expect(errors).toEqual([]);
});

test('điện thoại 375px không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await open(page);
  await expectNoSideScroll(page);
});
