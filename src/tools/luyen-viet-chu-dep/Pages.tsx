import { KhungOLi, type DongKhung } from '@/core/handwriting/KhungOLi';
import { A4Page } from '@/core/print/A4Page';
import { SheetHeader } from '@/core/print/SheetHeader';
import { colsOf, DATE_HEIGHT, headerHeight, PAGE } from './layout';
import type { PhieuLuyenViet } from './options';

export function PhieuPage({ phieu, rows }: { phieu: PhieuLuyenViet; rows: DongKhung[] }) {
  return (
    <A4Page margin={PAGE.margin}>
      <div className="mx-auto" style={{ width: `${PAGE.width}mm` }}>
        <div data-phieu-header style={{ height: `${headerHeight(phieu)}mm` }}>
          {phieu.ngay && (
            <p className="m-0 text-right" style={{ height: `${DATE_HEIGHT}mm` }}>
              Thứ ………… ngày ………… tháng ………… năm 20……
            </p>
          )}
          <SheetHeader title={phieu.tieuDe} showNameLine={phieu.hoTen} />
        </div>
        <KhungOLi u={phieu.u} cols={colsOf(phieu)} rows={rows} keOLi={phieu.keOLi} />
      </div>
    </A4Page>
  );
}
