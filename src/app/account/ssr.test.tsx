import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, test } from 'vitest';
import AccountPage from './AccountPage';
import AdminPage from './AdminPage';
import SchoolPage from './SchoolPage';

// Chạy trên Node, không có `window`, `location`: giống bước dựng HTML sẵn khi build với VITE_ACCOUNTS=1.
test.each([
  ['/tai-khoan', AccountPage],
  ['/admin', AdminPage],
  ['/truong', SchoolPage],
])('%s dựng được HTML khi không có trình duyệt', (path, Page) => {
  const html = renderToString(
    <MemoryRouter initialEntries={[path]}>
      <Page />
    </MemoryRouter>,
  );
  expect(html).toContain('<h1');
});
