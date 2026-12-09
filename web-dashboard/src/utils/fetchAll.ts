// PostgREST returns at most 1000 rows per request: read page by page until a short one.
const PAGE = 1000;

export async function fetchAll<T>(
  build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    if (data && data.length > PAGE) throw new Error('the server ignored paging; loading stopped');
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}
