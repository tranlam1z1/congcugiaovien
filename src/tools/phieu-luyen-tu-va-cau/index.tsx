import { useMemo } from 'react';
import { CheckGroup } from '@/components/CheckGroup';
import { FontFields, HeaderFields, SheetCountFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS, sheetNames } from '@/components/commonOptions';
import { NumberField, SelectField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { intIn, oneOf, someOf } from '@/core/options';
import { AnswerPages } from '@/core/print/AnswerPages';
import { BlockPages } from '@/core/print/BlockPages';
import { getPrintFont } from '@/core/print/fonts';
import { deriveSeed } from '@/core/rng';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { GROUP_LABEL, GROUPS, TOPICS, type Group, type Topic } from './bank';
import { answersOf, exerciseBlocks } from './blocks';
import { generate, KIND_LABEL, KINDS, wordList, type Kind } from './generator';

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  kinds: ['tu-loai', 'dau-cau', 'trai-nghia'] as Kind[],
  count: 4,
  topic: 'truong-hoc' as Topic | 'tu-nhap',
  'su-vat': '',
  'hoat-dong': '',
  'dac-diem': '',
};

const TOPIC_IDS = [...(Object.keys(TOPICS) as Topic[]), 'tu-nhap' as const];
const FALLBACK_TITLE = 'Luyện từ và câu';

export default function LuyenTuVaCau({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const kinds = someOf(options.kinds, KINDS, DEFAULTS.kinds);
  const count = intIn(options.count, 2, 8, 4);
  const topic = oneOf(options.topic, TOPIC_IDS, 'truong-hoc');

  const sheets = useMemo(() => {
    const words = Object.fromEntries(
      GROUPS.map((group) => {
        const own = topic === 'tu-nhap' ? wordList(options[group]) : [];
        return [group, own.length ? own : wordList(TOPICS[topic === 'tu-nhap' ? 'truong-hoc' : topic].words[group])];
      }),
    ) as Record<Group, string[]>;
    return sheetNames(options).map((studentName, index) => ({
      studentName,
      exercises: generate(kinds, words, count, deriveSeed(options.seed, index)),
    }));
  }, [
    options.students, options.copies, options.seed, options.kinds, count, topic,
    options['su-vat'], options['hoat-dong'], options['dac-diem'],
  ]);

  const font = getPrintFont(options.font);
  const title = options.title.trim() || FALLBACK_TITLE;

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={reset}
      seed={{ value: options.seed, onChange: (seed) => patch({ seed }) }}
      answerKey={{ checked: options.answerKey, onChange: (answerKey) => patch({ answerKey }) }}
      options={[
        {
          title: 'Dạng bài',
          content: (
            <>
              <CheckGroup
                label="Các dạng"
                value={kinds}
                options={KINDS.map((kind) => ({ value: kind, label: KIND_LABEL[kind] }))}
                onChange={(next) => patch({ kinds: next })}
              />
              <NumberField label="Độ dài mỗi bài" value={count} min={2} max={8} onChange={(value) => patch({ count: value })} />
            </>
          ),
        },
        {
          title: 'Chủ đề từ',
          content: (
            <>
              <SelectField
                label="Chủ đề"
                value={topic}
                options={TOPIC_IDS.map((id) => ({ value: id, label: id === 'tu-nhap' ? 'Tự nhập' : TOPICS[id].label }))}
                onChange={(value) => patch({ topic: value })}
              />
              {topic === 'tu-nhap' &&
                GROUPS.map((group) => (
                  <TextAreaField
                    key={group}
                    label={GROUP_LABEL[group]}
                    rows={3}
                    value={options[group]}
                    hint="Cách nhau bằng dấu phẩy. Bỏ trống thì dùng chủ đề Trường học."
                    onChange={(value) => patch({ [group]: value })}
                  />
                ))}
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
        { title: 'Đầu phiếu', content: <HeaderFields value={options} onChange={patch} defaultTitle={FALLBACK_TITLE} /> },
        { title: 'Số phiếu và học sinh', content: <SheetCountFields value={options} onChange={patch} /> },
      ]}
    >
      {sheets.map((sheet, index) => (
        <BlockPages
          key={index}
          blocks={sheet.exercises.flatMap((e, i) => exerciseBlocks(e, i + 1, options.largeText, font))}
          header={{ title, school: options.school, showNameLine: options.showNameLine }}
          studentName={sheet.studentName}
          large={options.largeText}
          font={font}
        />
      ))}
      {options.answerKey && (
        <AnswerPages
          title={title}
          seed={options.seed}
          columns={1}
          blocks={sheets.map((sheet, index) => ({
            label: `Phiếu ${index + 1}${sheet.studentName ? ` · ${sheet.studentName}` : ''}`,
            answers: sheet.exercises.flatMap((e, i) => answersOf(e, i + 1)),
          }))}
        />
      )}
    </ToolLayout>
  );
}
