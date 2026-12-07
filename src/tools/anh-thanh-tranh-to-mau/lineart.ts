/** Ảnh thành nét vẽ: xám, làm mờ, dò biên Sobel, làm dày nét. Chạy được trong Web Worker. */

export function toLineArt(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  { detail, thickness }: { detail: number; thickness: number },
) {
  let gray = new Float32Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const a = rgba[i * 4 + 3]! / 255;
    // Phần trong suốt coi như nền trắng.
    gray[i] = (0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]!) * a + 255 * (1 - a);
  }
  const at = (data: ArrayLike<number>, x: number, y: number) =>
    data[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))]!;

  // Ít chi tiết thì làm mờ nhiều hơn.
  for (let pass = 0; pass < Math.max(1, Math.round((10 - detail) / 2)); pass++) {
    const next = new Float32Array(gray.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += at(gray, x + dx, y + dy);
        next[y * width + x] = sum / 9;
      }
    }
    gray = next;
  }

  const threshold = 130 - detail * 10;
  const edge = new Uint8Array(gray.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const gx = at(gray, x + 1, y - 1) + 2 * at(gray, x + 1, y) + at(gray, x + 1, y + 1) - at(gray, x - 1, y - 1) - 2 * at(gray, x - 1, y) - at(gray, x - 1, y + 1);
      const gy = at(gray, x - 1, y + 1) + 2 * at(gray, x, y + 1) + at(gray, x + 1, y + 1) - at(gray, x - 1, y - 1) - 2 * at(gray, x, y - 1) - at(gray, x + 1, y - 1);
      edge[y * width + x] = Math.hypot(gx, gy) > threshold ? 1 : 0;
    }
  }

  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  const reach = thickness - 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!edge[y * width + x]) continue;
      for (let dy = -Math.floor(reach / 2); dy <= Math.ceil(reach / 2); dy++) {
        for (let dx = -Math.floor(reach / 2); dx <= Math.ceil(reach / 2); dx++) {
          const px = x + dx;
          const py = y + dy;
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          out.fill(0, (py * width + px) * 4, (py * width + px) * 4 + 3);
        }
      }
    }
  }
  return out;
}
