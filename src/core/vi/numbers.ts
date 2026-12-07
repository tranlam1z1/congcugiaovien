/** Đọc số bằng chữ tiếng Việt, từ 0 đến 999 999. */

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function below100(n: number) {
  if (n < 10) return DIGITS[n]!;
  const tens = Math.floor(n / 10);
  const unit = n % 10;
  const head = tens === 1 ? 'mười' : `${DIGITS[tens]} mươi`;
  if (unit === 0) return head;
  const tail =
    unit === 5 ? 'lăm' : unit === 1 && tens > 1 ? 'mốt' : unit === 4 && tens > 1 ? 'tư' : DIGITS[unit];
  return `${head} ${tail}`;
}

/** `full`: nhóm đứng sau nghìn nên đọc đủ hàng trăm ("không trăm linh năm"). */
function below1000(n: number, full: boolean) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (!hundreds && !full) return below100(rest);
  const head = `${DIGITS[hundreds]} trăm`;
  if (!rest) return head;
  return `${head} ${rest < 10 ? `linh ${DIGITS[rest]}` : below100(rest)}`;
}

export function readNumber(value: number) {
  const n = Math.min(999_999, Math.max(0, Math.floor(value)));
  if (n < 1000) return below1000(n, false);
  const rest = n % 1000;
  const head = `${below1000(Math.floor(n / 1000), false)} nghìn`;
  return rest ? `${head} ${below1000(rest, true)}` : head;
}

/** Số viết kiểu Việt Nam: hàng nghìn cách bằng khoảng trắng, thập phân bằng dấu phẩy. */
export function formatNumber(value: number, decimals?: number) {
  const text = decimals === undefined ? String(value) : value.toFixed(decimals);
  const [whole = '', fraction] = text.split('.');
  const grouped =
    whole.replace('-', '').length > 3
      ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
      : whole;
  const trimmed = fraction?.replace(/0+$/, '');
  return trimmed ? `${grouped},${trimmed}` : grouped;
}

/** Số tiền: "12.500 đồng". */
export const formatMoney = (value: number) =>
  `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} đồng`;
