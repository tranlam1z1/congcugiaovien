/** Phần cấu hình admin ghi đè lên `meta.ts` và các thiết lập thêm. Khớp server/config.js. */
import type { Config } from './account';
import type { ToolMeta } from './types';

export type Badge = 'new' | 'featured' | 'none';

export type ToolOverride = {
  hidden?: boolean;
  order?: number;
  badge?: Badge;
  /** Thêm vào từ khóa trong meta.ts. */
  keywords?: string[];
};

export type PlanId = 'guest' | 'free' | 'pro';

export type SiteConfig = Config & {
  tools?: Record<string, ToolOverride>;
  planNames?: Partial<Record<PlanId, string>>;
  copiesGuest?: number;
  copiesFree?: number;
  savedFree?: number;
  siteName?: string;
  contactEmail?: string;
  schoolYear?: string;
  holidays?: { date: string; name: string }[];
};

export type ShownTool = ToolMeta & { featured?: boolean };

/**
 * Áp ghi đè lên danh sách công cụ. Cấu hình đọc từ máy chủ hoặc localStorage
 * nên giá trị sai kiểu bị bỏ qua, dùng lại `meta.ts`.
 */
export function applyOverrides(
  tools: ToolMeta[],
  overrides?: Record<string, ToolOverride>,
): ShownTool[] {
  const of = (tool: ToolMeta): ToolOverride => overrides?.[tool.slug] ?? {};
  const rank = (tool: ToolMeta) => {
    const { order } = of(tool);
    return Number.isInteger(order) ? order! : Number.MAX_SAFE_INTEGER;
  };
  return tools
    .filter((tool) => of(tool).hidden !== true)
    .sort((a, b) => rank(a) - rank(b))
    .map((tool) => {
      const { badge, keywords } = of(tool);
      const extra = Array.isArray(keywords) ? keywords.filter((k) => typeof k === 'string') : [];
      const labelled = badge === 'new' || badge === 'featured' || badge === 'none';
      if (!extra.length && !labelled) return tool;
      return {
        ...tool,
        ...(extra.length && { keywords: [...tool.keywords, ...extra] }),
        ...(labelled && { isNew: badge === 'new', featured: badge === 'featured' }),
      };
    });
}
