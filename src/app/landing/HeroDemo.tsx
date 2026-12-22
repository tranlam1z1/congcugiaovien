import { ArrowRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { randomSeed } from '@/core/rng';
import { DEMO_OPS, demoQuestions, type DemoGrade, type DemoOp } from './demoSheet';
import { HandwritingDemo } from './HandwritingDemo';

const WRITING_SAMPLES = ['Bé chăm học', 'Mẹ và bé', 'Quê hương', 'a ă â b c'];

const GRADE_CHOICES: DemoGrade[] = [1, 2, 3];
const OP_NAMES: Record<DemoOp, string> = { '+': 'Cộng', '−': 'Trừ', '×': 'Nhân', ':': 'Chia' };

export function HeroDemo() {
  const [grade, setGrade] = useState<DemoGrade>(1);
  const [ops, setOps] = useState<DemoOp[]>(['+', '−']);
  // Seed đầu cố định để HTML dựng sẵn khớp khi hydrate.
  const [seed, setSeed] = useState(202618);

  const [text, setText] = useState(WRITING_SAMPLES[0]!);

  const shuffle = () => {
    setSeed(randomSeed());
    setText(WRITING_SAMPLES[(WRITING_SAMPLES.indexOf(text) + 1) % WRITING_SAMPLES.length]!);
  };

  const chooseGrade = (next: DemoGrade) => {
    setGrade(next);
    setOps(next === 3 ? DEMO_OPS : ['+', '−']);
  };

  // Luôn giữ ít nhất một phép tính.
  const toggleOp = (op: DemoOp) => {
    if (!ops.includes(op)) setOps([...ops, op]);
    else if (ops.length > 1) setOps(ops.filter((o) => o !== op));
  };

  return (
    <div id="phieu-mau" className="card scroll-mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle px-4 py-2">
        <h2 className="font-semibold">Dùng thử ngay</h2>
        <button type="button" className="btn" onClick={shuffle}>
          <RefreshCw aria-hidden className="size-4" />
          Đổi bộ khác
        </button>
      </div>

      <div className="grid divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <section aria-label="Phiếu toán" className="flex min-w-0 flex-col gap-3 p-3">
          <div className="flex min-h-24 flex-col gap-1">
            <div role="group" aria-label="Khối lớp" className="grid grid-cols-3 gap-1">
              {GRADE_CHOICES.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="toggle"
                  aria-pressed={g === grade}
                  onClick={() => chooseGrade(g)}
                >
                  Lớp {g}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Phép tính" className="grid grid-cols-4 gap-1">
              {DEMO_OPS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className="toggle"
                  aria-pressed={ops.includes(op)}
                  aria-label={OP_NAMES[op]}
                  onClick={() => toggleOp(op)}
                >
                  {op}
                </button>
              ))}
            </div>
          </div>

          {/* Tờ phiếu luôn nền trắng chữ đen như bản in, kể cả giao diện tối. */}
          <div className="flex-1 rounded-md border border-stone-200 bg-white p-3 text-stone-900 shadow-lg">
            <div className="mb-2 border-b-2 border-stone-800 pb-2">
              <p className="text-right text-xs font-bold">TOÁN LỚP {grade}</p>
              <p className="text-center text-sm font-bold">PHIẾU LUYỆN TẬP TOÁN</p>
              <p className="mt-1 flex justify-between gap-2 text-xs">
                <span>Họ và tên: ..............</span>
                <span>Lớp: ....</span>
              </p>
            </div>
            <p className="mb-2 text-xs font-bold">Bài 1. Tính:</p>
            <ol className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs font-semibold tabular-nums">
              {demoQuestions(seed, grade, ops).map((question) => (
                <li key={question}>{question} ....</li>
              ))}
            </ol>
          </div>

          <Link to="/phieu-toan" className="link gap-1">
            Mở công cụ Phiếu toán
            <ArrowRight aria-hidden className="size-4 shrink-0" />
          </Link>
        </section>

        <HandwritingDemo text={text} onChange={setText} />
      </div>
    </div>
  );
}
