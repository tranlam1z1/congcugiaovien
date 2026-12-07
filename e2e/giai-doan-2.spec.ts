/**
 * Kiểm chung 22 công cụ giai đoạn 2: mở được, không lỗi console, không tràn trang hay tràn
 * chữ với nhiều tùy chọn, PDF và bản in đủ trang.
 */
import { expect, test, type Page } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { downloadFile, openGroup, pageCount, printPdf, readPdf } from './helpers';

const LONG = 'Trường Tiểu học Nguyễn Thị Minh Khai, Lớp 1A';
const TITLE = 'Phiếu ôn tập cuối tuần dành cho các bạn học sinh lớp Một';
const NAMES = 'Nguyễn Hoàng Phương Quỳnh Anh\nTrần Lê Bảo Ngọc';
const COMMON = { school: LONG, title: TITLE, students: NAMES };

const PRINT_TOOLS: Record<string, object[]> = {
  'phieu-toan-lop-4-5': [
    {},
    { grade: 5, count: 12, kinds: ['cong-tru', 'nhan', 'chia', 'rut-gon', 'quy-dong'] },
    { grade: 5, count: 12, kinds: ['phan-so', 'thap-phan', 'tim-x', 'tinh-nhanh', 'don-vi'] },
  ],
  'phieu-so-lop-1-3': [
    {},
    { range: 1000, count: 10, kinds: ['dem-hinh', 'lien-ke', 'tach-so', 'doc-viet', 'sap-xep', 'tia-so'] },
    { range: 10, count: 6, kinds: ['dem-hinh', 'sap-xep', 'tia-so'] },
  ],
  'toan-loi-van-lop-1-3': [{}, { grade: 3, range: 1000, count: 12 }],
  'phieu-dong-ho-tien': [
    {},
    { perPage: 12, style: 'tron', level: 'nam', pages: 2 },
    { topic: 'tien', count: 20, moneyKinds: ['tong', 'tien-thua'], values: [500, 100000, 200000, 500000] },
  ],
  'phieu-hoc-tap-khung-trong': ['tu-duy', 'venn', 'kwl', 'so-sanh', 'chuoi', '5w1h', 'doc-sach'].map(
    (template) => ({ template }),
  ),
  'tron-de-trac-nghiem': [
    {},
    {
      codes: 12,
      size: 'lon',
      text: Array.from(
        { length: 40 },
        (_, i) =>
          `Câu ${i + 1}. ${'Một đoạn dẫn khá dài để kiểm tra việc xuống dòng của đề. '.repeat((i % 4) + 1)}\n*A. ${'đáp án '.repeat((i % 7) * 4 + 1)}\nB. hai\nC. ba\nD. Cả A và B`,
      ).join('\n'),
    },
    { codes: 1, text: `Câu 1. ${'rất dài '.repeat(900)}\n*A. một\nB. hai` },
  ],
  'ma-tran-de-kiem-tra': [
    {},
    {
      topics: Array.from({ length: 20 }, (_, i) => ({
        name: `Chủ đề số ${i + 1} có tên khá dài để xuống dòng`,
        requirement: 'Nhận biết và vận dụng được kiến thức đã học vào bài toán thực tế. '.repeat((i % 3) + 1),
        nb: 12,
        th: 3,
        vd: 1,
      })),
    },
  ],
  'phieu-tra-loi-trac-nghiem': [
    {},
    { questions: 120, choices: 5, trueFalse: 8, short: 6, perPage: 4 },
    { questions: 12, trueFalse: 4, short: 6, perPage: 2 },
  ],
  'o-chu-tu-khoa-hang-doc': [{}],
  bingo: [
    {},
    { size: 5, perPage: 4, cards: 9, source: 'tu', words: Array.from({ length: 30 }, (_, i) => `con hươu cao cổ ${i}`).join('\n') },
    { size: 3, perPage: 1, cards: 2, source: 'phep-tinh', from: 100, to: 200 },
    { size: 4, perPage: 2, cards: 2 },
  ],
  'tap-to-net-co-ban': [
    {},
    { rows: 10, strokes: ['ngang', 'doc', 'xien-trai', 'xien-phai', 'cong', 'song', 'rang-cua', 'vong', 'xoan-oc'] },
    { rows: 3, strokes: ['xoan-oc'] },
  ],
  'so-do-cho-ngoi': [{}, { aisles: 6, desks: 8, perDesk: 3, view: 'hoc-sinh' }],
  'thoi-khoa-bieu': [
    {},
    { saturday: true, morning: 6, afternoon: 5 },
    { template: 'vo', perPage: 4, saturday: true, morning: 5, afternoon: 4 },
    { template: 'vo', perPage: 2 },
  ],
  'diem-danh-thu-nop': [
    {},
    { month: 1, year: 2027, saturday: true, holidays: '1, 5-8', blankRows: 30 },
    { kind: 'thu-nop', fees: 'Bảo hiểm y tế, Quỹ lớp, Đồng phục, Sách vở, Bán trú, Tham quan' },
  ],
  'giay-khen': [
    {},
    { size: 'a5', border: 'song', list: 'Nguyễn Hoàng Phương Quỳnh Anh | Đạt giải nhất cuộc thi viết chữ đẹp cấp trường và có nhiều đóng góp cho lớp' },
  ],
  'bang-thi-dua': [{}, { showStars: true, landscape: false, teams: Array.from({ length: 40 }, (_, i) => `Bạn Nguyễn Thị Thanh Hương ${i}`).join('\n'), columns: 'Chuyên cần, Học tập, Vệ sinh, Nề nếp, Phát biểu, Giúp bạn, Tuần 7, Tuần 8, Tuần 9, Tuần 10, Tuần 11, Tuần 12' }],
  'nhan-vo-the-ten': [{}, { perPage: 12, frame: 'sao', subject: 'Tiếng Việt', className: '1A' }, { kind: 'the', frame: 'cham', className: '1A' }],
  'the-chu-the-tu': [
    {},
    { size: 'nho', groups: ['chu-cai', 'am', 'van', 'dau', 'tu'], letterCase: 'ca-hai', words: 'nghiêng ngả\nchuyển động' },
    { size: 'rat-lon', groups: ['dau', 'tu'] },
  ],
  'to-mau-theo-so': [{}, { picture: 'moi-trang', colors: 8, copies: 19 }, { colors: 4 }],
  'tranh-to-mau-cho-be': [{}, { perPage: 2, background: true }],
};

const KEY = (slug: string) => `kcc:tool:${slug}`;

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  return errors;
}

const findProblems = (page: Page, options: object, key: string) =>
  page.evaluate(
    async ({ key, options }) => {
      localStorage.setItem(key, JSON.stringify(options));
      dispatchEvent(new StorageEvent('storage'));
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      for (let i = 0; i < 3; i++) await frame();
      const font = document.querySelector('.print-sheet') as HTMLElement;
      const family = getComputedStyle(font).getPropertyValue('--print-font');
      await document.fonts.load(`13pt ${family}`, 'Ế0');
      await document.fonts.load(`bold 13pt ${family}`, 'Ế0');
      await document.fonts.ready;
      await frame();

      const issues = new Set<string>();
      const name = (el: Element) => `${el.tagName} “${el.textContent?.slice(0, 40)}”`;
      for (const sheet of document.querySelectorAll<HTMLElement>('.a4-page')) {
        const page = sheet.getBoundingClientRect();
        const mm = page.width / Number(sheet.dataset.width);
        for (const el of sheet.querySelectorAll<Element>('*')) {
          if (el.closest('svg') && el.tagName !== 'svg') continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.right > page.right + 1.5 || r.bottom > page.bottom + 1.5 || r.left < page.left - 1.5) {
            issues.add(`ra ngoài trang: ${name(el)}`);
          }
          // Chữ phải nằm trong vùng in được.
          const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
          if (hasText && (r.bottom > page.bottom - 5 * mm || r.right > page.right - 5 * mm)) {
            issues.add(`chữ sát mép: ${name(el)}`);
          }
          if (!(el instanceof HTMLElement) || !el.clientWidth) continue;
          const style = getComputedStyle(el);
          if (style.whiteSpace.startsWith('nowrap') && el.scrollWidth > el.clientWidth + 2) {
            issues.add(`tràn ngang: ${name(el)}`);
          }
        }
        // Mỗi khối phải chứa trọn nội dung, không đè khối sau.
        for (const block of sheet.querySelectorAll<HTMLElement>('[data-block]')) {
          const bottom = block.getBoundingClientRect().bottom;
          // Khung của chữ inline cao hơn dòng ở font viết tay, không tính.
          const tall = [...block.querySelectorAll('*')].some(
            (el) => getComputedStyle(el).display !== 'inline' && el.getBoundingClientRect().bottom > bottom + 2,
          );
          if (tall) {
            issues.add(`khối thiếu chiều cao: ${name(block)}`);
          }
        }
        // Dòng chữ trong ô cố định không bị cắt ngang.
        for (const line of sheet.querySelectorAll<HTMLElement>('p, li, span')) {
          const box = line.closest<HTMLElement>('.overflow-hidden');
          if (!box || box === line || !line.textContent?.trim()) continue;
          const a = line.getBoundingClientRect();
          const b = box.getBoundingClientRect();
          if (a.right > b.right + 2 || a.left < b.left - 2) issues.add(`chữ bị cắt: ${name(line)}`);
        }
      }
      return [...issues].slice(0, 4);
    },
    { key, options },
  );

for (const [slug, variants] of Object.entries(PRINT_TOOLS)) {
  test(`${slug}: không tràn; PDF và bản in đủ trang`, async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await page.goto(`/${slug}`);
    await expect(page.getByText(/^[1-9]\d* trang /)).toBeVisible();

    const total = await pageCount(page);
    const pdf = await readPdf((await downloadFile(page, 'Tải PDF')).data);
    expect(pdf).toHaveLength(total);
    expect(await readPdf(await printPdf(page))).toHaveLength(total);

    const problems: string[] = [];
    for (const font of ['be-vietnam-pro', 'playwrite-vn', 'playpen-sans']) {
      for (const largeText of [false, true]) {
        for (const [index, variant] of variants.entries()) {
          for (const common of [{}, COMMON]) {
            const found = await findProblems(page, { ...common, ...variant, font, largeText }, KEY(slug));
            if (found.length) problems.push(`${font} large=${largeText} #${index} ${Object.keys(common).length ? 'dài' : 'ngắn'}: ${found.join(' | ')}`);
          }
        }
      }
    }
    expect(problems.slice(0, 12)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

const samplePdf = async () => {
  const doc = await PDFDocument.create();
  for (const rotation of [0, 90, 180, 270]) {
    const page = doc.addPage([300, 420]);
    page.setRotation({ type: 'degrees' as never, angle: rotation });
    page.drawText(`Trang goc ${rotation}`, { x: 40, y: 200, size: 18 });
  }
  return { name: 'de.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) };
};

test('pdf-sang-anh: xuất một ảnh và nhiều ảnh dạng zip', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/pdf-sang-anh');
  await page.getByLabel('Chọn file PDF').setInputFiles(await samplePdf());
  await expect(page.getByText('de.pdf · 4 trang')).toBeVisible();
  const zip = await downloadFile(page, 'Tải 4 ảnh (zip)');
  expect(zip.name).toBe('de-anh.zip');
  expect(zip.data.subarray(0, 2).toString()).toBe('PK');
  await page.getByRole('textbox', { name: 'Trang cần xuất' }).fill('2');
  await page.getByRole('combobox', { name: 'Định dạng ảnh' }).selectOption('jpg');
  const one = await downloadFile(page, 'Tải ảnh');
  expect(one.name).toBe('de-trang-2.jpg');
  expect(one.data[0]).toBe(0xff);
  expect(errors).toEqual([]);
});

test('them-watermark-pdf: đóng dấu, đánh số theo khoảng trang, trang xoay', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/them-watermark-pdf');
  await page.getByLabel('Chọn file PDF').setInputFiles(await samplePdf());
  await expect(page.getByText('de.pdf · 4 trang')).toBeVisible();
  await page.getByRole('button', { name: 'Xem thử trang đầu' }).click();
  await expect(page.getByRole('img', { name: /Xem thử/ })).toBeVisible();
  await page.getByRole('textbox', { name: 'Áp dụng cho trang' }).fill('2-4');
  const file = await downloadFile(page, 'Tải PDF đã đóng dấu');
  expect(file.name).toBe('de-dong-dau.pdf');
  const pages = await readPdf(file.data);
  expect(pages).toHaveLength(4);
  expect(pages[0]!.text).not.toContain('Trang1/3');
  expect(pages[1]!.text).toContain('Trang1/3');
  expect(pages[3]!.text).toContain('Trang3/3');
  expect(pages[1]!.text).toContain('TÀILIỆUNỘIBỘ');
  expect(errors).toEqual([]);
});

test('tron-de và ma-tran: xuất được file Word', async ({ page }) => {
  for (const slug of ['tron-de-trac-nghiem', 'ma-tran-de-kiem-tra']) {
    await page.goto(`/${slug}`);
    await expect(page.getByText(/^[1-9]\d* trang /)).toBeVisible();
    const file = await downloadFile(page, 'Xuất Word');
    expect(file.name).toBe(`${slug}.docx`);
    expect(file.data.toString('latin1')).toContain('word/document.xml');
  }
});

test('trình chiếu: bingo, ô chữ từ khóa, bảng thi đua', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/bingo');
  await page.getByRole('button', { name: 'Toàn màn hình' }).click();
  await page.getByRole('button', { name: 'Gọi tiếp' }).click();
  await expect(page.getByText('Đã gọi 1/50')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Đã gọi 2/50')).toBeVisible();

  await page.goto('/o-chu-tu-khoa-hang-doc');
  await page.getByRole('button', { name: 'Toàn màn hình' }).click();
  await page.getByRole('button', { name: 'Hàng 1', exact: true }).click();
  await page.getByRole('button', { name: 'Mở đáp án hàng này' }).click();
  await expect(page.getByRole('dialog')).toContainText('KHĂN');
  await expect(page.getByRole('dialog').locator('[data-key]').first()).toHaveText('K');

  await page.goto('/bang-thi-dua');
  await page.getByRole('button', { name: 'Toàn màn hình' }).click();
  await page.getByRole('button', { name: 'Thêm một sao cho Tổ 2' }).click();
  await expect(page.getByLabel('Tổ 2: 1 sao')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Toàn màn hình' }).click();
  await expect(page.getByLabel('Tổ 2: 1 sao')).toBeVisible();
  expect(errors).toEqual([]);
});

test('danh sách lớp: sơ đồ chỗ ngồi đổi chỗ được, điểm danh sang trang', async ({ page }) => {
  await page.goto('/so-do-cho-ngoi');
  await openGroup(page, 'Danh sách lớp');
  const list = Array.from({ length: 45 }, (_, i) => `Học Sinh ${i + 1}`).join('\n');
  await page.getByRole('textbox', { name: 'Học sinh (mỗi dòng một em)' }).fill(list);
  await expect(page.getByText('Thiếu 5 chỗ')).toBeVisible();
  const first = page.getByRole('button', { name: /^Dãy 1, bàn 1, chỗ 1:/ });
  await first.click();
  await page.getByRole('button', { name: /^Dãy 1, bàn 1, chỗ 2:/ }).click();
  await expect(first).toHaveText('Học Sinh 2');
  await first.dragTo(page.getByRole('button', { name: /^Dãy 2, bàn 1, chỗ 1:/ }));
  await expect(first).toHaveText('Học Sinh 11');

  await page.goto('/diem-danh-thu-nop');
  await expect(page.getByText('2 trang A4')).toBeVisible();
  await expect(page.locator('.a4-page').nth(1)).toContainText('Học Sinh 45');
});

test('điện thoại 375px: công cụ giai đoạn 2 không tràn ngang', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 375, height: 740 });
  const wide: string[] = [];
  for (const slug of [...Object.keys(PRINT_TOOLS), 'pdf-sang-anh', 'them-watermark-pdf']) {
    await page.goto(`/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.a4-page, [data-drop]').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) wide.push(`${slug}: ${overflow}`);
  }
  expect(wide).toEqual([]);
});
