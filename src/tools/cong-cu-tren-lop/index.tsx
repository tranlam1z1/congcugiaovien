import { useMemo, useState } from 'react';
import { ClassListPanel } from '@/components/ClassListPanel';
import { CheckboxField, NumberField, TextAreaField } from '@/components/fields';
import { ToolLayout } from '@/components/ToolLayout';
import { activeClass, parseStudents } from '@/core/classes/model';
import { useClassStore } from '@/core/classes/useClassStore';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { Countdown } from './Countdown';
import { MAX_SENSITIVITY, MIN_SENSITIVITY, numberItems, parseItems } from './logic';
import { NoiseMeter } from './NoiseMeter';
import { Picker } from './Picker';

type Tab = 'goi-ten' | 'dem-nguoc' | 'tieng-on' | 'boc-tham';

const TABS: { id: Tab; label: string }[] = [
  { id: 'goi-ten', label: 'Gọi tên' },
  { id: 'dem-nguoc', label: 'Đếm ngược' },
  { id: 'tieng-on', label: 'Tiếng ồn' },
  { id: 'boc-tham', label: 'Bốc thăm' },
];

const MAX_MINUTES = 99;
const MAX_ITEMS = 200;

const DEFAULTS = {
  tab: 'goi-ten' as Tab,
  /** Tên đã gọi, theo thứ tự. */
  called: [] as string[],
  items: numberItems(10),
  drawn: [] as string[],
  minutes: 5,
  sound: true,
  sensitivity: 5,
};

export default function CongCuTrenLop({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  const classes = useClassStore();
  const current = activeClass(classes.store);
  const names = useMemo(() => parseStudents(current.text).map((s) => s.name), [current.text]);
  const items = useMemo(() => parseItems(options.items).slice(0, MAX_ITEMS), [options.items]);
  const [fillCount, setFillCount] = useState(30);

  const tab = TABS.some((t) => t.id === options.tab) ? options.tab : 'goi-ten';
  const called = Array.isArray(options.called) ? options.called : [];
  const drawn = Array.isArray(options.drawn) ? options.drawn : [];
  const minutes = Math.min(MAX_MINUTES, Math.max(1, Math.round(options.minutes) || 1));

  const panels: Record<Tab, JSX.Element> = {
    'goi-ten': (
      <Picker
        items={names}
        drawn={called}
        onDraw={(name) => patch({ called: [...called, name] })}
        onRestart={() => patch({ called: [] })}
        noun="em"
        drawLabel="Quay gọi tên"
        restartLabel="Gọi lại từ đầu"
        empty={
          classes.loaded ? 'Chưa có học sinh. Dán danh sách ở mục “Danh sách lớp”.' : 'Đang mở danh sách lớp…'
        }
      />
    ),
    'dem-nguoc': (
      <Countdown
        minutes={minutes}
        sound={options.sound}
        onMinutesChange={(value) => patch({ minutes: value })}
      />
    ),
    'tieng-on': <NoiseMeter sensitivity={options.sensitivity} />,
    'boc-tham': (
      <Picker
        items={items}
        drawn={drawn}
        onDraw={(item) => patch({ drawn: [...drawn, item] })}
        onRestart={() => patch({ drawn: [] })}
        noun="thăm"
        drawLabel="Bốc một thăm"
        restartLabel="Bốc lại từ đầu"
        empty="Chưa có thăm nào. Nhập ở mục “Bốc thăm”, mỗi dòng một thăm."
      />
    ),
  };

  return (
    <ToolLayout
      tool={tool}
      onReset={reset}
      options={[
        { title: 'Danh sách lớp', content: <ClassListPanel classes={classes} /> },
        {
          title: 'Bốc thăm',
          content: (
            <>
              <TextAreaField
                label="Các thăm (mỗi dòng một thăm)"
                rows={8}
                value={options.items}
                hint={`Số câu hỏi, thứ tự thuyết trình, tên bài... Tối đa ${MAX_ITEMS} thăm.`}
                onChange={(text) => patch({ items: text, drawn: [] })}
              />
              <NumberField
                label="Điền số từ 1 đến"
                value={fillCount}
                min={1}
                max={MAX_ITEMS}
                onChange={setFillCount}
              />
              <button
                type="button"
                className="btn"
                onClick={() => patch({ items: numberItems(fillCount), drawn: [] })}
              >
                Điền số 1 đến {fillCount}
              </button>
            </>
          ),
        },
        {
          title: 'Đếm ngược',
          content: (
            <>
              <NumberField
                label="Số phút"
                value={minutes}
                min={1}
                max={MAX_MINUTES}
                onChange={(value) => patch({ minutes: value })}
              />
              <CheckboxField
                label="Chuông khi hết giờ"
                checked={options.sound}
                onChange={(sound) => patch({ sound })}
              />
            </>
          ),
        },
        {
          title: 'Đo tiếng ồn',
          content: (
            <NumberField
              label="Độ nhạy"
              value={options.sensitivity}
              min={MIN_SENSITIVITY}
              max={MAX_SENSITIVITY}
              hint="1: ít nhạy, chỉ báo khi rất ồn. 10: rất nhạy."
              onChange={(sensitivity) => patch({ sensitivity })}
            />
          ),
        },
      ]}
      stage={
        <div className="flex w-full flex-col items-center gap-6 pt-14">
          <div role="group" aria-label="Chọn công cụ" className="flex flex-wrap justify-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className="chip aria-pressed:border-2 aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-accent"
                aria-pressed={tab === t.id}
                onClick={() => patch({ tab: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
          {panels[tab]}
        </div>
      }
    />
  );
}
