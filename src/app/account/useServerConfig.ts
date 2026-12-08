import { useEffect, useState, type FormEvent } from 'react';
import { api, useMe, type Me } from '@/core/account';
import type { SiteConfig } from '@/core/registryConfig';

/** Cấu hình đang chạy trên server (không dùng bản nhớ trên máy) và cách lưu lại. */
export function useServerConfig() {
  const [me, setMe] = useMe();
  const [config, setConfig] = useState<SiteConfig>();
  const [status, setStatus] = useState('');

  useEffect(() => {
    api<Me>('me').then(
      (next) => setConfig(next.config),
      (cause: Error) => setStatus(cause.message),
    );
  }, []);

  const save = async (event: FormEvent, next: SiteConfig) => {
    event.preventDefault();
    try {
      await api('admin/config', next);
      setConfig(next);
      setMe({ ...me, config: next });
      setStatus('Đã lưu, áp dụng ngay.');
    } catch (cause) {
      setStatus((cause as Error).message);
    }
  };

  return { config, setConfig, status, save };
}
