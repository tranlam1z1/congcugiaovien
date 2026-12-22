import type { FormEvent } from 'react';
import type { SiteConfig } from '@/core/registryConfig';
import { useDraft } from './useDraft';

/** Cấu hình đang soạn và cách lưu nháp. */
export function useServerConfig() {
  const { value: config, setValue: setConfig, status, save: saveDraft } = useDraft<SiteConfig>('config');
  const save = (event: FormEvent, next: SiteConfig) => {
    event.preventDefault();
    return saveDraft(next);
  };
  return { config, setConfig, status, save };
}
