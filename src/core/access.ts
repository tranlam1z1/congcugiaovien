/** Bật nút Tài khoản, trang quản trị và đếm lượt: build với VITE_ACCOUNTS=1 (cần API ở functions/). */
export const ACCOUNTS = import.meta.env.VITE_ACCOUNTS === '1';

/**
 * Chặn theo gói: thêm VITE_ENFORCE_ACCESS=1. Chỉ bật khi danh sách pháp lý ở PRD mục 7 đã xong
 * (PRD mục 8).
 */
export const ENFORCE_ACCESS = ACCOUNTS && import.meta.env.VITE_ENFORCE_ACCESS === '1';
