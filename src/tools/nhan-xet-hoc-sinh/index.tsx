import { useMemo } from 'react';
import { ClassListPanel } from '@/components/ClassListPanel';
import { SelectField, TextField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { activeClass, parseStudents } from '@/core/classes/model';
import { useClassStore } from '@/core/classes/useClassStore';
import { getPrintFont, PRINT_FONTS, type PrintFontId } from '@/core/print/fonts';
import { MAX_HEADING_LENGTH } from '@/core/print/SheetHeader';
import { randomSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { slugify } from '@/core/vi/normalize';
import {
  buildRows,
  LEARNING_LABEL,
  LEARNINGS,
  QUALITIES,
  QUALITY_LABEL,
  toClipboardText,
  toCsv,
  type Address,
  type Focus,
  type Learning,
  type Quality,
  type StudentNote,
} from './comment';
import { Editor } from './Editor';
import { CommentPages } from './Pages';

const ADDRESS_OPTIONS: { value: Address; label: string }[] = [
  { value: 'em', label: 'Em' },
  { value: 'con', label: 'Con' },
  { value: 'ten', label: 'Tên bé (vd “An”)' },
];

const FOCUS_OPTIONS: { value: Focus; label: string }[] = [
  { value: 'chung', label: 'Chung các môn' },
  { value: 'toan', label: 'Toán' },
  { value: 'tieng-viet', label: 'Tiếng Việt' },
  { value: 'tieng-anh', label: 'Tiếng Anh' },
];

const DEFAULTS = {
  address: 'em' as Address,
  focus: 'chung' as Focus,
  learning: 'ht' as Learning,
  quality: 'd' as Quality,
  /** Theo tên học sinh. shortcut: hai em trùng họ tên dùng chung một mục, cần thì thêm chữ vào tên. */
  notes: {} as Record<string, StudentNote>,
  title: '',
  school: '',
  font: 'be-vietnam-pro' as PrintFontId,
  seed: 100001,
};

const pick = <T extends string>(value: T, allowed: readonly T[], fallback: T) =>
  allowed.includes(value) ? value : fallback;

function save(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function NhanXetHocSinh({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const classes = useClassStore();
  const current = activeClass(classes.store);
  const names = useMemo(() => parseStudents(current.text).map((s) => s.name), [current.text]);
  const notes = options.notes && typeof options.notes === 'object' ? options.notes : {};

  const settings = {
    address: pick(options.address, ['em', 'con', 'ten'], 'em'),
    focus: pick(options.focus, FOCUS_OPTIONS.map((f) => f.value), 'chung'),
    learning: pick(options.learning, LEARNINGS, 'ht'),
    quality: pick(options.quality, QUALITIES, 'd'),
    seed: options.seed,
  };
  const rows = buildRows(names, notes, settings);
  const className = current.name.trim();
  const defaultTitle = className ? `Nhận xét học sinh · ${className}` : 'Nhận xét học sinh';
  const title = options.title.trim() || defaultTitle;
  const hasEdits = Object.values(notes).some((n) => n.text !== undefined);

  const setNote = (name: string, note: StudentNote) => patch({ notes: { ...notes, [name]: note } });

  const rewriteAll = () => {
    if (hasEdits && !window.confirm('Viết lại sẽ thay cả những lời đã sửa tay. Tiếp tục?')) return;
    const kept = Object.fromEntries(
      Object.entries(notes).map(([name, { learning, quality }]) => [name, { learning, quality }]),
    );
    patch({ notes: kept, seed: randomSeed() });
  };

  const clear = () => {
    if (window.confirm('Xoá mức riêng và mọi lời đã sửa của cả lớp trên máy này?')) {
      patch({ notes: {} });
    }
  };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      options={[
        { title: 'Danh sách lớp', content: <ClassListPanel classes={classes} /> },
        {
          title: 'Cách viết',
          content: (
            <>
              <SelectField
                label="Xưng hô"
                value={settings.address}
                options={ADDRESS_OPTIONS}
                onChange={(address) => patch({ address })}
              />
              <SelectField
                label="Trọng tâm"
                value={settings.focus}
                options={FOCUS_OPTIONS}
                onChange={(focus) => patch({ focus })}
              />
              <SelectField
                label="Học tập (mức chung cả lớp)"
                value={settings.learning}
                options={LEARNINGS.map((l) => ({ value: l, label: LEARNING_LABEL[l] }))}
                onChange={(learning) => patch({ learning })}
              />
              <SelectField
                label="Phẩm chất (mức chung cả lớp)"
                value={settings.quality}
                options={QUALITIES.map((q) => ({ value: q, label: QUALITY_LABEL[q] }))}
                onChange={(quality) => patch({ quality })}
              />
              <p className="text-muted">Em nào khác mức chung thì chọn riêng ở danh sách bên cạnh.</p>
            </>
          ),
        },
        {
          title: 'Bản in',
          content: (
            <>
              <TextField
                label="Tiêu đề"
                value={options.title}
                placeholder={defaultTitle}
                maxLength={MAX_HEADING_LENGTH}
                onChange={(value) => patch({ title: value })}
              />
              <TextField
                label="Trường, lớp"
                value={options.school}
                maxLength={MAX_HEADING_LENGTH}
                onChange={(school) => patch({ school })}
              />
              <SelectField
                label="Font chữ"
                value={getPrintFont(options.font).id as PrintFontId}
                options={PRINT_FONTS.map((f) => ({ value: f.id, label: f.label }))}
                onChange={(font) => patch({ font })}
              />
            </>
          ),
        },
      ]}
      actions={
        classes.loaded && names.length === 0 ? (
          <p role="status" className="basis-full font-medium text-accent">
            Chưa có học sinh. Dán danh sách ở mục “Danh sách lớp”.
          </p>
        ) : (
          <Editor
            rows={rows}
            notes={notes}
            onNoteChange={setNote}
            onRewriteAll={rewriteAll}
            onClear={clear}
            onDownload={() => save(toCsv(rows), `${slugify(title) || 'nhan-xet'}.csv`)}
            clipboardText={toClipboardText(rows)}
          />
        )
      }
    >
      {rows.length > 0 && (
        <CommentPages
          rows={rows}
          font={getPrintFont(options.font)}
          title={title}
          school={options.school}
        />
      )}
    </ToolLayout>
  );
}
