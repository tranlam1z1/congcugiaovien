/** Chủ đề từ vựng do admin thêm. API lỗi hoặc chưa bật tài khoản thì chỉ có chủ đề trong code. */
import { useEffect } from 'react';
import { ACCOUNTS } from '../access';
import { api } from '../account';
import { useLocalState } from '../storage/useLocalState';

export type CustomPack = { grade: number; topic: string; text: string };

const NONE: CustomPack[] = [];

export function useCustomPacks() {
  const [packs, setPacks] = useLocalState<CustomPack[]>('vocab', NONE);
  useEffect(() => {
    if (!ACCOUNTS) return;
    api<CustomPack[]>('vocab')
      .then(setPacks)
      .catch((error: unknown) => console.warn(error));
  }, [setPacks]);
  return packs;
}
