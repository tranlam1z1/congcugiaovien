/** Đóng dấu chữ, logo và đánh số trang bằng pdf-lib. Chạy trong Web Worker. */
import { degrees, PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { pdfFontkit } from '@/core/export/fontkit';
import { loadSource, ToolError, type Progress } from '../cong-cu-pdf-anh/pdfOps';

export const POSITIONS = [
  'tren-trai', 'tren-giua', 'tren-phai',
  'giua-trai', 'giua', 'giua-phai',
  'duoi-trai', 'duoi-giua', 'duoi-phai',
] as const;
export type Position = (typeof POSITIONS)[number];

export const NUMBER_FORMATS = ['Trang {n}/{N}', '{n}/{N}', 'Trang {n}', '{n}', '- {n} -'] as const;

export type StampSettings = {
  mark: 'khong' | 'chu' | 'logo';
  text: string;
  /** Cỡ chữ (point). */
  size: number;
  color: string;
  /** Data URL của logo. */
  logo: string;
  /** Bề rộng logo, phần trăm bề rộng trang. */
  logoWidth: number;
  /** Phần trăm. */
  opacity: number;
  /** Độ, ngược chiều kim đồng hồ. */
  angle: number;
  position: Position;
  tile: boolean;
  numbers: boolean;
  numberFormat: string;
  numberPosition: Position;
  numberSize: number;
  start: number;
};

const MARGIN = 28;

const hexColor = (hex: string) => {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0;
  return rgb((value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
};

/**
 * Khung nhìn của trang như người đọc thấy (đã tính trang bị xoay và khung cắt):
 * `place` đổi một điểm trên màn hình sang tọa độ của trang.
 */
function viewOf(page: PDFPage) {
  const box = page.getCropBox();
  const rotation = ((page.getRotation().angle % 360) + 360) % 360;
  const sideways = rotation === 90 || rotation === 270;
  const width = sideways ? box.height : box.width;
  const height = sideways ? box.width : box.height;
  const place = (x: number, y: number) => {
    const [px, py] =
      rotation === 90
        ? [box.width - y, x]
        : rotation === 180
          ? [box.width - x, box.height - y]
          : rotation === 270
            ? [y, box.height - x]
            : [x, y];
    return { x: box.x + px!, y: box.y + py! };
  };
  return { width, height, rotation, place };
}

/** Tâm của khối rộng × cao (đã xoay) khi đặt ở vị trí đã chọn. */
function centerFor(position: Position, page: { width: number; height: number }, w: number, h: number) {
  const x = position.endsWith('trai')
    ? MARGIN + w / 2
    : position.endsWith('phai')
      ? page.width - MARGIN - w / 2
      : page.width / 2;
  const y = position.startsWith('tren')
    ? page.height - MARGIN - h / 2
    : position.startsWith('duoi')
      ? MARGIN + h / 2
      : page.height / 2;
  return [x, y] as const;
}

type Item = {
  width: number;
  height: number;
  /** Từ tâm khối tới điểm đặt (góc trái, đường chân chữ). */
  offset: readonly [number, number];
  draw: (page: PDFPage, at: { x: number; y: number }, rotate: number) => void;
};

function drawItem(page: PDFPage, item: Item, position: Position, angle: number, tile: boolean) {
  const view = viewOf(page);
  const radians = (angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const boundW = Math.abs(item.width * cos) + Math.abs(item.height * sin);
  const boundH = Math.abs(item.width * sin) + Math.abs(item.height * cos);
  const centers: (readonly [number, number])[] = [];
  if (tile) {
    const stepX = Math.max(60, boundW + 60);
    const stepY = Math.max(60, boundH + 60);
    for (let y = stepY / 2, row = 0; y < view.height + stepY / 2; y += stepY, row++) {
      for (let x = row % 2 ? 0 : stepX / 2; x < view.width + stepX / 2; x += stepX) centers.push([x, y]);
    }
  } else {
    centers.push(centerFor(position, view, boundW, boundH));
  }
  const [dx, dy] = item.offset;
  for (const [cx, cy] of centers) {
    const at = view.place(cx + dx * cos - dy * sin, cy + dx * sin + dy * cos);
    item.draw(page, at, angle + view.rotation);
  }
}

function textItem(text: string, font: PDFFont, size: number, color: string, opacity: number): Item {
  const width = font.widthOfTextAtSize(text, size);
  return {
    width,
    height: size,
    offset: [-width / 2, -size * 0.34],
    draw: (page, at, rotate) =>
      page.drawText(text, { ...at, size, font, color: hexColor(color), opacity, rotate: degrees(rotate) }),
  };
}

function imageItem(image: PDFImage, width: number, opacity: number): Item {
  const height = (width * image.height) / image.width;
  return {
    width,
    height,
    offset: [-width / 2, -height / 2],
    draw: (page, at, rotate) => page.drawImage(image, { ...at, width, height, opacity, rotate: degrees(rotate) }),
  };
}

export async function stamp(
  source: { name: string; data: ArrayBuffer },
  settings: StampSettings,
  {
    font: fontBytes,
    pages,
    previewOnly,
    onProgress,
  }: {
    font: ArrayBuffer;
    /** Trang áp dụng (tính từ 0); bỏ trống là mọi trang. */
    pages?: number[];
    /** Chỉ trả về trang đầu được áp dụng, để xem thử. */
    previewOnly?: boolean;
    onProgress?: Progress;
  },
) {
  const doc = await loadSource(source);
  const all = doc.getPages();
  const targets = pages ?? all.map((_, i) => i);
  if (!targets.length) throw new ToolError('Chưa chọn trang nào.');
  if (settings.mark === 'khong' && !settings.numbers) {
    throw new ToolError('Chọn đóng dấu hoặc đánh số trang trước.');
  }
  doc.registerFontkit(pdfFontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const opacity = Math.min(100, Math.max(1, settings.opacity)) / 100;

  let logo: PDFImage | undefined;
  if (settings.mark === 'logo') {
    if (!settings.logo) throw new ToolError('Chưa chọn ảnh logo.');
    logo = await doc.embedPng(await (await fetch(settings.logo)).arrayBuffer());
  }
  if (settings.mark === 'chu' && !settings.text.trim()) throw new ToolError('Chưa nhập chữ đóng dấu.');

  const total = settings.start + targets.length - 1;
  for (const [n, index] of (previewOnly ? targets.slice(0, 1) : targets).entries()) {
    const page = all[index]!;
    if (settings.mark !== 'khong') {
      const item = logo
        ? imageItem(logo, (viewOf(page).width * settings.logoWidth) / 100, opacity)
        : textItem(settings.text.trim().normalize('NFC'), font, settings.size, settings.color, opacity);
      drawItem(page, item, settings.position, settings.angle, settings.tile);
    }
    if (settings.numbers) {
      const text = settings.numberFormat
        .replace('{n}', String(settings.start + n))
        .replace('{N}', String(total));
      drawItem(page, textItem(text, font, settings.numberSize, '#000000', 1), settings.numberPosition, 0, false);
    }
    onProgress?.(n + 1, targets.length);
  }

  if (!previewOnly) return doc.save();
  const out = await PDFDocument.create();
  const [copy] = await out.copyPages(await PDFDocument.load(await doc.save()), [targets[0]!]);
  out.addPage(copy!);
  return out.save();
}
