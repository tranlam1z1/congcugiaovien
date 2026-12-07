import type { ToolMeta } from '@/core/types';
import Weekly from './Weekly';

export default function CuoiTuan({ tool }: { tool: ToolMeta }) {
  return <Weekly tool={tool} grades={[1, 2]} />;
}
