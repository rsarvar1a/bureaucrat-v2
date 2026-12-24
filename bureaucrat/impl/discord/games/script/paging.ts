/** A select's worth of characters, and what a script upload is told apart by. */
export const PAGE = 25;

export const pageCount = (n: number, size = PAGE): number => Math.max(1, Math.ceil(n / size));

export const pageOf = <T>(items: T[], page: number, size = PAGE): T[] => {
  const last = pageCount(items.length, size) - 1;
  const at = Math.min(Math.max(0, page), last);
  return items.slice(at * size, at * size + size);
};

export const isJsonUpload = (file: { name: string; contentType: string | null }) =>
  file.name.toLowerCase().endsWith('.json') || (file.contentType?.startsWith('application/json') ?? false);

export const isPdfUpload = (file: { name: string; contentType: string | null }) =>
  file.name.toLowerCase().endsWith('.pdf') || (file.contentType?.startsWith('application/pdf') ?? false);
