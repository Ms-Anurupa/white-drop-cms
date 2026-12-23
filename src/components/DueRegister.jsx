import useDueRegisterStore from "@/zustand/Store/dueRegisterStore";
import { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, RotateCcw, ClipboardList } from "lucide-react";
import ExportExcelButton from "./ExportExcelButton";
import { SplitButton, SplitButtonItem } from "./SplitButton";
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

const ICONS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),

  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </>
  ),

  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),

  close: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  ),

  left: <path d="m15 18-6-6 6-6" />,

  right: <path d="m9 18 6-6-6-6" />,

  up: <path d="m6 15 6-6 6 6" />,

  down: <path d="m6 9 6 6 6-6" />,

  sort: (
    <>
      <path d="m8 10 4-4 4 4" />
      <path d="m8 14 4 4 4-4" />
    </>
  ),

  send: (
    <>
      <path d="M21 3 10 14" />
      <path d="M21 3 14 21l-4-7-7-4z" />
    </>
  ),
};

const Icon = ({ name, size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {ICONS[name]}
  </svg>
);

const SortButton = ({ field, label, sortBy, sortOrder, onSort }) => {
  const active = sortBy === field;

  return (
    <button
      type="button"
      className={`inline-flex h-full items-center gap-1.5 bg-transparent p-0 font-semibold text-inherit hover:text-slate-900 dark:hover:text-white ${active ? "text-teal-700 dark:text-teal-300" : ""}`}
      onClick={() => onSort(field)}
    >
      <span>{label}</span>

      <Icon
        name={active ? (sortOrder === "asc" ? "up" : "down") : "sort"}
        size={13}
      />
    </button>
  );
};

const TypeBadge = ({ type }) => {
  if (type === "USER") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
        Customer
      </span>
    );
  }

  if (type === "CORPORATE") {
    return (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        Corporate
      </span>
    );
  }

  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
      —
    </span>
  );
};

const AmountCell = ({ value, max }) => {
  const amount = Number(value) || 0;

  const ratio = max > 0 ? Math.min(1, Math.max(0, amount / max)) : 0;

  const level =
    amount <= 0 ? "zero" : ratio > 0.66 ? "high" : ratio > 0.33 ? "mid" : "low";

  return (
    <div className="flex min-w-[130px] flex-col items-end gap-1">
      <strong className={amount <= 0 ? "text-emerald-600" : ""}>
        {inr(amount)}
      </strong>

      <span className="h-1 w-full max-w-[130px] overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
        <i
          className={`${level === "high" ? "bg-red-500" : level === "mid" ? "bg-amber-500" : "bg-teal-600"} block h-full rounded transition-all`}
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
  theme = "auto",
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
    setLimit,
    setSort,

    nextPage,
    previousPage,
  } = useDueRegisterStore();

  const { month, type, search, page, limit, sortBy, sortOrder } = filters;

  const [query, setQuery] = useState(search || "");
  const [selected, setSelected] = useState(() => new Set());
  const [activeId, setActiveId] = useState(null);
  const [density, setDensity] = useState("comfortable");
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

  const allOnPage =
    normalizedRows.length > 0 &&
    normalizedRows.every((row) => selected.has(row.id));

  // True while the user's typing hasn't been sent to the server yet (debounce) or is loading
  const searching = query.trim() !== (search || "") || (loading && !!search);

  const notify = (message, tone = "ok") => {
    setToast({
      message,
      tone,
    });
  };

  /*
   * Initial API call
   */
  useEffect(() => {
    fetchDueRegister();
  }, []);

  /*
   * Debounced search
   */
  useEffect(() => {
    const currentSearch = search || "";

    if (query === currentSearch) {
      return;
    }

    const timer = setTimeout(() => {
      setSearch(query.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [query, search, setSearch]);

  /*
   * Fetch whenever server-side filters change.
   *
   * The initial request is handled separately above.
   */
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDueRegister();
    }, 0);

    return () => clearTimeout(timer);
  }, [month, type, search, page, limit, sortBy, sortOrder]);

  /*
   * Clear selected rows whenever server-side page/filter changes.
   */
  useEffect(() => {
    setSelected(new Set());
    setActiveId(null);
  }, [month, type, search, page, limit, sortBy, sortOrder]);

  /*
   * Keep local search synchronized with store.
   */
  useEffect(() => {
    setQuery(search || "");
  }, [search]);

  /*
   * Toast auto-hide
   */
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 3200);

    return () => clearTimeout(timer);
  }, [toast]);

  /*
   * Keyboard shortcuts
   */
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
  }, [activeId]);

  const handleTypeChange = (value) => {
    setType(value);
  };

  const handleMonthChange = (event) => {
    setMonth(event.target.value);
  };

  const handleSort = (field) => {
    setSort(field);
  };

  const handleLimitChange = (event) => {
    setLimit(Number(event.target.value));
  };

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

  const toggleRow = (id) => {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const togglePage = () => {
    setSelected((current) => {
      const next = new Set(current);

      if (allOnPage) {
        normalizedRows.forEach((row) => {
          next.delete(row.id);
        });
      } else {
        normalizedRows.forEach((row) => {
          next.add(row.id);
        });
      }

      return next;
    });
  };

  const clearSelection = () => {
    setSelected(new Set());
  };

  const openDrawer = (row, element) => {
    lastFocusRef.current = element;
    setActiveId(row.id);
  };

  const closeDrawer = () => {
    setActiveId(null);

    requestAnimationFrame(() => {
      lastFocusRef.current?.focus?.();
    });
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

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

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

    // Enter applies the search immediately without waiting for the debounce
    if (event.key === "Enter") {
      event.preventDefault();
      setSearch(query.trim());
    }
  };

  const trapDrawerTab = (event) => {
    if (event.key !== "Tab" || !drawerRef.current) {
      return;
    }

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

  const currentStart =
    pagination.totalRecords === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.pageSize + 1;

  const currentEnd =
    pagination.totalRecords === 0
      ? 0
      : Math.min(
          pagination.currentPage * pagination.pageSize,
          pagination.totalRecords,
        );

  return (
    <section
      className={`cms-page-locked flex min-h-0 w-full flex-col gap-2.5 bg-slate-50 text-sm text-slate-900 dark:bg-slate-950 dark:text-slate-100 ${theme === "dark" ? "dark" : ""}`}
    >
      {/* HEADER — aligned with Sales layout */}
      <header className="flex shrink-0 flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-2"
          title="Track and monitor customer and corporate outstanding dues."
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
            <ClipboardList size={16} />
          </div>
          <h1 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Due Register
          </h1>
        </div>

        <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4 xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
          <div
            title="Cumulative due on the currently loaded page"
            className="py-2 min-w-0 rounded-lg border border-teal-200 bg-teal-50/70 px-2 py-1 dark:border-teal-800/70 dark:bg-teal-950/40"
          >
            <p className="py-2 truncate text-[10px] font-medium leading-3 text-teal-700 dark:text-teal-300">
              Cumulative due
            </p>
            <p className="truncate text-[13px] font-bold leading-4 tabular-nums text-teal-800 dark:text-teal-200">
              {loading ? "..." : inr(pageCumulativeTotal)}
            </p>
          </div>
          <div className="py-2 min-w-0 rounded-lg border border-slate-200/80 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900">
            <p className="py-2 truncate text-[10px] font-medium leading-3 text-slate-500 dark:text-slate-400">
              Current month due
            </p>
            <p className="truncate text-[13px] font-bold leading-4 tabular-nums text-slate-900 dark:text-slate-100">
              {loading ? "..." : inr(pageCurrentTotal)}
            </p>
          </div>
          <div className="py-2 min-w-0 rounded-lg border border-slate-200/80 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900">
            <p className="py-2 truncate text-[10px] font-medium leading-3 text-slate-500 dark:text-slate-400">
              Previous due
            </p>
            <p className="truncate text-[13px] font-bold leading-4 tabular-nums text-slate-900 dark:text-slate-100">
              {loading ? "..." : inr(pagePreviousTotal)}
            </p>
          </div>
          <div className="py-2 min-w-0 rounded-lg border border-slate-200/80 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900">
            <p className="py-2 truncate text-[10px] font-medium leading-3 text-slate-500 dark:text-slate-400">
              Total records
            </p>
            <p className="truncate text-[13px] font-bold leading-4 tabular-nums text-slate-900 dark:text-slate-100">
              {loading ? "..." : pagination.totalRecords}
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <label className="relative">
            <span className="sr-only">Register month</span>
            <input
              type="month"
              value={month}
              onChange={handleMonthChange}
              onClick={(event) => {
                try {
                  event.currentTarget.showPicker?.();
                } catch {
                  event.currentTarget.focus?.();
                }
              }}
              className="h-8 w-[142px] cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-500/20"
            />
          </label>
          <ExportExcelButton type="due" />
        </div>
      </header>

      {/* FILTER ROW — same compact toolbar pattern as Sales */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[180px] flex-1">
          <label
            htmlFor="dt-search-input"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          >
            <Icon name="search" size={14} />
          </label>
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
            placeholder="Search customer, company or phone..."
            aria-label="Search due register"
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-500/20"
          />
          {searching && (
            <span
              className="absolute right-8 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600 dark:border-slate-700"
              aria-hidden="true"
            />
          )}
          {query && (
            <button
              type="button"
              onClick={resetSearch}
              aria-label="Clear search"
              title="Clear search"
              className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Icon name="close" size={13} />
            </button>
          )}
        </div>

        <div
          className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800"
          role="tablist"
          aria-label="Account type"
        >
          {[
            ["ALL", "All"],
            ["USER", "Customers"],
            ["CORPORATE", "Corporate"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={type === value}
              onClick={() => handleTypeChange(value)}
              className={
                type === value
                  ? "h-7 rounded-md bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-700 dark:text-white"
                  : "h-7 rounded-md px-2.5 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }
            >
              {label}
            </button>
          ))}
        </div>

        <label className="relative">
          <span className="sr-only">Rows per page</span>
          <select
            value={limit}
            onChange={handleLimitChange}
            className="h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-500/20"
          >
            {[10, 25, 50, 100].map((value) => (
              <option key={value} value={value}>
                {value} / page
              </option>
            ))}
          </select>
        </label>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 max-sm:ml-0">
          <SplitButton
            className="shrink-0"
            variant="outline"
            disabled={syncing}
            onClick={handleRefresh}
            menuContent={
              <SplitButtonItem onClick={handleResync} disabled={loading}>
                <div className="flex w-full items-center gap-2">
                  <RotateCcw
                    size={14}
                    className={syncing ? "animate-spin" : ""}
                  />
                  <span>{syncing ? "Resyncing..." : "Resync"}</span>
                </div>
              </SplitButtonItem>
            }
          >
            <div className="flex min-w-[82px] items-center justify-center gap-2 whitespace-nowrap text-xs">
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              <span>{loading ? "Refreshing..." : "Refresh"}</span>
            </div>
          </SplitButton>
        </div>

        {search && !loading && (
          <p className="w-full px-1 text-[11px] text-slate-400">
            {pagination.totalRecords}{" "}
            {pagination.totalRecords === 1 ? "result" : "results"} for "{search}
            "
          </p>
        )}
      </div>

      {/* BULK ACTIONS */}
      {selected.size > 0 && (
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-2 text-white dark:bg-slate-800 [&>div]:flex [&>div]:flex-wrap [&>div]:gap-1.5 [&>div>button]:border-white/30 [&>div>button]:bg-transparent [&>div>button]:text-white [&>div>button:hover]:border-white/50 [&>div>button:hover]:bg-white/10 [&>div>button]:dark:bg-transparent"
          role="region"
          aria-label="Bulk actions"
        >
          <span>
            <b>{selected.size}</b> selected · {inr(selectedTotal)} due
          </span>

          <div>
            {onSendReminder && (
              <button
                type="button"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 h-8 rounded-lg px-2.5"
                onClick={() =>
                  handleReminder(
                    selectedRows.filter((row) => row.currentDue > 0),
                  )
                }
              >
                <Icon name="send" size={14} />
                Send reminders
              </button>
            )}

            <button
              type="button"
              className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 h-8 rounded-lg px-2.5"
              onClick={exportCsv}
            >
              <Icon name="download" size={14} />
              Export selected
            </button>

            <button
              type="button"
              className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 h-8 rounded-lg px-2.5 border-transparent bg-transparent text-slate-500 hover:border-transparent hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              onClick={clearSelection}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="min-h-0 w-full flex-1 overflow-auto">
          <table className="w-full border-separate border-spacing-0 text-left [&_th]:sticky [&_th]:top-0 [&_th]:z-[2] [&_th]:h-10 [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:text-[11px] [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-slate-500 [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_td]:text-[13px] [&_tbody_tr:not(.animate-pulse)]:cursor-pointer [&_tbody_tr:not(.animate-pulse):hover]:bg-slate-50 dark:[&_th]:border-slate-700 dark:[&_th]:bg-slate-800 dark:[&_th]:text-slate-400 dark:[&_td]:border-slate-800 dark:[&_tbody_tr:not(.animate-pulse):hover]:bg-slate-800">
            <thead>
              <tr>
                {/* <th className="w-11 pr-0">
                  <input
                    type="checkbox"
                    checked={allOnPage}
                    ref={(element) => {
                      if (element) {
                        element.indeterminate = someOnPage && !allOnPage;
                      }
                    }}
                    onChange={togglePage}
                    disabled={loading || normalizedRows.length === 0}
                    aria-label="Select all"
                  />
                </th> */}

                <th>
                  <SortButton
                    field="createdAt"
                    label="Account"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                  />
                </th>

                <th>Type</th>

                <th>
                  <SortButton
                    field="month"
                    label="Month"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                  />
                </th>

                <th className="text-right">
                  <SortButton
                    field="dueAmount"
                    label="Current due"
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                  />
                </th>

                <th className="text-right max-[700px]:hidden">Previous due</th>

                <th className="text-right">Cumulative due</th>

                <th className="max-[1050px]:hidden">Updated</th>
              </tr>
            </thead>

            <tbody>
              {loading &&
                Array.from({ length: 7 }, (_, index) => (
                  <tr key={`loading-${index}`} className="animate-pulse">
                    <td colSpan={8}>
                      <span />
                    </td>
                  </tr>
                ))}

              {!loading &&
                !error &&
                normalizedRows.map((row) => {
                  const isSelected = selected.has(row.id);

                  return (
                    <tr
                      key={row.id}
                      className={
                        isSelected ? "bg-teal-50 dark:bg-teal-950/40" : ""
                      }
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
                      {/* <td
                        className="w-11 pr-0"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(row.id)}
                          aria-label={`Select ${row.displayName}`}
                        />
                      </td> */}

                      <td>
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-xs font-bold tracking-wide ${row.accountType === "USER" ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"}`}
                          >
                            {getInitials(row.displayName)}
                          </span>

                          <div className="flex min-w-[150px] flex-col">
                            <strong className="font-semibold">
                              {row.displayName}
                            </strong>

                            <small className="mt-px text-xs text-slate-500 dark:text-slate-400">
                              {row.displayId}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <TypeBadge type={row.accountType} />
                      </td>

                      <td>
                        <span className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                          {monthLabel(row.month)}
                        </span>
                      </td>

                      <td className="text-right">
                        <AmountCell
                          value={row.currentDue}
                          max={maxCurrentDue}
                        />
                      </td>

                      <td className="text-right max-[700px]:hidden">
                        <span className="text-slate-500 dark:text-slate-400">
                          {inr(row.previousDue)}
                        </span>
                      </td>

                      <td className="text-right">
                        <strong className="text-sm">
                          {inr(row.cumulativeDue)}
                        </strong>
                      </td>

                      <td className="max-[1050px]:hidden">
                        <span className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(row.updatedAt || row.createdAt)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {!loading && error && (
            <div className="grid justify-items-center gap-2 px-4 py-14 text-center">
              <strong>Couldn't load due register</strong>

              <p>{error}</p>

              <button
                type="button"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                onClick={handleRefresh}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && normalizedRows.length === 0 && (
            <div className="grid justify-items-center gap-2 px-4 py-14 text-center">
              <strong>No due-register records</strong>

              <p>
                No records were found for {monthLabel(month)}
                {search ? ` matching "${search}"` : ""}.
              </p>

              {search && (
                <button
                  type="button"
                  className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  onClick={resetSearch}
                >
                  Clear search
                </button>
              )}
            </div>
          )}
        </div>

        {/* PAGINATION */}
        {!loading && !error && pagination.totalRecords > 0 && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 max-md:flex-col max-md:items-start">
            <span>
              Showing{" "}
              <b>
                {currentStart}–{currentEnd}
              </b>{" "}
              of <b>{pagination.totalRecords}</b> records
            </span>

            <div className="flex items-center gap-2 max-md:w-full max-md:justify-between">
              <button
                type="button"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 h-8 rounded-lg px-2.5 w-[38px] px-0"
                onClick={previousPage}
                disabled={!pagination.hasPrevPage || loading}
                aria-label="Previous page"
              >
                <Icon name="left" />
              </button>

              <span className="min-w-[105px] text-center text-xs">
                Page <b>{pagination.currentPage}</b> of{" "}
                <b>{pagination.totalPages}</b>
              </span>

              <button
                type="button"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 h-8 rounded-lg px-2.5 w-[38px] px-0"
                onClick={nextPage}
                disabled={!pagination.hasNextPage || loading}
                aria-label="Next page"
              >
                <Icon name="right" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DETAIL DRAWER */}
      {activeRow && (
        <>
          <div
            onClick={closeDrawer}
            className="fixed inset-0 z-[1000000] bg-slate-950/60 backdrop-blur-sm"
          />

          <aside
            className="fixed left-1/2 top-1/2 z-[1000001] flex h-[min(760px,calc(100vh-32px))] w-[min(620px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dt-drawer-title"
            ref={drawerRef}
            onKeyDown={trapDrawerTab}
          >
            <div className="flex min-h-[72px] flex-none items-center justify-between gap-3 border-b border-slate-200 px-[18px] py-3 dark:border-slate-700">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${activeRow.accountType === "USER" ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"}`}
                >
                  {getInitials(activeRow.displayName)}
                </span>

                <div className="flex min-w-0 flex-1 flex-col leading-[1.15]">
                  <span className="mb-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 dark:text-slate-400">
                    {activeRow.accountType === "CORPORATE"
                      ? "Corporate account"
                      : "Customer account"}
                  </span>

                  <h3
                    id="dt-drawer-title"
                    title={activeRow.displayName}
                    className="m-0 max-w-full truncate text-lg font-semibold"
                  >
                    {activeRow.displayName}
                  </h3>

                  <small
                    title={activeRow.displayId}
                    className="max-w-full truncate text-xs text-slate-500 dark:text-slate-400"
                  >
                    {activeRow.displayId}
                  </small>
                </div>
              </div>

              <button
                ref={closeRef}
                type="button"
                className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 w-[38px] px-0 h-8 rounded-lg px-2.5"
                onClick={closeDrawer}
                aria-label="Close details"
              >
                <Icon name="close" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto px-[18px] py-3.5">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 dark:text-slate-400">
                  Register month
                </span>

                <strong>{monthLabel(activeRow.month)}</strong>
              </div>

              <div className="flex flex-col gap-1.5 py-3">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] text-slate-500 dark:text-slate-400">
                  Current month due
                </span>

                <strong
                  className={activeRow.currentDue > 0 ? "" : "text-emerald-600"}
                >
                  {inr(activeRow.currentDue)}
                </strong>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800">
                  <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    Previous due
                  </span>

                  <strong>{inr(activeRow.previousDue)}</strong>
                </div>

                <div className="rounded-xl border border-teal-300 bg-teal-50 px-3 py-2.5 dark:border-teal-800 dark:bg-teal-950/40">
                  <span className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                    Cumulative due
                  </span>

                  <strong>{inr(activeRow.cumulativeDue)}</strong>
                </div>
              </div>

              <div className="mt-3">
                <h4 className="mb-1.5 text-[12.5px] font-semibold">
                  Account information
                </h4>

                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <span>Account type</span>

                    <TypeBadge type={activeRow.accountType} />
                  </div>

                  {activeRow.userId && (
                    <>
                      <div>
                        <span>Customer</span>

                        <b>{activeRow.user?.customer_name}</b>
                      </div>

                      <div>
                        <span>Phone</span>

                        <b>{activeRow.user?.phone_num}</b>
                      </div>
                    </>
                  )}

                  {activeRow.corpoAccId && (
                    <>
                      <div>
                        <span>Company</span>

                        <b>{activeRow.corpAcc?.businessName}</b>
                      </div>

                      <div>
                        <span>Contact</span>

                        <b>{activeRow.corpAcc?.contactNo}</b>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <h4 className="mb-1.5 text-[12.5px] font-semibold">
                  Breakdown
                </h4>

                <div className="flex flex-col">
                  <div>
                    <span className="mt-1 h-[9px] w-[9px] rounded-full bg-teal-600" />

                    <div>
                      <strong>Current month</strong>

                      <small>{monthLabel(activeRow.month)}</small>
                    </div>

                    <b>{inr(activeRow.currentDue)}</b>
                  </div>

                  <div>
                    <span className="mt-1 h-[9px] w-[9px] rounded-full bg-amber-500" />

                    <div>
                      <strong>Previous dues</strong>

                      <small>Before {monthLabel(activeRow.month)}</small>
                    </div>

                    <b>{inr(activeRow.previousDue)}</b>
                  </div>

                  <div>
                    <span className="mt-1 h-[9px] w-[9px] rounded-full bg-emerald-500" />

                    <div>
                      <strong>Cumulative</strong>

                      <small>Total outstanding</small>
                    </div>

                    <b>{inr(activeRow.cumulativeDue)}</b>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <h4 className="mb-1.5 text-[12.5px] font-semibold">
                  Record information
                </h4>

                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                  <div>
                    <span>Created</span>
                    <b>{formatDate(activeRow.createdAt)}</b>
                  </div>

                  <div>
                    <span>Updated</span>
                    <b>{formatDate(activeRow.updatedAt)}</b>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-none flex-wrap gap-2 border-t border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
              {onRecordPayment && (
                <button
                  type="button"
                  className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 border-teal-700 bg-teal-700 font-semibold text-white hover:brightness-110 dark:border-teal-400 dark:bg-teal-400 dark:text-teal-950"
                  disabled={activeRow.currentDue <= 0}
                  onClick={() => handleRecordPayment(activeRow)}
                >
                  Record payment
                </button>
              )}

              {onSendReminder && (
                <button
                  type="button"
                  className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  disabled={activeRow.currentDue <= 0}
                  onClick={() => handleReminder([activeRow])}
                >
                  <Icon name="send" size={14} />
                  Send reminder
                </button>
              )}

              {onOpenAccount && (
                <button
                  type="button"
                  className="inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-slate-200 bg-white px-3.5 text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 border-transparent bg-transparent text-slate-500 hover:border-transparent hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  onClick={() => handleOpenAccount(activeRow)}
                >
                  Open account
                </button>
              )}
            </div>
          </aside>
        </>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 z-[60] max-w-[calc(100vw-32px)] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-white shadow-2xl ${toast.tone === "error" ? "bg-red-700" : ""}`}
          role="status"
        >
          {toast.message}
        </div>
      )}
    </section>
  );
}
