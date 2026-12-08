import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { activeNotice } from './content';
import { Markdown } from './Markdown';

test('thông báo chỉ hiện trong lịch', () => {
  const notice = { text: 'Chào', link: '', from: '2027-01-01', to: '2027-01-31' };
  expect(activeNotice(notice, '2026-12-31')).toBeNull();
  expect(activeNotice(notice, '2027-01-31')).toBe(notice);
  expect(activeNotice(notice, '2027-02-01')).toBeNull();
  expect(activeNotice({ ...notice, text: ' ' }, '2027-01-02')).toBeNull();
});

test('Markdown: tiêu đề, danh sách, đậm, liên kết; không chèn được HTML hay link script', () => {
  const html = renderToStaticMarkup(
    <Markdown text={'## Mục\n\n- một **đậm**\n- [web](https://a.vn)\n\n<img src=x> [xấu](javascript:alert(1))'} />,
  );
  expect(html).toContain('<h2 class="heading-2">Mục</h2>');
  expect(html).toContain('<li>một <strong>đậm</strong></li>');
  expect(html).toContain('href="https://a.vn"');
  expect(html).not.toContain('<img');
  expect(html).not.toContain('href="javascript');
});
