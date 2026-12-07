import type { ToolMeta } from '@/core/types';
import Weekly from '../phieu-bai-tap-cuoi-tuan-lop-1-2/Weekly';

export default function CuoiTuan({ tool }: { tool: ToolMeta }) {
  return <Weekly tool={tool} grades={[3, 4]} />;
}
