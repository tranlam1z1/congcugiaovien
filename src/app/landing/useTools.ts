import { useMemo } from 'react';
import { useMe } from '@/core/account';
import { TOOLS } from '@/core/registry';
import { applyOverrides, type SiteConfig } from '@/core/registryConfig';
import { SITE } from '@/core/site';
import { useIsClient } from '@/core/useMediaQuery';

/** Tên site và email admin đặt; HTML dựng sẵn dùng `SITE`. */
export function useSite() {
  const [me] = useMe();
  const config: SiteConfig = useIsClient() ? me.config : ({} as SiteConfig);
  return {
    name: config.siteName || SITE.name,
    contactEmail: config.contactEmail || SITE.contactEmail,
  };
}

/** Công cụ đã áp cấu hình admin. HTML dựng sẵn và lúc API lỗi dùng `meta.ts`. */
export function useTools() {
  const [me] = useMe();
  const isClient = useIsClient();
  const config: SiteConfig = me.config;
  const overrides = isClient ? config.tools : undefined;
  return useMemo(() => applyOverrides(TOOLS, overrides), [overrides]);
}
