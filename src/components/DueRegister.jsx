import useDueRegisterStore from "@/zustand/Store/dueRegisterStore";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  Download,
  Inbox,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import ExportExcelButton from "./ExportExcelButton";
import { SplitButton, SplitButtonItem } from "./SplitButton";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableSkeletonRows,
} from "@/components/ui/DataTable";
import TablePagination from "@/components/ui/TablePagination";

const inr = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const monthLabel = (month) => {
  if (!month) return "—";

  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getAccountName = (row) => {
  if (row?.userId) {
    return row?.user?.customer_name || "Unknown customer";
  }

  if (row?.corpoAccId) {
    return row?.corpAcc?.businessName || "Unknown company";
  }

  return "Unknown account";
};

const getAccountId = (row) => {
  if (row?.userId) {
    return row?.user?.phone_num || row.userId;
  }

  if (row?.corpoAccId) {
    return row?.corpAcc?.contactNo || row.corpoAccId;
  }

  return "—";
};

const getAccountType = (row) => {
  if (row?.userId) return "USER";
  if (row?.corpoAccId) return "CORPORATE";
  return "UNKNOWN";
};

const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);

  if (!parts.length) return "?";

  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
};

const normalizeRow = (row) => {
  const currentDue = Number(row?.currentMonthDue ?? row?.dueAmount ?? 0);
  const previousDue = Number(row?.previousMonthDue ?? 0);
  const cumulativeDue = Number(
    row?.cumulativeDueAmount ?? previousDue + currentDue,
  );

  return {
    ...row,
    displayName: getAccountName(row),
    displayId: getAccountId(row),
    accountType: getAccountType(row),
    currentDue,
    previousDue,
    cumulativeDue,
  };
};

const SortButton = ({ field, label, sortBy, sortOrder, onSort, align = "left" }) => {
  const active = sortBy === field;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition-colors hover:text-slate-800 dark:hover:text-slate-200 ${
        align === "right" ? "ml-auto justify-end" : ""
      } ${
        active
          ? "text-blue-600 dark:text-blue-400"
          : "text-slate-500 dark:text-slate-400"
      }`}
    >
      <span>{label}</span>
      {active ? (
        sortOrder === "asc" ? (
          <ArrowUp size={12} />
        ) : (
          <ArrowDown size={12} />
        )
      ) : (
        <ArrowUpDown size={12} className="opacity-60" />
      )}
    </button>
  );
};

const TypeBadge = ({ type }) => {
  if (type === "USER") {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
        Customer
      </span>
    );
  }

  if (type === "CORPORATE") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        Corporate
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
      —
    </span>
  );
};

const AmountCell = ({ value, max }) => {
  const amount = Number(value) || 0;
  const ratio = max > 0 ? Math.min(1, Math.max(0, amount / max)) : 0;

  const barClass =
    amount <= 0
      ? "bg-transparent"
      : ratio > 0.66
        ? "bg-rose-500 dark:bg-rose-400"
        : ratio > 0.33
          ? "bg-amber-500 dark:bg-amber-400"
          : "bg-blue-500 dark:bg-blue-400";

  return (
    <div className="inline-flex min-w-[78px] flex-col items-end gap-1">
      <strong
        className={`font-semibold tabular-nums ${
          amount <= 0
            ? "font-normal text-slate-400 dark:text-slate-500"
            : "text-slate-900 dark:text-slate-100"
        }`}
      >
        {inr(amount)}
      </strong>
      <span className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <span
          className={`block h-full rounded-full transition-all ${barClass}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </span>
    </div>
  );
};

export default function DueTrackerPro({
  onOpenAccount,
  onSendReminder,
  onRecordPayment,
}) {
  const {
    rows,
    pagination,
    filters,
    loading,
    syncing,
    error,

    fetchDueRegister,
    manuallySyncDues,

    setMonth,
    setType,
    setSearch,
    setPage,
    setLimit,
    setSort,
  } = useDueRegisterStore();

  const { month, type, search, page, limit, sortBy, sortOrder } = filters;

  const [query, setQuery] = useState(search || "");
  const [selected, setSelected] = useState(() => new Set());
  const [activeId, setActiveId] = useState(null);
  const [toast, setToast] = useState(null);

  const searchRef = useRef(null);
  const drawerRef = useRef(null);
  const closeRef = useRef(null);
  const lastFocusRef = useRef(null);

  const normalizedRows = useMemo(() => rows.map(normalizeRow), [rows]);

  const activeRow = useMemo(
    () => normalizedRows.find((row) => row.id === activeId) || null,
    [normalizedRows, activeId],
  );

  const maxCurrentDue = useMemo(
    () => Math.max(1, ...normalizedRows.map((row) => row.currentDue)),
    [normalizedRows],
  );

  const pageCurrentTotal = useMemo(
    () => normalizedRows.reduce((sum, row) => sum + row.currentDue, 0),
    [normalizedRows],
  );

  const pagePreviousTotal = useMemo(
    () => normalizedRows.reduce((sum, row) => sum + row.previousDue, 0),
    [normalizedRows],
  );

  const pageCumulativeTotal = useMemo(
    () => normalizedRows.reduce((sum, row) => sum + row.cumulativeDue, 0),
    [normalizedRows],
  );

  const selectedRows = useMemo(
    () => normalizedRows.filter((row) => selected.has(row.id)),
    [normalizedRows, selected],
  );

  const selectedTotal = useMemo(
    () => selectedRows.reduce((sum, row) => sum + row.currentDue, 0),
    [selectedRows],
  );

  // True while typing hasn't synced to server yet or search fetch is running
  const searching = query.trim() !== (search || "") || (loading && !!search);

  const notify = (message, tone = "ok") => {
    setToast({ message, tone });
  };

  /* Debounced search */
  useEffect(() => {
    const currentSearch = search || "";
    if (query === currentSearch) return;

    const timer = setTimeout(() => {
      setSearch(query.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [query, search, setSearch]);

  /* Fetch whenever server-side filters change (covers initial mount too) */
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDueRegister();
    }, 0);

    return () => clearTimeout(timer);
  }, [month, type, search, page, limit, sortBy, sortOrder, fetchDueRegister]);

  /* Clear selection / open drawer on filter/page change */
  useEffect(() => {
    setSelected(new Set());
    setActiveId(null);
  }, [month, type, search, page, limit, sortBy, sortOrder]);

  /* Sync local input with store */
  useEffect(() => {
    setQuery(search || "");
  }, [search]);

  /* Toast auto-hide */
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeDrawer = useCallback(() => {
    setActiveId(null);
    requestAnimationFrame(() => {
      lastFocusRef.current?.focus?.();
    });
  }, []);

  /* Keyboard shortcuts (/ to focus search, Esc to close drawer) */
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key === "/" &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape" && activeId) {
        closeDrawer();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeId, closeDrawer]);

  const handleRefresh = async () => {
    try {
      await fetchDueRegister();
      notify("Due register refreshed");
    } catch {
      notify("Unable to refresh due register", "error");
    }
  };

  const handleResync = async () => {
    try {
      await manuallySyncDues();
      await fetchDueRegister();
      notify("Due register resynced");
    } catch {
      notify("Unable to refresh due register", "error");
    }
  };

  const clearSelection = () => {
    setSelected(new Set());
  };

  const openDrawer = (row, element) => {
    lastFocusRef.current = element;
    setActiveId(row.id);
  };

  const handleReminder = async (rowsToRemind) => {
    if (!onSendReminder) {
      notify("Send reminder action is not configured", "error");
      return;
    }

    try {
      await onSendReminder(rowsToRemind);
      notify(
        `Reminder sent for ${rowsToRemind.length} ${
          rowsToRemind.length === 1 ? "account" : "accounts"
        }`,
      );
    } catch (err) {
      notify(err?.message || "Unable to send reminder", "error");
    }
  };

  const handleRecordPayment = (row) => {
    if (!onRecordPayment) {
      notify("Record payment action is not configured", "error");
      return;
    }
    onRecordPayment(row);
  };

  const handleOpenAccount = (row) => {
    if (!onOpenAccount) {
      notify("Open account action is not configured", "error");
      return;
    }
    onOpenAccount(row);
  };

  const exportCsv = () => {
    const exportRows = selectedRows.length > 0 ? selectedRows : normalizedRows;

    if (!exportRows.length) {
      notify("There are no rows to export", "error");
      return;
    }

    const header = [
      "Account Type",
      "Account",
      "Account ID",
      "Month",
      "Current Due",
      "Previous Due",
      "Cumulative Due",
      "Created At",
      "Updated At",
    ];

    const body = exportRows.map((row) =>
      [
        row.accountType,
        row.displayName,
        row.displayId,
        row.month,
        row.currentDue,
        row.previousDue,
        row.cumulativeDue,
        row.createdAt || "",
        row.updatedAt || "",
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );

    const csv = [header.join(","), ...body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `due-register-${month}-${type}.csv`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    notify(
      `Exported ${exportRows.length} ${
        exportRows.length === 1 ? "row" : "rows"
      }`,
    );
  };

  const resetSearch = () => {
    setQuery("");
    setSearch("");
    searchRef.current?.focus();
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      if (query) {
        event.preventDefault();
        event.stopPropagation();
        resetSearch();
      } else {
        searchRef.current?.blur();
      }
    }

    if (event.key === "Enter") {
      event.preventDefault();
      setSearch(query.trim());
    }
  };

  const trapDrawerTab = (event) => {
    if (event.key !== "Tab" || !drawerRef.current) return;

    const elements = [
      ...drawerRef.current.querySelectorAll(
        "button,input,select,textarea,a,[tabindex]:not([tabindex='-1'])",
      ),
    ].filter((element) => !element.disabled);

    if (!elements.length) return;

    const first = elements[0];
    const last = elements[elements.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    if (activeId) {
      requestAnimationFrame(() => {
        closeRef.current?.focus();
      });
    }
  }, [activeId]);

  return (
    <section className="cms-page-locked gap-2 sm:gap-2.5">
      {/* HEADER */}
      <header className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="cms-page-title">Due Register</h1>
            <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 tabular-nums dark:border-blue-800/80 dark:bg-blue-950/60 dark:text-blue-300">
              {pagination.totalRecords} records
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track current, previous and cumulative outstanding dues for{" "}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {monthLabel(month)}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="month"]');
              try {
                input?.showPicker?.();
              } catch {
                input?.focus?.();
              }
            }}
            className="relative"
          >
            <Calendar
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            />
            <input
              type="month"
              aria-label="Month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-8 cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[color-scheme:dark]"
            />
          </div>

          <ExportExcelButton type="due" />
        </div>
      </header>

      {/* DENSE SUMMARY STRIP */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:grid-cols-4">
        <div className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-2.5 py-1.5 shadow-xs dark:border-blue-900/60 dark:bg-blue-950/30">
          <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
            <span className="truncate font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Cumulative due
            </span>
            <span className="shrink-0 font-medium text-blue-600/80 dark:text-blue-300/80">
              This page
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm sm:text-[15px] font-bold leading-snug tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {loading ? "—" : inr(pageCumulativeTotal)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
            <span className="inline-flex items-center gap-1 truncate font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              Current month
            </span>
            <span className="shrink-0 font-medium text-slate-400 tabular-nums dark:text-slate-500">
              {pagination.pageSize}/pg
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm sm:text-[15px] font-bold leading-snug tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {loading ? "—" : inr(pageCurrentTotal)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
            <span className="inline-flex items-center gap-1 truncate font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              Previous dues
            </span>
            <span className="shrink-0 truncate font-medium text-slate-400 dark:text-slate-500">
              Prior
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm sm:text-[15px] font-bold leading-snug tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {loading ? "—" : inr(pagePreviousTotal)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-1 text-[10px] leading-tight">
            <span className="inline-flex items-center gap-1 truncate font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              Total records
            </span>
            <span className="shrink-0 font-medium text-slate-400 dark:text-slate-500">
              Filtered
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm sm:text-[15px] font-bold leading-snug tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {loading ? "—" : pagination.totalRecords}
          </p>
        </div>
      </div>

      {/* UNIFIED TABLE CARD */}
      <div className="flex min-h-0 flex-initial flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* TOOLBAR: Search, Account Type Tabs, Refresh/Resync */}
        <div className="shrink-0 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative w-full sm:w-72" role="search">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              />
              <input
                id="dt-search-input"
                ref={searchRef}
                type="text"
                inputMode="search"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search customer, company or phone (/)"
                aria-label="Search due register"
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
              />
              {searching && (
                <span
                  aria-hidden="true"
                  className="absolute right-7 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-600 dark:border-t-blue-400"
                />
              )}
              {query && (
                <button
                  type="button"
                  onClick={resetSearch}
                  aria-label="Clear search"
                  title="Clear (Esc)"
                  className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Account Type Tabs */}
            <div
              role="tablist"
              aria-label="Account type"
              className="flex h-8 shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-700 dark:bg-slate-800/70"
            >
              {[
                ["ALL", "All accounts"],
                ["USER", "Customers"],
                ["CORPORATE", "Corporate"],
              ].map(([value, label]) => {
                const active = type === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setType(value)}
                    className={`h-6.5 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-all whitespace-nowrap ${
                      active
                        ? "bg-white text-blue-600 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-blue-400 dark:ring-slate-700"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {search && !loading && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {pagination.totalRecords}{" "}
                {pagination.totalRecords === 1 ? "result" : "results"}
              </span>
            )}

            {/* Refresh / Resync */}
            <div className="ml-auto shrink-0">
              <SplitButton
                variant="outline"
                disabled={syncing}
                onClick={handleRefresh}
                className="h-8 text-xs"
                menuContent={
                  <SplitButtonItem onClick={handleResync} disabled={loading}>
                    <div className="flex w-full items-center gap-2 text-xs">
                      <RotateCcw
                        size={14}
                        className={syncing ? "animate-spin" : ""}
                      />
                      <span>{syncing ? "Resyncing..." : "Resync"}</span>
                    </div>
                  </SplitButtonItem>
                }
              >
                <div className="flex items-center justify-center gap-1.5 whitespace-nowrap px-1 text-xs">
                  <RefreshCw
                    size={13}
                    className={loading ? "animate-spin" : ""}
                  />
                  <span>{loading ? "Refreshing..." : "Refresh"}</span>
                </div>
              </SplitButton>
            </div>
          </div>

          {/* Bulk actions */}
          {selected.size > 0 && (
            <div
              role="region"
              aria-label="Bulk actions"
              className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white dark:bg-slate-800"
            >
              <span>
                <b>{selected.size}</b> selected · {inr(selectedTotal)} due
              </span>
              <div className="flex items-center gap-1.5">
                {onSendReminder && (
                  <button
                    type="button"
                    onClick={() =>
                      handleReminder(
                        selectedRows.filter((row) => row.currentDue > 0),
                      )
                    }
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-blue-600 px-2.5 font-medium text-white hover:bg-blue-700"
                  >
                    <Send size={12} />
                    Send reminders
                  </button>
                )}
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2.5 font-medium text-white hover:bg-white/20"
                >
                  <Download size={12} />
                  Export selected
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="inline-flex h-7 cursor-pointer items-center rounded-md px-2 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>

        {/* DATA TABLE */}
        {!loading && error ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
            <strong className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Couldn&apos;t load due register
            </strong>
            <p className="text-xs text-slate-500 dark:text-slate-400">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="mt-1 inline-flex h-8 cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Try again
            </button>
          </div>
        ) : (
          <DataTable
            fillHeight
            stickyHeader
            density="compact"
            bordered={false}
            minWidth="min-w-[820px]"
            scrollClassName={normalizedRows.length >= 5 ? "lg:min-h-[220px]" : ""}
            className="rounded-none border-0 shadow-none"
            mobileBreakpoint="md"
            mobileView={
              loading ? (
                <div className="space-y-2 p-3">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div
                      key={i}
                      className="h-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : normalizedRows.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-10 text-center">
                  <Inbox size={26} className="text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    No due-register records
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    No records for {monthLabel(month)}
                    {search ? ` matching "${search}"` : ""}.
                  </p>
                </div>
              ) : (
                normalizedRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={(event) => openDrawer(row, event.currentTarget)}
                    className="block w-full cursor-pointer p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                            row.accountType === "CORPORATE"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          }`}
                        >
                          {getInitials(row.displayName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {row.displayName}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {row.displayId}
                          </p>
                        </div>
                      </div>
                      <TypeBadge type={row.accountType} />
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500">
                          Current
                        </p>
                        <p className="font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {inr(row.currentDue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500">
                          Previous
                        </p>
                        <p className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
                          {inr(row.previousDue)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 dark:text-slate-500">
                          Cumulative
                        </p>
                        <p className="font-bold text-blue-600 tabular-nums dark:text-blue-400">
                          {inr(row.cumulativeDue)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              )
            }
            footer={
              pagination.totalRecords > 0 ? (
                <TablePagination
                  page={pagination.currentPage || page}
                  totalPages={Math.max(1, pagination.totalPages || 1)}
                  totalItems={pagination.totalRecords}
                  pageSize={limit}
                  pageSizeOptions={[10, 25, 50, 100]}
                  hasPrevPage={pagination.hasPrevPage}
                  hasNextPage={pagination.hasNextPage}
                  loading={loading}
                  itemLabel="records"
                  onPageChange={(nextPage) => setPage(nextPage)}
                  onPageSizeChange={(nextLimit) => setLimit(nextLimit)}
                />
              ) : null
            }
          >
            <TableHeader>
              <TableRow noHover>
                <TableHead>
                  <SortButton
                    field="createdAt"
                    label="Account"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={setSort}
                  />
                </TableHead>
                <TableHead>Type</TableHead>
                <TableHead>
                  <SortButton
                    field="month"
                    label="Month"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={setSort}
                  />
                </TableHead>
                <TableHead align="right">
                  <SortButton
                    field="dueAmount"
                    label="Current due"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={setSort}
                    align="right"
                  />
                </TableHead>
                <TableHead align="right">Previous due</TableHead>
                <TableHead align="right">Cumulative due</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableSkeletonRows cols={7} rows={6} />
              ) : normalizedRows.length === 0 ? (
                <TableRow noHover>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <div className="mx-auto flex flex-col items-center gap-1.5">
                      <Inbox
                        size={28}
                        className="text-slate-300 dark:text-slate-600"
                      />
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        No due-register records
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        No records were found for {monthLabel(month)}
                        {search ? ` matching "${search}"` : ""}.
                      </p>
                      {search && (
                        <button
                          type="button"
                          onClick={resetSearch}
                          className="mt-1 inline-flex h-8 cursor-pointer items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                normalizedRows.map((row) => {
                  const isSelected = selected.has(row.id);

                  return (
                    <TableRow
                      key={row.id}
                      clickable
                      selected={isSelected}
                      tabIndex={0}
                      onClick={(event) => openDrawer(row, event.currentTarget)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          event.target === event.currentTarget
                        ) {
                          openDrawer(row, event.currentTarget);
                        }
                      }}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${
                              row.accountType === "CORPORATE"
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                            }`}
                          >
                            {getInitials(row.displayName)}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate font-medium text-slate-900 dark:text-slate-100">
                              {row.displayName}
                            </p>
                            <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                              {row.displayId}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <TypeBadge type={row.accountType} />
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {monthLabel(row.month)}
                      </TableCell>

                      <TableCell align="right">
                        <AmountCell
                          value={row.currentDue}
                          max={maxCurrentDue}
                        />
                      </TableCell>

                      <TableCell align="right" numeric>
                        {inr(row.previousDue)}
                      </TableCell>

                      <TableCell align="right" numeric>
                        <strong className="font-semibold text-blue-600 dark:text-blue-400">
                          {inr(row.cumulativeDue)}
                        </strong>
                      </TableCell>

                      <TableCell muted className="whitespace-nowrap text-xs">
                        {formatDate(row.updatedAt || row.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </DataTable>
        )}
      </div>

      {/* DETAIL MODAL */}
      {activeRow && (
        <div
          onClick={closeDrawer}
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs dark:bg-black/70"
        >
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dt-drawer-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={trapDrawerTab}
            className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          >
            {/* Modal header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold ${
                    activeRow.accountType === "CORPORATE"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {getInitials(activeRow.displayName)}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {activeRow.accountType === "CORPORATE"
                      ? "Corporate account"
                      : "Customer account"}
                  </p>
                  <h3
                    id="dt-drawer-title"
                    title={activeRow.displayName}
                    className="truncate text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {activeRow.displayName}
                  </h3>
                  <p
                    title={activeRow.displayId}
                    className="truncate text-xs text-slate-500 dark:text-slate-400"
                  >
                    {activeRow.displayId}
                  </p>
                </div>
              </div>

              <button
                ref={closeRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close details"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal body */}
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Register month
                </span>
                <strong className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {monthLabel(activeRow.month)}
                </strong>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Current month due
                </p>
                <p
                  className={`mt-1 text-2xl font-bold tabular-nums ${
                    activeRow.currentDue > 0
                      ? "text-slate-900 dark:text-slate-100"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {inr(activeRow.currentDue)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Previous due
                  </span>
                  <strong className="mt-0.5 block text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {inr(activeRow.previousDue)}
                  </strong>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 dark:border-blue-900/60 dark:bg-blue-950/30">
                  <span className="text-xs text-blue-700 dark:text-blue-300">
                    Cumulative due
                  </span>
                  <strong className="mt-0.5 block text-base font-bold tabular-nums text-blue-700 dark:text-blue-300">
                    {inr(activeRow.cumulativeDue)}
                  </strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Account information
                </h4>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between px-3.5 py-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Account type
                    </span>
                    <TypeBadge type={activeRow.accountType} />
                  </div>
                  {activeRow.userId && (
                    <>
                      <div className="flex items-center justify-between px-3.5 py-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          Customer
                        </span>
                        <b className="font-semibold text-slate-800 dark:text-slate-200">
                          {activeRow.user?.customer_name}
                        </b>
                      </div>
                      <div className="flex items-center justify-between px-3.5 py-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          Phone
                        </span>
                        <b className="font-semibold text-slate-800 dark:text-slate-200">
                          {activeRow.user?.phone_num}
                        </b>
                      </div>
                    </>
                  )}
                  {activeRow.corpoAccId && (
                    <>
                      <div className="flex items-center justify-between px-3.5 py-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          Company
                        </span>
                        <b className="font-semibold text-slate-800 dark:text-slate-200">
                          {activeRow.corpAcc?.businessName}
                        </b>
                      </div>
                      <div className="flex items-center justify-between px-3.5 py-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          Contact
                        </span>
                        <b className="font-semibold text-slate-800 dark:text-slate-200">
                          {activeRow.corpAcc?.contactNo}
                        </b>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Breakdown
                </h4>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Current month
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                          {monthLabel(activeRow.month)}
                        </p>
                      </div>
                    </div>
                    <b className="font-semibold tabular-nums">
                      {inr(activeRow.currentDue)}
                    </b>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Previous dues
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                          Before {monthLabel(activeRow.month)}
                        </p>
                      </div>
                    </div>
                    <b className="font-semibold tabular-nums">
                      {inr(activeRow.previousDue)}
                    </b>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Cumulative
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500">
                          Total outstanding
                        </p>
                      </div>
                    </div>
                    <b className="font-bold text-blue-600 tabular-nums dark:text-blue-400">
                      {inr(activeRow.cumulativeDue)}
                    </b>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Record information
                </h4>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between px-3.5 py-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Created
                    </span>
                    <b className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDate(activeRow.createdAt)}
                    </b>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      Updated
                    </span>
                    <b className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDate(activeRow.updatedAt)}
                    </b>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal footer */}
            {(onRecordPayment || onSendReminder || onOpenAccount) && (
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                {onRecordPayment && (
                  <button
                    type="button"
                    disabled={activeRow.currentDue <= 0}
                    onClick={() => handleRecordPayment(activeRow)}
                    className="h-8 cursor-pointer rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Record payment
                  </button>
                )}

                {onSendReminder && (
                  <button
                    type="button"
                    disabled={activeRow.currentDue <= 0}
                    onClick={() => handleReminder([activeRow])}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Send size={13} />
                    Send reminder
                  </button>
                )}

                {onOpenAccount && (
                  <button
                    type="button"
                    onClick={() => handleOpenAccount(activeRow)}
                    className="h-8 cursor-pointer rounded-lg px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    Open account
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-[10050] max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg px-4 py-2 text-xs font-medium shadow-lg ${
            toast.tone === "error"
              ? "bg-red-600 text-white"
              : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
          }`}
        >
          {toast.message}
        </div>
      )}
    </section>
  );
}
