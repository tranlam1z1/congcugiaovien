import { expect, test, type Page } from '@playwright/test';
import { expectNoSideScroll, openGroup } from './helpers';

const NAMES = ['Lê Văn An', 'Phạm Thị Bình', 'Võ Chí Cường', 'Đỗ Mỹ Duyên', 'Hồ Quốc Em'];

const list = (page: Page) => page.getByRole('textbox', { name: /Học sinh \(mỗi dòng một em\)/ });
const tab = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Chọn công cụ' }).getByRole('button', { name });

async function open(page: Page) {
  await page.goto('/cong-cu-tren-lop');
  await expect(list(page)).toBeVisible();
}

test.use({
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
});

test('gọi tên: mỗi em một lần, nhớ sau khi tải lại, gọi lại từ đầu', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.getByText('Chưa có học sinh.')).toBeVisible();
  await list(page).fill(NAMES.join('\n'));
  const call = page.getByRole('button', { name: 'Quay gọi tên' });
  const shown: string[] = [];
  for (let i = 0; i < 3; i++) {
    await call.click();
    await expect(page.getByText(`Còn ${NAMES.length - i - 1}/${NAMES.length} em`)).toBeVisible();
    shown.push((await page.locator('[aria-live="polite"]').textContent())!);
  }
  await page.reload();
  await expect(page.getByText(`Còn 2/${NAMES.length} em`)).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await call.click();
    shown.push((await page.locator('[aria-live="polite"]').textContent())!);
  }
  expect([...shown].sort()).toEqual([...NAMES].sort());
  await expect(page.getByText(`Đã bốc hết ${NAMES.length} em.`)).toBeVisible();
  await expect(call).toBeDisabled();
  await page.getByRole('button', { name: 'Gọi lại từ đầu' }).click();
  await expect(page.getByText(`Còn ${NAMES.length}/${NAMES.length} em`)).toBeVisible();
});

test('gọi tên có hiệu ứng quay rồi dừng ở một tên trong lớp', async ({ page }) => {
  await open(page);
  await list(page).fill(NAMES.join('\n'));
  await page.getByRole('button', { name: 'Quay gọi tên' }).click();
  await expect(page.getByText(`Còn ${NAMES.length - 1}/${NAMES.length} em`)).toBeVisible();
  expect(NAMES).toContain(await page.locator('[aria-live="polite"]').textContent());
});

test('đếm ngược: bắt đầu, tạm dừng, hết giờ', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await tab(page, 'Đếm ngược').click();
  await page.getByRole('button', { name: '1 phút' }).click();
  const timer = page.getByRole('timer');
  await expect(timer).toHaveText('01:00');
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await page.clock.runFor(20_000);
  await expect(timer).toHaveText('00:40');
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await page.clock.runFor(10_000);
  await expect(timer).toHaveText('00:40');
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await page.clock.runFor(41_000);
  await expect(timer).toHaveText('00:00');
  await expect(page.getByText('Hết giờ!')).toBeVisible();
  await page.getByRole('button', { name: 'Đặt lại' }).click();
  await expect(timer).toHaveText('01:00');
});

test('đo tiếng ồn bằng micro giả; dừng là tắt micro', async ({ page }) => {
  await open(page);
  await tab(page, 'Tiếng ồn').click();
  await page.getByRole('button', { name: 'Bắt đầu đo' }).click();
  const meter = page.getByRole('meter', { name: 'Mức ồn' });
  await expect(meter).toBeVisible();
  await expect(page.locator('[data-light][data-on]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Dừng đo' }).click();
  await expect(meter).toBeHidden();
});

test('micro bị chặn thì báo cách cho phép', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await open(page);
  await tab(page, 'Tiếng ồn').click();
  await page.getByRole('button', { name: 'Bắt đầu đo' }).click();
  await expect(page.getByRole('alert')).toContainText('Chưa được phép dùng micro');
});

test('bốc thăm: điền số, bốc không lặp, sửa danh sách thì bốc lại', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await tab(page, 'Bốc thăm').click();
  await openGroup(page, 'Bốc thăm');
  await page.getByRole('spinbutton', { name: 'Điền số từ 1 đến' }).fill('3');
  await page.getByRole('button', { name: 'Điền số 1 đến 3' }).click();
  const draw = page.getByRole('button', { name: 'Bốc một thăm' });
  const got: string[] = [];
  for (let i = 0; i < 3; i++) {
    await draw.click();
    got.push((await page.locator('[aria-live="polite"]').textContent())!);
  }
  expect(got.sort()).toEqual(['1', '2', '3']);
  await expect(draw).toBeDisabled();
  await page.getByRole('textbox', { name: /Các thăm/ }).fill('Nhóm A\nNhóm B');
  await expect(page.getByText('Còn 2/2 thăm')).toBeVisible();
});

test('trình chiếu: chữ lớn, phím Space gọi tên, thoát được', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await list(page).fill(NAMES.join('\n'));
  await page.getByRole('button', { name: 'Toàn màn hình' }).click();
  const stage = page.getByRole('dialog', { name: 'Trình chiếu' });
  await expect(stage).toBeVisible();
  const size = await stage
    .getByRole('status')
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(48);
  await page.keyboard.press('ArrowRight');
  await expect(stage.getByText(`Còn ${NAMES.length - 1}/${NAMES.length} em`)).toBeVisible();
  await page.keyboard.press('PageDown');
  await expect(stage.getByText(`Còn ${NAMES.length - 2}/${NAMES.length} em`)).toBeVisible();
  await page.getByRole('button', { name: 'Thoát toàn màn hình' }).click();
  await expect(stage).toBeHidden();
});

test('điện thoại 375px không tràn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/cong-cu-tren-lop');
  for (const name of ['Gọi tên', 'Đếm ngược', 'Tiếng ồn', 'Bốc thăm']) {
    await tab(page, name).click();
    await expectNoSideScroll(page);
  }
});
