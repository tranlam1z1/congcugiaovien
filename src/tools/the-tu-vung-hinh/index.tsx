import { useState } from 'react';
import { FontFields } from '@/components/CommonOptionFields';
import { COMMON_DEFAULTS } from '@/components/commonOptions';
import { CheckboxField, SelectField, TextAreaField } from '@/components/fields';
import { ImageField } from '@/components/ImageField';
import { ToolLayout } from '@/components/ToolLayout';
import { linesOf, oneOf } from '@/core/options';
import { A4Page } from '@/core/print/A4Page';
import { FitLine } from '@/core/print/FitLine';
import { getPrintFont } from '@/core/print/fonts';
import { paginate } from '@/core/print/paper';
import { fontFactor } from '@/core/print/wrap';
import { useToolOptions } from '@/core/storage/useToolOptions';
import type { ToolMeta } from '@/core/types';
import { pictureFor } from '@/core/vocab/pictures';

/** Tên tiếng Việt của hình có sẵn → khóa trong thư viện hình. */
const LIBRARY: Record<string, string> = {
  'quả táo': 'apple', 'quả chuối': 'banana', 'quả nho': 'grape', 'quả cam': 'orange', 'cà rốt': 'carrot',
  'con mèo': 'cat', 'con chó': 'dog', 'con cá': 'fish', 'con chim': 'bird', 'con thỏ': 'rabbit', 'con rùa': 'turtle', 'con ốc': 'snail',
  'ngôi nhà': 'house', 'trường học': 'school', 'quyển sách': 'book', 'bút chì': 'pencil', 'cái thước': 'ruler', 'cái kéo': 'scissors', 'cái cặp': 'bag',
  'cái bàn': 'sofa', 'cái ghế': 'armchair', 'cái giường': 'bed', 'cái đèn': 'lamp', 'đồng hồ': 'clock', 'cái ô': 'umbrella',
  'ô tô': 'car', 'xe đạp': 'bike', 'xe buýt': 'bus', 'máy bay': 'plane', 'tàu hỏa': 'train', 'con thuyền': 'boat',
  'mặt trời': 'sun', 'mặt trăng': 'moon', 'ngôi sao': 'star', 'đám mây': 'cloud', 'cơn mưa': 'rain', 'cái cây': 'tree', 'bông hoa': 'flower', 'chiếc lá': 'leaf',
  'quả trứng': 'egg', 'cái bánh': 'cake', 'hộp sữa': 'milk', 'quả bóng': 'ball', 'cái trống': 'drum',
};

const DEFAULTS = {
  ...COMMON_DEFAULTS,
  words: 'con mèo\ncon chó\nquả táo\nngôi nhà\nbông hoa\nmặt trời',
  perPage: 6,
  twoSided: true,
};

export default function TheTuVungHinh({ tool }: { tool: ToolMeta }) {
  const [options, patch, reset] = useToolOptions(tool.slug, DEFAULTS);
  // Ảnh lớn nên chỉ giữ trong phiên này, không lưu vào máy.
  const [images, setImages] = useState<Record<string, string>>({});
  const words = linesOf(options.words).slice(0, 48).map((w) => w.slice(0, 40));
  const perPage = oneOf(options.perPage, [4, 6, 8] as const, 6);
  const rows = perPage / 2;
  const height = 270 / rows;
  const factor = fontFactor(getPrintFont(options.font));

  const picture = (word: string) => {
    if (images[word]) {
      return <img src={images[word]} alt={word} className="object-contain" style={{ width: '80mm', height: `${height - 14}mm` }} />;
    }
    const Icon = pictureFor(LIBRARY[word.toLocaleLowerCase('vi')] ?? word);
    const side = `${Math.min(70, height - 20)}mm`;
    // Chưa có hình thì để trống cho học sinh hoặc giáo viên vẽ.
    return Icon ? <Icon style={{ width: side, height: side }} strokeWidth={1.4} color="#000000" /> : null;
  };

  const sheet = (page: string[], back: boolean, key: string) => {
    // Mặt sau đảo hai cột để lật theo cạnh dài vẫn khớp.
    const cells = Array.from({ length: perPage }, (_, i) => page[back ? i ^ 1 : i]);
    return (
      <A4Page key={key}>
        <div className="grid grid-cols-2">
          {cells.map((word, i) => (
            <div key={i} data-item className="flex flex-col items-center justify-center overflow-hidden border border-dashed border-black" style={{ height: `${height}mm` }}>
              {word && !back && picture(word)}
              {word && (back || !options.twoSided) && <FitLine text={word} width={84} size={back ? 14 : 7} factor={factor} bold />}
            </div>
          ))}
        </div>
      </A4Page>
    );
  };

  return (
    <ToolLayout
      tool={tool}
      font={options.font}
      onReset={() => {
        setImages({});
        reset();
      }}
      options={[
        {
          title: 'Từ và cỡ thẻ',
          content: (
            <>
              <TextAreaField label="Mỗi dòng một từ" rows={7} value={options.words} hint={`Có sẵn hình cho: ${Object.keys(LIBRARY).join(', ')}.`} onChange={(words) => patch({ words })} />
              <SelectField label="Số thẻ mỗi trang" value={String(perPage)} options={[4, 6, 8].map((n) => ({ value: String(n), label: `${n} thẻ` }))} onChange={(value) => patch({ perPage: Number(value) })} />
              <CheckboxField label="In hai mặt (mặt trước hình, mặt sau chữ)" checked={options.twoSided} onChange={(twoSided) => patch({ twoSided })} />
            </>
          ),
        },
        {
          title: 'Ảnh của thầy cô',
          content: (
            <>
              <p>Ảnh chỉ dùng trên máy này và mất khi tải lại trang.</p>
              {words.map((word) => (
                <ImageField key={word} label={word} value={images[word] ?? ''} onChange={(value) => setImages((all) => ({ ...all, [word]: value }))} />
              ))}
            </>
          ),
        },
        { title: 'Chữ', content: <FontFields value={options} onChange={patch} /> },
      ]}
    >
      {paginate(words, perPage).flatMap((page, i) => [
        sheet(page, false, `t${i}`),
        ...(options.twoSided ? [sheet(page, true, `s${i}`)] : []),
      ])}
    </ToolLayout>
  );
}
