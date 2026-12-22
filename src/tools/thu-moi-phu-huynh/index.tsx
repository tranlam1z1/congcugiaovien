import { BankPicker } from '@/components/BankPicker';
import { HeaderFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/fields';
import { StudentListInput } from '@/components/StudentListInput';
import { ToolLayout } from '@/components/ToolLayout';
import { oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { paginate } from '@/core/print/paper';
import { fitText } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import { parseStudentList } from '@/core/studentList';
import type { ToolMeta } from '@/core/types';

const TEMPLATES = {
  'dau-nam': { label: 'Họp đầu năm', content: 'Nhà trường trân trọng kính mời quý phụ huynh đến dự họp đầu năm học để nghe thông báo kế hoạch, nội quy và cùng trao đổi việc học tập của các em.' },
  'cuoi-ky': { label: 'Họp cuối kì', content: 'Giáo viên chủ nhiệm trân trọng kính mời quý phụ huynh đến dự họp cuối học kì để nắm kết quả học tập, rèn luyện của con và thống nhất kế hoạch thời gian tới.' },
  'su-kien': { label: 'Mời dự sự kiện', content: 'Lớp trân trọng kính mời quý phụ huynh đến dự buổi sinh hoạt cùng các con. Sự có mặt của quý phụ huynh là niềm động viên lớn đối với các em.' },
};
type Template = keyof typeof TEMPLATES;

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  template: 'dau-nam' as Template,
  content: '',
  className: '',
  time: '',
  place: '',
  teacher: '',
  slip: true,
  perPage: 1,
};

function Letter({ options, name, half }: { options: typeof DEFAULTS; name?: string; half: boolean }) {
  const template = TEMPLATES[options.template];
  const body = (options.content.trim() || template.content).slice(0, 500);
  const size = half ? 3.6 : 4.8;
  const fit = fitText(body, 180, half ? 30 : 70, { max: size, leading: 1.5, bold: false });
  const row = (text: string, bold = false, className = '') => <FitLine text={text} width={182} size={size} bold={bold} className={className} />;
  const dots = '……………………………………';
  return (
    <div style={{ height: half ? '136mm' : '270mm' }}>
      {options.school && row(options.school, true)}
      <FitLine text={options.title.trim() || 'THƯ MỜI PHỤ HUYNH'} width={180} size={half ? 6 : 8} bold className="text-center" />
      {row(`Kính gửi: Phụ huynh em ${name ?? dots}${options.className ? ` – Lớp ${options.className}` : ''}`, true)}
      {fit.lines.map((line, i) => (
        <FitLine key={i} text={line} width={182} size={fit.size} />
      ))}
      {row(`Thời gian: ${options.time || dots}`)}
      {row(`Địa điểm: ${options.place || dots}`)}
      {row('Rất mong quý phụ huynh sắp xếp đến đúng giờ.')}
      <div className="flex justify-end">
        <div className="text-center" style={{ width: '70mm', height: half ? '20mm' : '40mm' }}>
          <FitLine text="Giáo viên chủ nhiệm" width={68} size={size} bold />
          <div style={{ height: half ? '7mm' : '22mm' }} />
          {options.teacher && <FitLine text={options.teacher} width={68} size={size} />}
        </div>
      </div>
      {options.slip && (
        <div className="border-t border-dashed border-black pt-[1mm]">
          <FitLine text="GIẤY HỒI ĐÁP (cắt gửi lại giáo viên)" width={180} size={size} bold className="text-center" />
          {row(`Phụ huynh em: ${name ?? dots}${options.className ? ` – Lớp ${options.className}` : ''}`)}
          {row('[   ] Tham dự        [   ] Không dự được, lý do: ………………………')}
          {row('Chữ ký phụ huynh: ……………………')}
        </div>
      )}
    </div>
  );
}

export default function ThuMoi({ tool }: { tool: ToolMeta }) {
  const [saved, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const options = {
    ...saved,
    template: oneOf(saved.template, Object.keys(TEMPLATES) as Template[], 'dau-nam'),
    perPage: oneOf(saved.perPage, [1, 2], 1),
  };
  const students = parseStudentList(options.students);
  const names: (string | undefined)[] = students.length ? students : Array.from({ length: options.perPage }, () => undefined);

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        {
          title: 'Nội dung thư',
          content: (
            <>
              <SelectField
                label="Mẫu thư"
                value={options.template}
                options={(Object.keys(TEMPLATES) as Template[]).map((id) => ({ value: id, label: TEMPLATES[id].label }))}
                onChange={(template) => patch({ template, content: '' })}
              />
              <BankPicker kind="thu-moi" onPick={(content) => patch({ content })} />
              <TextAreaField label="Nội dung" rows={5} value={options.content} placeholder={TEMPLATES[options.template].content} hint="Bỏ trống thì dùng mẫu. Tối đa 500 chữ cái." onChange={(content) => patch({ content })} />
              <TextField label="Lớp" value={options.className} maxLength={20} onChange={(className) => patch({ className })} />
              <TextField label="Thời gian" value={options.time} maxLength={60} placeholder="8 giờ, Chủ nhật ngày 20/9" onChange={(time) => patch({ time })} />
              <TextField label="Địa điểm" value={options.place} maxLength={60} onChange={(place) => patch({ place })} />
              <TextField label="Tên giáo viên" value={options.teacher} maxLength={40} onChange={(teacher) => patch({ teacher })} />
            </>
          ),
        },
        {
          title: 'Cách in',
          content: (
            <>
              <SelectField label="Số thư mỗi trang" value={String(options.perPage)} options={[{ value: '1', label: '1 thư' }, { value: '2', label: '2 thư' }]} onChange={(value) => patch({ perPage: Number(value) })} />
              <CheckboxField label="Có giấy hồi đáp" checked={options.slip} onChange={(slip) => patch({ slip })} />
              <StudentListInput value={options.students} onChange={(students) => patch({ students })} />
            </>
          ),
        },
        { title: 'Đầu thư', content: <HeaderFields value={options} onChange={patch} defaultTitle="THƯ MỜI PHỤ HUYNH" /> },
      ]}
    >
      {paginate(names, options.perPage).map((page, index) => (
        <A4Page key={index}>
          {page.map((name, i) => (
            <Letter key={i} options={options} name={name} half={options.perPage === 2} />
          ))}
        </A4Page>
      ))}
    </ToolLayout>
  );
}
