/** Chia màu của tranh thành đúng số màu đã chọn rồi đánh số. */
import { COLOR_IDS, type ColorId, type Picture } from '@/core/art/pictures';
import { createRng } from '@/core/rng';

export type Numbered = {
  /** Màu theo thứ tự số 1, 2, 3… */
  palette: ColorId[];
  /** Số của từng vùng (cùng thứ tự `picture.regions`), vùng không tô thì không có. */
  numbers: (number | undefined)[];
};

export function numberPicture(picture: Picture, count: number, seed: number): Numbered {
  const rng = createRng(seed);
  const colors = picture.regions.map((r) => (r.color === 'den' || !r.at ? undefined : r.color));
  const used = () => {
    const tally = new Map<ColorId, number>();
    for (const c of colors) if (c) tally.set(c, (tally.get(c) ?? 0) + 1);
    return tally;
  };

  // Thừa màu: gộp màu ít dùng nhất vào một màu giữ lại.
  let tally = used();
  while (tally.size > count) {
    const [rare] = [...tally].sort((a, b) => a[1] - b[1])[0]!;
    const others = [...tally.keys()].filter((c) => c !== rare);
    const target = rng.pick(others);
    colors.forEach((c, i) => c === rare && (colors[i] = target));
    tally = used();
  }
  // Thiếu màu: tách bớt vùng của màu dùng nhiều nhất sang màu mới.
  while (tally.size < count) {
    const [common, times] = [...tally].sort((a, b) => b[1] - a[1])[0]!;
    if (times < 2) break;
    const fresh = COLOR_IDS.find((c) => !tally.has(c))!;
    const places = colors.flatMap((c, i) => (c === common ? [i] : []));
    for (const i of rng.shuffle(places).slice(0, Math.floor(times / 2))) colors[i] = fresh;
    tally = used();
  }

  // Xáo thứ tự số để mỗi bộ đề đánh số khác nhau.
  const palette = rng.shuffle(COLOR_IDS.filter((c) => tally.has(c)));
  return { palette, numbers: colors.map((c) => (c ? palette.indexOf(c) + 1 : undefined)) };
}
