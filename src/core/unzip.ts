/** Lấy một số file trong gói .zip (đủ cho .docx), giải nén bằng trình duyệt. */

const MAX_BYTES = 20 * 1024 * 1024;

async function inflate(data: Uint8Array) {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function unzip(zip: Uint8Array, names: string[]) {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  // Bản ghi cuối file dài 22 byte, sau nó có thể còn chú thích.
  let end = zip.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Không phải file zip');

  const files = new Map<string, Uint8Array>();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(zip.subarray(at + 46, at + 46 + nameLength));
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (!names.includes(name)) continue;
    if (size > MAX_BYTES) throw new Error('Nội dung file quá lớn');
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = zip.subarray(start, start + packed);
    files.set(name, method === 0 ? data : await inflate(data));
  }
  return files;
}
