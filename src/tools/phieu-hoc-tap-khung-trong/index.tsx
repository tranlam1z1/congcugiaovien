import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { SelectField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { bodyHeights } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { A4, DEFAULT_MARGIN_MM } from '@/core/print/paper';
import { SheetHeader } from '@/core/print/SheetHeader';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { Board, TEMPLATE_INFO, TEMPLATES, type Template } from './Boards';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  template: 'kwl' as Template,
  /** Tiêu đề các ô, giữ riêng cho từng mẫu. */
  labels: {} as Partial<Record<Template, string>>,
};

export default function PhieuKhungTrong({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const template = oneOf(options.template, TEMPLATES, 'kwl');
  const info = TEMPLATE_INFO[template];
  const text = options.labels?.[template] ?? info.labels;
  const labels = linesOf(text);
  const orientation = info.landscape ? 'landscape' : 'portrait';
  const font = getPrintFont(options.font);
  const title = options.title.trim() || info.name;
  const header = { title, school: options.school, showNameLine: options.showNameLine };

  const width = A4[orientation].width - 2 * DEFAULT_MARGIN_MM;
  const { first } = bodyHeights(
    header,
    options.largeText,
    font,
    width,
    A4[orientation].height - 2 * DEFAULT_MARGIN_MM,
  );

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      orientation={orientation}
      onReset={reset}
      options={[
        {
          title: 'Mẫu phiếu',
          content: (
            <>
              <SelectField
                label="Mẫu"
                value={template}
                options={TEMPLATES.map((t) => ({ value: t, label: TEMPLATE_INFO[t].name }))}
                onChange={(value) => patch({ template: value })}
              />
              <TextAreaField
                label="Tiêu đề từng ô"
                value={text}
                hint={info.hint}
                onChange={(value) => patch({ labels: { ...options.labels, [template]: value } })}
              />
            </>
          ),
        },
        {
          title: 'Đầu phiếu',
          content: <HeaderFields value={options} onChange={patch} defaultTitle={info.name} />,
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        {
          title: 'Số phiếu và học sinh',
          content: <SheetCountFields value={options} onChange={patch} />,
        },
      ]}
    >
      {sheetNames(options).map((studentName, index) => (
        <A4Page key={index} large={options.largeText}>
          <SheetHeader {...header} studentName={studentName} />
          <Board template={template} labels={labels} w={width} h={first - 3} />
        </A4Page>
      ))}
    </ToolLayout>
  );
}
