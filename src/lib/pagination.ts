export type PaginationParams = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
};

export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function parsePagination(
  searchParams: URLSearchParams,
  defaults: { page?: number; pageSize?: number; maxPageSize?: number } = {},
): PaginationParams {
  const maxPageSize = defaults.maxPageSize ?? 100;
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? String(defaults.page ?? 1), 10) ||
      1,
  );
  const pageSize = Math.min(
    maxPageSize,
    Math.max(
      1,
      Number.parseInt(
        searchParams.get("pageSize") ?? String(defaults.pageSize ?? 20),
        10,
      ) || 20,
    ),
  );

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function paginated<T>(
  items: T[],
  total: number,
  pagination: PaginationParams,
): PaginatedResult<T> {
  return {
    items,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pagination.pageSize)),
  };
}
