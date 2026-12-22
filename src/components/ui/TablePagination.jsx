import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

function buildPageList(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis-left");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push("ellipsis-right");
  pages.push(total);
  return pages;
}

const navBtnClass =
  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100";

/**
 * Unified pagination footer designed for DataTable's `footer` prop.
 * Supports total-known pagination, unknown-total (isLastPage) pagination,
 * and responsive mobile collapsing.
 */
function TablePagination({
  page = 1,
  totalPages,
  totalItems,
  itemCount = 0,
  pageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  onPageChange,
  onPageSizeChange,
  hasPrevPage,
  hasNextPage,
  loading = false,
  itemLabel,
  className,
}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.max(1, Number(pageSize) || 10);
  const hasKnownTotal =
    totalItems !== undefined && totalItems !== null && !Number.isNaN(Number(totalItems));
  const safeTotalItems = hasKnownTotal ? Math.max(0, Number(totalItems)) : null;

  const hasKnownPages =
    totalPages !== undefined && totalPages !== null && !Number.isNaN(Number(totalPages));
  const safeTotalPages = hasKnownPages
    ? Math.max(1, Number(totalPages))
    : safeTotalItems !== null
      ? Math.max(1, Math.ceil(safeTotalItems / safeLimit))
      : null;

  const canPrev =
    hasPrevPage !== undefined ? Boolean(hasPrevPage) : safePage > 1;
  const canNext =
    hasNextPage !== undefined
      ? Boolean(hasNextPage)
      : safeTotalPages !== null
        ? safePage < safeTotalPages
        : itemCount >= safeLimit;

  const start =
    safeTotalItems === 0 || (!hasKnownTotal && itemCount === 0)
      ? 0
      : (safePage - 1) * safeLimit + 1;
  const end =
    safeTotalItems !== null
      ? Math.min(safePage * safeLimit, safeTotalItems)
      : (safePage - 1) * safeLimit + itemCount;

  const pageNumbers =
    safeTotalPages !== null ? buildPageList(safePage, safeTotalPages) : [];

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      {/* Left: Range & page size */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 sm:justify-start">
        <span className="tabular-nums">
          {start === 0 ? (
            "No results"
          ) : safeTotalItems !== null ? (
            <>
              Showing{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {start}–{end}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {safeTotalItems}
              </span>
              {itemLabel ? ` ${itemLabel}` : ""}
            </>
          ) : (
            <>
              Showing{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {start}–{end}
              </span>
              {itemLabel ? ` ${itemLabel}` : ""}
            </>
          )}
        </span>

        {onPageSizeChange && (
          <label className="flex items-center gap-1.5">
            <span>Rows</span>
            <select
              value={safeLimit}
              disabled={loading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 cursor-pointer rounded-md border border-slate-200 bg-white px-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Right: Page controls */}
      <div className="flex items-center justify-center gap-1 sm:justify-end">
        {safeTotalPages !== null && (
          <button
            type="button"
            disabled={!canPrev || loading}
            onClick={() => onPageChange?.(1)}
            aria-label="First page"
            title="First page"
            className={navBtnClass}
          >
            <ChevronsLeft size={14} />
          </button>
        )}

        <button
          type="button"
          disabled={!canPrev || loading}
          onClick={() => onPageChange?.(Math.max(1, safePage - 1))}
          aria-label="Previous page"
          title="Previous page"
          className={navBtnClass}
        >
          <ChevronLeft size={14} />
        </button>

        {safeTotalPages !== null ? (
          <>
            <div className="hidden items-center gap-1 sm:flex">
              {pageNumbers.map((p, idx) =>
                typeof p === "number" ? (
                  <button
                    key={p}
                    type="button"
                    disabled={loading}
                    onClick={() => onPageChange?.(p)}
                    aria-current={p === safePage ? "page" : undefined}
                    className={cn(
                      "h-8 min-w-8 cursor-pointer rounded-lg px-2 text-xs font-medium tabular-nums transition disabled:cursor-not-allowed",
                      p === safePage
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                    )}
                  >
                    {p}
                  </button>
                ) : (
                  <span
                    key={`${p}-${idx}`}
                    className="flex h-8 w-6 items-center justify-center text-xs text-slate-400 select-none dark:text-slate-500"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ),
              )}
            </div>

            <span className="min-w-14 text-center text-xs font-medium text-slate-600 tabular-nums sm:hidden dark:text-slate-300">
              {safePage} / {safeTotalPages}
            </span>
          </>
        ) : (
          <span className="px-2 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
            Page {safePage}
          </span>
        )}

        <button
          type="button"
          disabled={!canNext || loading}
          onClick={() =>
            onPageChange?.(
              safeTotalPages !== null
                ? Math.min(safeTotalPages, safePage + 1)
                : safePage + 1,
            )
          }
          aria-label="Next page"
          title="Next page"
          className={navBtnClass}
        >
          <ChevronRight size={14} />
        </button>

        {safeTotalPages !== null && (
          <button
            type="button"
            disabled={!canNext || loading}
            onClick={() => onPageChange?.(safeTotalPages)}
            aria-label="Last page"
            title="Last page"
            className={navBtnClass}
          >
            <ChevronsRight size={14} />
          </button>
        )}
      </div>
    </nav>
  );
}

export default TablePagination;
