// Sinh dist/sw.js: tải sẵn toàn bộ bản build để dùng khi mất mạng (PRD mục 5).
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SKIP = new Set(['sw.js', 'robots.txt', 'sitemap.xml']);

// Hàm này được chép nguyên văn vào sw.js, chỉ chạy trong service worker.
function worker(version, urls) {
  const CACHE = `kcc-${version}`;

  // Máy chủ chuyển hướng "/404.html" thì phải gói lại mới trả được cho lượt mở trang.
  const clean = async (response) =>
    response.redirected
      ? new Response(await response.blob(), { status: response.status, headers: response.headers })
      : response;

  async function precache() {
    const cache = await caches.open(CACHE);
    const queue = [...urls];
    const next = async () => {
      for (let url = queue.pop(); url; url = queue.pop()) {
        // File trong /assets có mã băm trong tên: bản cũ còn đúng thì khỏi tải lại.
        const old = url.startsWith('/assets/') && (await caches.match(url, { ignoreVary: true }));
        const response = old || (await fetch(url, { cache: 'no-cache' }));
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        await cache.put(url, await clean(response));
      }
    };
    await Promise.all(Array.from({ length: 6 }, next));
  }

  self.addEventListener('install', (event) => event.waitUntil(precache()));

  // Không skipWaiting: trang đang mở còn cần các file của bản cũ.
  self.addEventListener('activate', (event) =>
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys.filter((k) => k.startsWith('kcc-') && k !== CACHE).map((k) => caches.delete(k)),
          ),
        )
        .then(() => self.clients.claim()),
    ),
  );

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== location.origin) return;
    const cached = (key) => caches.match(key, { cacheName: CACHE, ignoreVary: true });

    if (request.mode === 'navigate') {
      // Trang: ưu tiên mạng để có bản mới, mất mạng thì lấy bản đã lưu.
      const path = url.pathname.replace(/(.)\/+$/, '$1');
      event.respondWith(
        fetch(request).catch(async () => (await cached(path)) ?? (await cached('/404.html'))),
      );
    } else {
      event.respondWith(cached(request).then((hit) => hit ?? fetch(request)));
    }
  });
}

export async function writeServiceWorker(dist) {
  const entries = await readdir(dist, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .filter((file) => !SKIP.has(file) && !file.startsWith('.'))
    .sort();

  const hash = createHash('sha256').update(worker.toString());
  let bytes = 0;
  for (const file of files) {
    const data = await readFile(path.join(dist, file));
    bytes += data.length;
    hash.update(file).update(data);
  }
  const urls = files.map((file) => {
    if (file === 'index.html') return '/';
    if (file.endsWith('.html') && file !== '404.html') return `/${file.slice(0, -5)}`;
    return `/${file}`;
  });
  const version = hash.digest('hex').slice(0, 12);
  await writeFile(
    path.join(dist, 'sw.js'),
    `(${worker.toString()})(${JSON.stringify(version)}, ${JSON.stringify(urls)});\n`,
  );
  return { count: urls.length, megabytes: bytes / 1024 / 1024 };
}
