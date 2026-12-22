import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { ColorField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { useBank } from '@/core/bank';
import { ImageField } from '@/components/ImageField';
import { ToolLayout } from '@/components/ToolLayout';
import { linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { getPrintFont, PRINT_FONTS } from '@/core/print/fonts';
import { A4_PAGE } from '@/core/print/paper';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { fitText, fontFactor } from '@/core/print/wrap';
import { MAX_STUDENTS } from '@/core/studentList';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { Border, BORDERS, type BorderId } from './borders';

const AWARDS = [
  'Học sinh Xuất sắc',
  'Học sinh Tiêu biểu',
  'Chăm ngoan, học giỏi',
  'Học sinh Tiến bộ',
  'Vở sạch chữ đẹp',
  'Tích cực phong trào',
];

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  size: 'a4' as 'a4' | 'a5',
  border: 'khung-doi' as BorderId,
  color: '#b3261e',
  gold: '#d4a017',
  heading: 'GIẤY KHEN',
  award: AWARDS[0]!,
  achievement: 'Đã có thành tích xuất sắc trong học tập và rèn luyện',
  year: 'Năm học 2026 – 2027',
  place: '',
  date: '',
  signerRole: 'Giáo viên chủ nhiệm',
  signer: '',
  list: 'Nguyễn Minh An\nTrần Bảo Ngọc | Có nhiều tiến bộ trong môn Toán | Học sinh Tiến bộ',
  logo: '',
};

const A5: typeof A4_PAGE = { width: 148, height: 210, label: 'A5' };

type Person = { name: string; achievement: string; award: string };

/** Một dòng chữ canh giữa, tự co cho vừa. Tọa độ theo khung A4 ngang. */
function Line({
  text,
  top,
  height,
  size,
  k,
  factor,
  color,
  bold = true,
  left = 28,
  width = 241,
  lines = 1,
}: {
  text: string;
  top: number;
  height: number;
  size: number;
  k: number;
  factor: number;
  color?: string;
  bold?: boolean;
  left?: number;
  width?: number;
  lines?: number;
}) {
  const fitted = fitText(text, width, height, { max: Math.min(size, height / (1.3 * lines)) , min: 2, factor, bold, leading: 1.3 });
  return (
    <div
      className="absolute flex flex-col items-center justify-center text-center"
      style={{
        top: `${top * k}mm`,
        left: `${left * k}mm`,
        width: `${width * k}mm`,
        height: `${height * k}mm`,
        fontSize: `${fitted.size * k}mm`,
        lineHeight: 1.3,
        color,
        fontWeight: bold ? 700 : 400,
      }}
    >
      {text &&
        fitted.lines.map((line, i) => (
          <span key={i} className="whitespace-nowrap">
            {line}
          </span>
        ))}
    </div>
  );
}

export default function GiayKhen({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const awards = [...new Set([...AWARDS, ...useBank('danh-hieu').map((row) => row.text)])];
  const size = oneOf(options.size, ['a4', 'a5'] as const, 'a4');
  const border = oneOf(options.border, BORDERS.map((b) => b.id), 'khung-doi');
  const factor = fontFactor(getPrintFont(options.font));
  const people: Person[] = linesOf(options.list)
    .slice(0, MAX_STUDENTS)
    .map((line) => {
      const [name = '', achievement = '', award = ''] = line.split('|').map((p) => p.trim());
      return { name, achievement: achievement || options.achievement, award: award || options.award };
    });
  if (!people.length) people.push({ name: '', achievement: options.achievement, award: options.award });
  // A5 là A4 thu theo tỉ lệ căn hai.
  const k = size === 'a4' ? 1 : 210 / 297;
  const width = 297 * k;
  const height = size === 'a4' ? 210 : 148;
  const date = options.date.trim() || 'ngày …… tháng …… năm ……';
  const shared = { k, factor };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      paper={size === 'a4' ? A4_PAGE : A5}
      orientation="landscape"
      onReset={reset}
      options={[
        {
          title: 'Mẫu giấy',
          content: (
            <>
              <SelectField label="Mẫu viền" value={border} options={BORDERS.map((b) => ({ value: b.id, label: b.name }))} onChange={(value) => patch({ border: value })} />
              <SelectField
                label="Khổ giấy"
                value={size}
                options={[
                  { value: 'a4', label: 'A4 ngang' },
                  { value: 'a5', label: 'A5 ngang' },
                ]}
                onChange={(value) => patch({ size: value })}
              />
              <ColorField label="Màu chính" value={options.color} onChange={(color) => patch({ color })} />
              <ColorField label="Màu phụ" value={options.gold} onChange={(gold) => patch({ gold })} />
              <ImageField label="Logo trường" value={options.logo} onChange={(logo) => patch({ logo })} />
            </>
          ),
        },
        {
          title: 'Người được khen',
          content: (
            <>
              <TextAreaField
                label="Danh sách (Tên | Thành tích | Danh hiệu)"
                rows={8}
                value={options.list}
                hint={`Mỗi dòng một giấy, tối đa ${MAX_STUDENTS}. Bỏ trống thành tích, danh hiệu thì lấy giá trị chung.`}
                onChange={(list) => patch({ list })}
              />
              <SelectField
                label="Danh hiệu chung"
                value={awards.includes(options.award) ? options.award : ''}
                options={[...awards.map((a) => ({ value: a, label: a })), { value: '', label: 'Tự nhập' }]}
                onChange={(award) => patch({ award })}
              />
              <TextField label="Chữ danh hiệu" value={options.award} maxLength={60} onChange={(award) => patch({ award })} />
              <TextAreaField label="Thành tích chung" rows={2} value={options.achievement} onChange={(achievement) => patch({ achievement })} />
            </>
          ),
        },
        {
          title: 'Trường và chữ ký',
          content: (
            <>
              <TextField label="Tiêu đề lớn" value={options.heading} maxLength={30} onChange={(heading) => patch({ heading })} />
              <TextField label="Trường" value={options.school} maxLength={MAX_HEADING_LENGTH} onChange={(school) => patch({ school })} />
              <TextField label="Năm học" value={options.year} maxLength={40} onChange={(year) => patch({ year })} />
              <TextField label="Nơi ký" value={options.place} placeholder="Hà Nội" maxLength={30} onChange={(place) => patch({ place })} />
              <TextField label="Ngày ký" value={options.date} placeholder="ngày 25 tháng 5 năm 2027" maxLength={40} onChange={(date) => patch({ date })} />
              <TextField label="Chức danh người ký" value={options.signerRole} maxLength={40} onChange={(signerRole) => patch({ signerRole })} />
              <TextField label="Tên người ký" value={options.signer} maxLength={40} onChange={(signer) => patch({ signer })} />
              <SelectField label="Font chữ" value={options.font} options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))} onChange={(font) => patch({ font })} />
            </>
          ),
        },
      ]}
    >
      {people.map((person, index) => (
        <A4Page key={index} margin={0}>
          <div data-item className="relative overflow-hidden" style={{ width: `${width}mm`, height: `${height - 0.2}mm` }}>
            <svg width={`${width}mm`} height={`${height - 0.2}mm`} viewBox="0 0 297 210" preserveAspectRatio="none" className="absolute top-0 left-0">
              <Border id={border} color={options.color} gold={options.gold} />
            </svg>
            {options.logo && (
              <img src={options.logo} alt="" className="absolute object-contain" style={{ left: `${34 * k}mm`, top: `${27 * k}mm`, width: `${30 * k}mm`, height: `${26 * k}mm` }} />
            )}
            <Line {...shared} text={options.school.toLocaleUpperCase('vi')} top={28} height={11} size={6.5} left={66} width={165} />
            <Line {...shared} text={options.heading} top={41} height={27} size={19} color={options.color} />
            <Line {...shared} text="Khen tặng em" top={71} height={10} size={6} bold={false} />
            {person.name ? (
              <Line {...shared} text={person.name} top={82} height={22} size={15} color={options.color} />
            ) : (
              <div className="absolute border-b border-dotted border-black" style={{ left: `${75 * k}mm`, width: `${147 * k}mm`, top: `${100 * k}mm` }} />
            )}
            <Line {...shared} text={`Danh hiệu: ${person.award}`} top={107} height={13} size={8} />
            <Line {...shared} text={person.achievement} top={121} height={20} size={6} bold={false} lines={2} left={45} width={207} />
            <Line {...shared} text={options.year} top={142} height={9} size={5.5} bold={false} />
            <Line {...shared} text={`${options.place.trim() || '…………'}, ${date}`} top={152} height={8} size={5} bold={false} left={152} width={122} />
            <Line {...shared} text={options.signerRole} top={160} height={8} size={5.5} left={152} width={122} />
            <Line {...shared} text={options.signer} top={181} height={9} size={5.5} left={152} width={122} />
          </div>
        </A4Page>
      ))}
    </ToolLayout>
  );
}
