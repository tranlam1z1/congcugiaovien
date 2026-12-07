import { writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { expect, test, type Page } from '@playwright/test';
import {
  downloadFile,
  expectNoSideScroll,
  openGroup,
  printPdf,
  rasterize,
  readPdf,
} from './helpers';

async function open(page: Page) {
  await page.goto('/tap-viet-chu');
  await expect(page.locator('[data-sample]').first()).toBeVisible();
}
const select = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true });

test('mọi kiểu nét: bản in và PDF đúng số trang, đúng khổ, có chữ', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await openGroup(page, 'Kiểu luyện viết');
  await page.getByRole('checkbox', { name: 'Chữ nghiêng 15°' }).check();

  for (const style of ['faint', 'dotted', 'outline', 'solid']) {
    await select(page, 'Kiểu nét').selectOption(style);
    const pdf = (await downloadFile(page, 'Tải PDF')).data;
    for (const data of [pdf, await printPdf(page)]) {
      const pages = await readPdf(data);
      expect(pages).toHaveLength(1);
      expect(Math.abs(pages[0]!.width - 210)).toBeLessThan(0.5);
    }
    const image = await rasterize(pdf, 8);
    // Màu chữ xám đen: đậm hơn hẳn dòng kẻ xanh nhạt.
    let dark = 0;
    for (let i = 0; i < image.data.length; i += 4) if (image.data[i]! < 90) dark++;
    expect(dark, style).toBeGreaterThan(200);
    if (process.env.SHOT_DIR) {
      const canvas = createCanvas(image.width, image.height);
      const context = canvas.getContext('2d');
      const pixels = context.createImageData(image.width, image.height);
      pixels.data.set(image.data);
      context.putImageData(pixels, 0, 0);
      writeFileSync(`${process.env.SHOT_DIR}/${style}.png`, canvas.toBuffer('image/png'));
    }
  }
  expect(errors).toEqual([]);
});

test('lưu, mở lại, xoá phiếu; 375px không tràn ngang', async ({ page }) => {
  await open(page);
  const text = page.getByRole('textbox', { name: 'Nội dung' });
  await text.fill('hoa sen');
  await openGroup(page, 'Phiếu đã lưu');
  await page.getByRole('textbox', { name: 'Tên phiếu' }).fill('Tuần 1');
  await page.getByRole('button', { name: 'Lưu phiếu' }).click();
  await text.fill('con đường');
  await page.reload();
  await openGroup(page, 'Phiếu đã lưu');
  await page.getByRole('button', { name: 'Mở Tuần 1' }).click();
  await expect(text).toHaveValue('hoa sen');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Xoá Tuần 1' }).click();
  await expect(page.getByText('Chưa có phiếu nào được lưu.')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 740 });
  await expectNoSideScroll(page);
});
