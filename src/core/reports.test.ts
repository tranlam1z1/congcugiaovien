import { expect, test } from 'vitest';
import { describeError } from './reports';

test('không gửi câu báo của lỗi tự ném, chỉ loại và vị trí', () => {
  expect(describeError(new Error('Không đọc được Nguyễn An.xlsx'), 'https://web.vn/assets/a.js', 3, 9)).toBe(
    'Error (a.js:3:9)',
  );
});

test('lỗi trình duyệt giữ câu báo nhưng bỏ phần trong ngoặc kép', () => {
  expect(describeError(new TypeError('Cannot read properties of undefined (reading "An")'), '/b.js', 1, 2)).toBe(
    'TypeError: Cannot read properties of undefined (reading …) (b.js:1:2)',
  );
});
