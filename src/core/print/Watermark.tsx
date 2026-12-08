import { planOf, useMe } from '../account';
import type { SiteConfig } from '../registryConfig';
import { SITE } from '../site';

/** Dòng chân trang của gói Khách và Free. Là DOM thật nên vào cả bản in lẫn PDF. */
export function Watermark() {
  const [me] = useMe();
  if (planOf(me) === 'pro') return null;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: '2mm', textAlign: 'center', fontSize: '7pt', color: '#777' }}>
      {(me.config as SiteConfig).siteName || SITE.name}
    </div>
  );
}
