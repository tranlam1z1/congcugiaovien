/** Khớp MAX_IMAGE_CHARS ở server/library.js. */
export const MAX_IMAGE_CHARS = 200_000;

export type LibraryImage = { id: number; name: string; source: string; license: string; data: string };
