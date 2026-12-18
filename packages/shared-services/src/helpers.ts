export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
}

export interface Page<T> {
  rows: T[];
  count: number;
  page: number;
  pageSize: number;
}

export function range(params: ListParams, defaultSize = 25): { from: number; to: number; page: number; pageSize: number } {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? defaultSize));
  const from = (page - 1) * pageSize;
  return { from, to: from + pageSize - 1, page, pageSize };
}

/** Strips characters that have meaning in PostgREST filter syntax. */
export function searchTerm(search?: string): string | null {
  const s = (search ?? '').replace(/[,()%*\\:"']/g, ' ').trim();
  return s.length ? s : null;
}
