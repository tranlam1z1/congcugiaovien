/** So hai bản nội dung: mỗi chỗ khác nhau một dòng. */
export type Change = { path: string; before?: string; after?: string };

function flatten(value: unknown, path: string, out: Map<string, string>) {
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) flatten(item, path ? `${path} › ${key}` : key, out);
  } else if (value !== undefined) out.set(path, String(value));
  return out;
}

/** Danh sách so theo nội dung, để chèn một dòng ở đầu không báo mọi dòng sau đều đổi. */
function listChanges(before: unknown[], after: unknown[]): Change[] {
  const text = (item: unknown) => [...flatten(item, '', new Map()).values()].filter(Boolean).join(' · ');
  const old = before.map(text);
  const next = after.map(text);
  const extra = (from: string[], other: string[]) => {
    const left = [...other];
    return from.filter((item) => {
      const at = left.indexOf(item);
      if (at >= 0) left.splice(at, 1);
      return at < 0;
    });
  };
  return [
    ...extra(old, next).map((item) => ({ path: 'Bỏ', before: item })),
    ...extra(next, old).map((item) => ({ path: 'Thêm', after: item })),
  ];
}

export function changes(before: unknown, after: unknown): Change[] {
  if (Array.isArray(before) && Array.isArray(after)) return listChanges(before, after);
  const old = flatten(before, '', new Map());
  const next = flatten(after, '', new Map());
  return [...new Set([...old.keys(), ...next.keys()])]
    .filter((path) => old.get(path) !== next.get(path))
    .map((path) => ({ path, before: old.get(path), after: next.get(path) }));
}
