"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AdminPanelPagination } from "@/components/admin/AdminPanelPagination";

export type AdminTableColumn<T> = {
  id: string;
  label: string;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: "left" | "right";
  className?: string;
  render: (row: T) => ReactNode;
};

type ServerPage = {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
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
}) {
  const router = useRouter();
  const showSearch = searchable ?? Boolean(searchText);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [orderBy, setOrderBy] = useState(defaultOrderBy ?? "");
  const [order, setOrder] = useState<"asc" | "desc">(defaultOrder);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(pageSize);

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

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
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
          <button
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
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--admin-border)]">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead className="text-xs text-muted">
            <tr className="border-b border-[var(--admin-border)]">
              {columns.map((column) => {
                const active = orderBy === column.id && Boolean(column.sortValue);
                return (
                  <th
                    key={column.id}
                    className={`px-3 py-2 font-medium ${column.align === "right" ? "text-right" : "text-left"}`}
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
                      className={`px-3 py-3 align-top ${column.align === "right" ? "text-right" : ""} ${column.className ?? ""}`}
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

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {serverPage ? (
          <span />
        ) : (
          <label className="flex items-center gap-2 text-xs text-muted">
            Rows
            <select
              aria-label="Rows per page"
              value={rowsPerPage}
              onChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setPage(1);
              }}
              className="h-8 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 text-xs text-foreground"
            >
              {[pageSize, 10, 25, 50]
                .filter((option, index, all) => all.indexOf(option) === index)
                .sort((a, b) => a - b)
                .map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}
        <AdminPanelPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={size}
          onPageChange={changePage}
        />
      </div>
    </div>
  );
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
