import { useMemo } from 'react';
import { useMe } from '@/core/account';
import { TOOLS } from '@/core/registry';
import { applyOverrides, type SiteConfig } from '@/core/registryConfig';
import { useIsClient } from '@/core/useMediaQuery';

/** Công cụ đã áp cấu hình admin. HTML dựng sẵn và lúc API lỗi dùng `meta.ts`. */
export function useTools() {
  const [me] = useMe();
  const isClient = useIsClient();
  const config: SiteConfig = me.config;
  const overrides = isClient ? config.tools : undefined;
  return useMemo(() => applyOverrides(TOOLS, overrides), [overrides]);
}
