import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

/**
 * Paginación del servidor (plan §4.3). En celular solo «Anterior» y
 * «Siguiente»; en escritorio, también los números.
 */
export function Pager({
  meta,
  query,
  path,
}: {
  meta: { page: number; limit: number; total: number };
  query: Record<string, string | undefined>;
  path: string;
}) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  if (pages <= 1) return null;
  const href = (page: number) => {
    const params = new URLSearchParams(
      Object.entries({ ...query, page: page > 1 ? String(page) : undefined }).filter(
        (entry): entry is [string, string] => Boolean(entry[1]),
      ),
    );
    return `${path}${params.size ? `?${params}` : ""}`;
  };
  const near = [...new Set([1, meta.page - 1, meta.page, meta.page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((x, y) => x - y);
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={href(Math.max(1, meta.page - 1))}
            aria-disabled={meta.page <= 1}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          />
        </PaginationItem>
        {near.map((n, index) => (
          <span key={n} className="contents">
            {index > 0 && n - near[index - 1]! > 1 && (
              <PaginationItem className="hidden md:list-item">
                <PaginationEllipsis />
              </PaginationItem>
            )}
            <PaginationItem className="hidden md:list-item">
              <PaginationLink href={href(n)} isActive={n === meta.page}>
                {n}
              </PaginationLink>
            </PaginationItem>
          </span>
        ))}
        <PaginationItem>
          <PaginationNext
            href={href(Math.min(pages, meta.page + 1))}
            aria-disabled={meta.page >= pages}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
