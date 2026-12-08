/** Tài khoản và quyền theo gói ở phía trình duyệt (PRD mục 7). */
import { useEffect } from 'react';
import { ACCOUNTS, ENFORCE_ACCESS } from './access';
import { useLocalState } from './storage/useLocalState';
import type { Access, ToolMeta } from './types';

export type Config = {
  priceMonth: number;
  priceYear: number;
  limitGuest: number;
  limitFree: number;
  access: Record<string, Access>;
};

export type Me = {
  user: {
    email: string;
    name: string;
    plan: 'free' | 'pro';
    proUntil: string | null;
    admin: boolean;
    editor?: boolean;
  } | null;
  config: Config;
  usedToday?: number;
  trialAvailable?: boolean;
  school?: { name: string } | null;
  manager?: boolean;
  orders?: { code: number; period: string; amount: number; status: string; created_at: string }[];
};

// Dùng khi chưa tải được /api/me; khớp DEFAULT_CONFIG ở server/api.js.
const OFFLINE: Me = {
  user: null,
  config: { priceMonth: 49000, priceYear: 399000, limitGuest: 5, limitFree: 30, access: {} },
};

/** Gọi API cùng nguồn; có `body` thì POST. Lỗi mang `status` và câu báo của server. */
export async function api<T = void>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    ...(body !== undefined && {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw Object.assign(new Error(data?.error ?? 'Chưa kết nối được máy chủ.'), {
      status: response.status,
    });
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

// Mỗi trang A4 đều hỏi: gộp các lượt gọi cùng lúc thành một request.
let pending: Promise<Me> | null = null;
const loadMe = () => (pending ??= api<Me>('me').finally(() => (pending = null)));

/** Thông tin tài khoản, nhớ trên máy để dùng được khi mất mạng. */
export function useMe() {
  const [me, setMe] = useLocalState<Me>('me', OFFLINE);
  useEffect(() => {
    if (!ACCOUNTS) return;
    loadMe()
      .then(setMe)
      .catch((error: unknown) => console.warn(error));
  }, [setMe]);
  return [me, setMe] as const;
}

export type Plan = 'guest' | 'free' | 'pro';
export const planOf = (me: Me): Plan => me.user?.plan ?? 'guest';

const RANK = { guest: 0, free: 1, pro: 2 };

/** Câu báo khi gói không mở được công cụ, `null` là được dùng. */
export function blocked(plan: Plan, level: Access): string | null {
  if (RANK[plan] >= RANK[level]) return null;
  return level === 'pro'
    ? 'Công cụ này thuộc gói Pro. Vào mục Tài khoản để nâng cấp.'
    : 'Đăng nhập (miễn phí) để in và tải PDF công cụ này.';
}

const GUEST_KEY = 'kcc:guest-usage';

/** Khách đếm trên máy: chấp nhận lách được (PRD mục 7). */
export function takeGuestTurn(limit: number, day = new Date().toDateString()): boolean {
  let used = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_KEY) ?? 'null');
    if (saved?.day === day) used = Number(saved.n) || 0;
    if (used >= limit) return false;
    localStorage.setItem(GUEST_KEY, JSON.stringify({ day, n: used + 1 }));
  } catch {
    // Trình duyệt chặn lưu: không đếm được thì cho dùng.
  }
  return true;
}

/** Gọi trước khi In/Tải PDF. Trả về câu báo nếu bị chặn. */
export async function takeTurn(me: Me, tool: ToolMeta): Promise<string | null> {
  // Gói Trường: người quản lý xem số lượt in, nên đếm cả khi không chặn.
  if (me.school) api('usage', {}).catch(() => {});
  if (!ENFORCE_ACCESS) return null;
  const plan = planOf(me);
  const reason = blocked(plan, me.config.access[tool.slug] ?? tool.access);
  if (reason) return reason;
  if (plan === 'guest') {
    return takeGuestTurn(me.config.limitGuest)
      ? null
      : 'Bạn đã dùng hết lượt in hôm nay. Đăng nhập để có thêm lượt.';
  }
  if (plan === 'pro') return null;
  if (me.school) return null;
  try {
    await api('usage', {});
  } catch (error) {
    const { status, message } = error as Error & { status?: number };
    // Mất mạng hoặc API lỗi thì vẫn cho in (PRD mục 6).
    if (status === 401 || status === 429) return message;
  }
  return null;
}

/** Đếm lượt ẩn danh: không cookie, không ID. */
export function track(tool: string, kind: 'open' | 'print' | 'pdf') {
  if (!ACCOUNTS) return;
  fetch('/api/event', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tool, kind }),
    credentials: 'omit',
    keepalive: true,
  }).catch(() => {});
}
