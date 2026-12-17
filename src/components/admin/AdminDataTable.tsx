"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminPanelPagination } from "@/components/admin/AdminPanelPagination";
import { StackwiseSelect } from "@/components/stackwise";

export type AdminTableColumn<T> = {
  id: string;
  label: string;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: "left" | "right";
  /** Applied to header and body cells; use with `fixedLayout` + `width`. */
  className?: string;
  width?: string;
  render: (row: T) => ReactNode;
};

type ServerPage = {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
};

export function AdminDataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchPlaceholder = "Search",
  defaultOrderBy,
  defaultOrder = "asc",
  pageSize = 10,
  empty = "Nothing matches.",
  toolbar,
  minWidth = "40rem",
  serverPage,
  searchable,
  onRefresh,
  onRowClick,
  isRowSelected,
  header,
  dense = false,
  hideRefresh = false,
  fixedLayout = false,
  layout = "responsive",
  hideFooterWhenSinglePage = false,
}: {
  rows: T[];
  columns: AdminTableColumn<T>[];
  rowKey: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  defaultOrderBy?: string;
  defaultOrder?: "asc" | "desc";
  pageSize?: number;
  empty?: ReactNode;
  toolbar?: ReactNode;
  minWidth?: string;
  /** Rows are already one server page. Search and sort apply to that page. */
  serverPage?: ServerPage;
  /** Omit the search field. Defaults to on when `searchText` is provided. */
  searchable?: boolean;
  /** Reload this table. Defaults to refreshing the current page. */
  onRefresh?: () => void | Promise<void>;
  onRowClick?: (row: T) => void;
  isRowSelected?: (row: T) => boolean;
  /** Sits inside the table frame, above the column headings. */
  header?: ReactNode;
  dense?: boolean;
  hideRefresh?: boolean;
  /** `table-fixed` + column `width` for predictable column sizing. */
  fixedLayout?: boolean;
  /** Keep column headers and rows on all breakpoints (horizontal scroll on small screens). */
  layout?: "responsive" | "table";
  /** Hide rows-per-page and pagination when everything fits on one page. */
  hideFooterWhenSinglePage?: boolean;
}) {
  const router = useRouter();
  const showSearch = searchable ?? Boolean(searchText);
  const showToolbar = showSearch || Boolean(toolbar) || !hideRefresh;
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [orderBy, setOrderBy] = useState(defaultOrderBy ?? "");
  const [order, setOrder] = useState<"asc" | "desc">(defaultOrder);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(pageSize);
  const rowSizeOptions = useMemo(() => {
    const base = serverPage?.pageSizeOptions ?? [pageSize, 10, 25, 50, 100];
    return [...new Set(base)]
      .sort((a, b) => a - b)
      .map((option) => ({ value: String(option), label: String(option) }));
  }, [pageSize, serverPage?.pageSizeOptions]);

  const sortColumn = columns.find((column) => column.id === orderBy && column.sortValue);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let next = rows;
    if (showSearch && q && searchText) {
      next = rows.filter((row) => searchText(row).toLowerCase().includes(q));
    }
    if (!sortColumn?.sortValue) return next;
    const valueOf = sortColumn.sortValue;
    const copy = [...next];
    copy.sort((a, b) => compareValues(valueOf(a), valueOf(b), order));
    return copy;
  }, [order, query, rows, searchText, showSearch, sortColumn]);

  const size = serverPage?.pageSize ?? rowsPerPage;
  const totalItems = serverPage && !query.trim() ? serverPage.totalItems : filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const currentPage = serverPage && !query.trim()
    ? Math.min(serverPage.page, totalPages)
    : Math.min(page, totalPages);
  const visible = serverPage && !query.trim()
    ? filtered
    : filtered.slice((currentPage - 1) * size, currentPage * size);

  const showPaginationFooter =
    !hideFooterWhenSinglePage || totalPages > 1 || totalItems > size;

  function changePage(nextPage: number) {
    if (serverPage && !query.trim()) serverPage.onPageChange(nextPage);
    else setPage(nextPage);
  }

  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if (onRefresh) await onRefresh();
      else router.refresh();
    } finally {
      setRefreshing(false);
    }
  }

  function toggleSort(id: string) {
    const column = columns.find((item) => item.id === id);
    if (!column?.sortValue) return;
    setPage(1);
    if (orderBy === id) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setOrderBy(id);
    setOrder("asc");
  }

  const mobileTitleColumn = pickMobileTitleColumn(columns);
  const mobileDetailColumns = columns.filter(
    (column) =>
      column.id !== mobileTitleColumn.id &&
      column.id !== "n" &&
      !column.className?.includes("w-10") &&
      column.label !== "#",
  );

  return (
    <div>
      {showToolbar ? <div className="flex flex-wrap items-center gap-3">
        {showSearch ? (
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-8 w-56 max-w-full rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-sm outline-none placeholder:text-muted"
          />
        ) : null}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {toolbar}
          {hideRefresh ? null : <button
            type="button"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-xs font-medium text-foreground hover:bg-[var(--admin-surface-hover)] disabled:opacity-60"
            onClick={() => void refresh()}
            disabled={refreshing}
          >
            <svg
              viewBox="0 0 24 24"
              className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M21 12a9 9 0 1 1-2.6-6.3" />
              <path d="M21 3v6h-6" />
            </svg>
            Refresh
          </button>}
        </div>
      </div> : null}

      <div
        className={`${showToolbar ? "mt-3" : ""} overflow-hidden rounded-lg border border-[var(--admin-border)]`}
      >
        {header ? <div className="border-b border-[var(--admin-border)]">{header}</div> : null}
        <ul
          className={`divide-y divide-[var(--admin-border)] ${layout === "table" ? "hidden" : "md:hidden"}`}
          aria-label="Table rows"
        >
          {visible.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted">{empty}</li>
          ) : (
            visible.map((row) => {
              const interactive = Boolean(onRowClick);
              const body = (
                <>
                  <div className="text-sm font-medium leading-snug">
                    {mobileTitleColumn.render(row)}
                  </div>
                  {mobileDetailColumns.length > 0 ? (
                    <dl className="mt-2 space-y-1.5">
                      {mobileDetailColumns.map((column) => (
                        <div
                          key={column.id}
                          className="flex items-start justify-between gap-3 text-xs"
                        >
                          <dt className="shrink-0 text-muted">{column.label}</dt>
                          <dd
                            className={`min-w-0 text-right ${column.align === "right" ? "" : ""}`}
                          >
                            {column.render(row)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </>
              );
              return (
                <li key={rowKey(row)}>
                  {interactive ? (
                    <button
                      type="button"
                      onClick={() => onRowClick?.(row)}
                      className={`block w-full px-3 py-3 text-left touch-manipulation hover:bg-[var(--admin-surface-hover)] ${
                        isRowSelected?.(row) ? "bg-white/10" : ""
                      }`}
                    >
                      {body}
                    </button>
                  ) : (
                    <div className="px-3 py-3">{body}</div>
                  )}
                </li>
              );
            })
          )}
        </ul>
        <div
          className={`overflow-x-auto ${layout === "table" ? "block" : "hidden md:block"}`}
        >
        <table
          className={`w-full text-left ${fixedLayout ? "table-fixed" : ""} ${dense ? "text-[13px]" : "text-sm"}`}
          style={{ minWidth: fixedLayout ? undefined : minWidth }}
        >
          {fixedLayout ? (
            <colgroup>
              {columns.map((column) => (
                <col key={column.id} style={column.width ? { width: column.width } : undefined} />
              ))}
            </colgroup>
          ) : null}
          <thead className="text-xs text-muted">
            <tr className="border-b border-[var(--admin-border)]">
              {columns.map((column) => {
                const active = orderBy === column.id && Boolean(column.sortValue);
                return (
                  <th
                    key={column.id}
                    className={`px-3 py-2 font-medium ${column.align === "right" ? "text-right" : "text-left"} ${column.className ?? ""}`}
                  >
                    {column.sortValue ? (
                      <button
                        type="button"
                        className={`inline-flex items-center gap-1 hover:text-foreground ${column.align === "right" ? "ml-auto" : ""}`}
                        aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"}
                        onClick={() => toggleSort(column.id)}
                      >
                        {column.label}
                        <span aria-hidden className="text-[10px] text-muted">
                          {active ? (order === "asc" ? "↑" : "↓") : "↕"}
                        </span>
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-sm text-muted">
                  {empty}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr
                  key={rowKey(row)}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.key === "Enter") onRowClick(row);
                        }
                      : undefined
                  }
                  className={`border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-surface-hover)] ${
                    onRowClick ? "cursor-pointer" : ""
                  } ${isRowSelected?.(row) ? "bg-white/10" : ""}`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={`px-3 align-middle ${dense ? "py-2" : "py-3"} ${column.align === "right" ? "text-right" : ""} ${column.className ?? ""}`}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>

        {showPaginationFooter ? (
          <div className="flex flex-col gap-2 border-t border-[var(--admin-border)] bg-[var(--admin-canvas)] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:py-3">
            {serverPage && !serverPage.onPageSizeChange ? (
              <span className="hidden sm:block" aria-hidden />
            ) : (
              <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
                <span className="shrink-0">Rows per page</span>
                <span className="w-[4.75rem] shrink-0 sm:w-24">
                  <StackwiseSelect
                    aria-label="Rows per page"
                    value={String(serverPage?.pageSize ?? rowsPerPage)}
                    onChange={(value) => {
                      const next = Number(value);
                      if (serverPage?.onPageSizeChange) {
                        serverPage.onPageSizeChange(next);
                        serverPage.onPageChange(1);
                      } else {
                        setRowsPerPage(next);
                        setPage(1);
                      }
                    }}
                    options={rowSizeOptions}
                  />
                </span>
              </div>
            )}
            <AdminPanelPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={size}
              onPageChange={changePage}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function pickMobileTitleColumn<T>(columns: AdminTableColumn<T>[]): AdminTableColumn<T> {
  const preferred = columns.find((column) =>
    ["request", "customer", "invoice", "name", "title", "company"].includes(column.id),
  );
  if (preferred) return preferred;
  const skipIndex = columns.find(
    (column) =>
      column.id === "n" || column.label === "#" || column.className?.includes("w-10"),
  );
  const fallback = columns.find(
    (column) =>
      column.id !== "n" && column.label !== "#" && !column.className?.includes("w-10"),
  );
  return fallback ?? skipIndex ?? columns[0];
}

function compareValues(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
  order: "asc" | "desc",
): number {
  const emptyA = a == null || a === "";
  const emptyB = b == null || b === "";
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  const result =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  return order === "asc" ? result : -result;
}
