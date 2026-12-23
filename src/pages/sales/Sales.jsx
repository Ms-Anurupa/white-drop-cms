import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Filter,
  CalendarDays,
  Eye,
  TrendingUp,
  ShoppingBag,
  Building2,
  Store,
  ClipboardList,
  RefreshCw,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Clock3,
  Phone,
} from "lucide-react";
import salesJobStore from "@/zustand/Store/salesJobStore";
import ExportExcelButton from "@/components/ExportExcelButton";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableEmptyRow,
} from "@/components/ui/DataTable";
import TablePagination from "@/components/ui/TablePagination";

const TYPE_META = {
  CORPORATE: {
    icon: Building2,
    badge:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    accent: "#2563EB",
    avatar: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  RETAIL: {
    icon: Store,
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    accent: "#059669",
    avatar:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  ADHOC: {
    icon: ClipboardList,
    badge:
      "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
    accent: "#EA580C",
    avatar:
      "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300",
  },
  SUBSCRIPTION: {
    icon: RefreshCw,
    badge:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
    accent: "#7C3AED",
    avatar:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  },
};

const DEFAULT_META = {
  icon: ShoppingBag,
  badge:
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  accent: "#94A3B8",
  avatar: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const DATE_FILTERS = [
  { value: "ALL", label: "All Dates" },
  { value: "TODAY", label: "Today" },
  { value: "YESTERDAY", label: "Yesterday" },
  { value: "THIS_WEEK", label: "This Week" },
  { value: "THIS_MONTH", label: "This Month" },
];

const SALE_TYPES = [
  { value: "ALL", label: "All Sale Types" },
  { value: "RETAIL", label: "Retail" },
  { value: "CORPORATE", label: "Corporate" },
  { value: "ADHOC", label: "Adhoc" },
  { value: "SUBSCRIPTION", label: "Subscription" },
];

const CONTROL =
  "h-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-500/20";

const typeMeta = (type) => TYPE_META[type] ?? DEFAULT_META;

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (date) => {
  if (!date) return "Not available";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not available";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getInitials = (name) => {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const displayValue = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return (
      <span className="text-slate-300 dark:text-slate-600">Not available</span>
    );
  }
  return value;
};

const getSearchText = (sale) => {
  const details = sale?.details ?? {};

  return [
    sale?.id,
    sale?.refId,
    sale?.saleType,
    sale?.saleValue,
    sale?.saleDate,
    sale?.occurredAt,
    details?.reference,
    details?.customerName,
    details?.customerPhone,
    details?.itemCount,
    details?.soldBy,
  ]
    .filter((value) => value !== null && value !== undefined)
    .join(" ")
    .toLowerCase();
};

const openPicker = (event) => {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    event.currentTarget.focus();
  }
};

const MetricCard = ({ label, value, count, highlight = false, title }) => (
  <div
    title={title ?? `${label}: ${value}`}
    className={`min-w-0 rounded-lg border px-2 py-3 ${
      highlight
        ? "border-blue-200 bg-blue-50/60 dark:border-blue-800/70 dark:bg-blue-950/40"
        : "border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
    }`}
  >
    <p className="truncate text-[10px] font-medium leading-3 text-slate-500 dark:text-slate-400">
      {label}
      {count !== undefined && ` (${count})`}
    </p>
    <p
      className={`pt-1 truncate text-[13px] font-bold leading-4 tabular-nums ${
        highlight
          ? "text-blue-600 dark:text-blue-400"
          : "text-slate-900 dark:text-slate-100"
      }`}
    >
      {value}
    </p>
  </div>
);

const Sales = () => {
  const [search, setSearch] = useState("");
  const [saleType, setSaleType] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");

  // Custom date range
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedSale, setSelectedSale] = useState(null);
  const [sort, setSort] = useState({ key: null, direction: "desc" });

  const {
    salesJobList = [],
    salesJobData,
    salesJobLoading,
    getSalesJobListing,
  } = salesJobStore();

  const hasCustomRange = Boolean(customFrom) && Boolean(customTo);
  const isCustomRangeInvalid =
    hasCustomRange && new Date(customFrom) > new Date(customTo);
  const isCustomRangeIncomplete = Boolean(customFrom) !== Boolean(customTo);

  const fetchSales = async () => {
    if (isCustomRangeInvalid) return;

    try {
      await getSalesJobListing({
        page,
        limit,
        ...(saleType !== "ALL" && { saleType }),
        ...(hasCustomRange
          ? { dateFilter: "custom", fromDate: customFrom, toDate: customTo }
          : dateFilter !== "ALL"
            ? { dateFilter: dateFilter.toLowerCase() }
            : {}),
      });
    } catch (error) {
      console.error("Failed to fetch sales:", error);
    }
  };

  useEffect(() => {
    if (isCustomRangeIncomplete) return;
    fetchSales();
  }, [page, limit, saleType, dateFilter, customFrom, customTo]);

  const filteredSales = useMemo(() => {
    let rows = [...salesJobList];

    // Search is client-side (the API has no search parameter),
    // so it only covers the currently loaded page.
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      rows = rows.filter((sale) => getSearchText(sale).includes(query));
    }

    if (sort.key) {
      const read = (sale) =>
        sort.key === "date"
          ? new Date(sale.occurredAt ?? sale.saleDate ?? 0).getTime()
          : Number(sale.saleValue) || 0;

      rows.sort((a, b) =>
        sort.direction === "asc" ? read(a) - read(b) : read(b) - read(a),
      );
    }

    return rows;
  }, [salesJobList, search, sort]);

  const toggleSort = (key) => {
    setSort((previous) => {
      if (previous.key !== key) return { key, direction: "desc" };
      if (previous.direction === "desc") return { key, direction: "asc" };
      return { key: null, direction: "desc" };
    });
  };

  const clearCustomDateRange = () => {
    setCustomFrom("");
    setCustomTo("");
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setSaleType("ALL");
    setDateFilter("ALL");
    clearCustomDateRange();
  };

  const hasActiveFilters =
    Boolean(search) ||
    saleType !== "ALL" ||
    dateFilter !== "ALL" ||
    Boolean(customFrom) ||
    Boolean(customTo);

  const summary = salesJobData?.summary ?? {};
  const periods = salesJobData?.meta ?? {};
  const pagination = salesJobData?.pagination ?? {};

  const totalRevenue = Number(summary.totalRevenue) || 0;
  const totalTransactions = Number(pagination.totalCount) || 0;
  const totalPages = Math.max(Number(pagination.totalPages) || 1, 1);

  const periodCards = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "this_week", label: "This Week" },
    { key: "this_month", label: "This Month" },
  ];

  return (
    <div className="cms-page-locked">
      {/* Single header row: title, totals, actions */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-2"
          title="Track and monitor sales across all channels."
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <TrendingUp size={16} />
          </div>
          <h1 className="cms-page-title">Sales</h1>
        </div>

        <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6 xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
          <MetricCard
            label="Total Sales"
            value={salesJobLoading ? "..." : formatCurrency(totalRevenue)}
            title={`Total revenue for the current filter: ${formatCurrency(totalRevenue)}`}
            highlight
          />
          <MetricCard
            label="Transactions"
            value={salesJobLoading ? "..." : totalTransactions}
          />
          {periodCards.map((card) => (
            <MetricCard
              key={card.key}
              label={card.label}
              count={
                salesJobLoading ? "..." : (periods[card.key]?.totalCount ?? 0)
              }
              value={
                salesJobLoading
                  ? "..."
                  : formatCurrency(periods[card.key]?.totalRevenue)
              }
            />
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={fetchSales}
            disabled={salesJobLoading}
            title="Refresh"
            aria-label="Refresh"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={14}
              className={salesJobLoading ? "animate-spin" : ""}
            />
          </button>
          <ExportExcelButton type="sales" />
        </div>
      </div>

      {/* Single filter row */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-[180px] flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search loaded results..."
            title="Search applies to the currently loaded page."
            className={`${CONTROL} w-full pl-8 pr-8`}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <input
          type="date"
          aria-label="From date"
          value={customFrom}
          max={customTo || undefined}
          onClick={openPicker}
          onChange={(e) => {
            setCustomFrom(e.target.value);
            setDateFilter("ALL");
            setPage(1);
          }}
          className={`${CONTROL} w-36 cursor-pointer px-2 dark:[color-scheme:dark]`}
        />
        <span className="text-xs text-slate-400">to</span>
        <input
          type="date"
          aria-label="To date"
          value={customTo}
          min={customFrom || undefined}
          onClick={openPicker}
          onChange={(e) => {
            setCustomTo(e.target.value);
            setDateFilter("ALL");
            setPage(1);
          }}
          className={`${CONTROL} w-36 cursor-pointer px-2 dark:[color-scheme:dark]`}
        />

        {(customFrom || customTo) && (
          <button
            type="button"
            onClick={clearCustomDateRange}
            title="Clear date range"
            aria-label="Clear date range"
            className={`${CONTROL} flex w-8 cursor-pointer items-center justify-center`}
          >
            <X size={14} />
          </button>
        )}

        <div className="relative">
          <CalendarDays
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              clearCustomDateRange();
            }}
            className={`${CONTROL} w-36 cursor-pointer appearance-none pl-8 pr-2`}
          >
            {DATE_FILTERS.map((filter) => (
              <option key={filter.value} value={filter.value}>
                {filter.label}
              </option>
            ))}
          </select>
        </div>

        <div className="relative">
          <Filter
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <select
            value={saleType}
            onChange={(e) => {
              setSaleType(e.target.value);
              setPage(1);
            }}
            className={`${CONTROL} w-40 cursor-pointer appearance-none pl-8 pr-2`}
          >
            {SALE_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className={`${CONTROL} inline-flex cursor-pointer items-center gap-1 px-2.5`}
          >
            <X size={14} />
            Clear
          </button>
        )}

        {isCustomRangeInvalid && (
          <p className="w-full text-xs font-medium text-red-500">
            "From" date cannot be after "To" date.
          </p>
        )}
        {isCustomRangeIncomplete && (
          <p className="w-full text-xs text-slate-400">
            Pick both a "from" and "to" date to apply the custom range.
          </p>
        )}
        {search && (
          <p className="w-full text-xs text-slate-400">
            Search applies to the currently loaded page.
          </p>
        )}
      </div>

      {/* TABLE */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <DataTable
          fillHeight
          stickyHeader
          bordered={false}
          minWidth="min-w-[850px]"
          className="rounded-none border-0 shadow-none lg:min-h-0 lg:flex-1 [&_.cms-table-scroll]:lg:min-h-0 [&_.cms-table-scroll]:lg:flex-1 [&_th]:!h-auto [&_th]:!py-2 [&_td]:!py-1.5"
          footer={
            <TablePagination
              page={page}
              totalPages={totalPages}
              totalItems={totalTransactions}
              pageSize={limit}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              loading={salesJobLoading}
              itemLabel="sales"
              onPageChange={(nextPage) => setPage(nextPage)}
              onPageSizeChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          }
        >
          <TableHeader>
            <TableRow noHover>
              <TableHead>
                <button
                  type="button"
                  onClick={() => toggleSort("date")}
                  className="flex cursor-pointer items-center gap-1"
                >
                  Sale Date
                  <SortIcon column="date" sort={sort} />
                </button>
              </TableHead>
              <TableHead>Sale Type</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead align="center">Items</TableHead>
              <TableHead align="right">
                <button
                  type="button"
                  onClick={() => toggleSort("value")}
                  className="ml-auto flex cursor-pointer items-center gap-1"
                >
                  Sale Value
                  <SortIcon column="value" sort={sort} />
                </button>
              </TableHead>
              <TableHead align="center">View</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {salesJobLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index} noHover>
                  {["w-20", "w-24", "w-32", "w-8", "w-20", "w-8"].map(
                    (width, cell) => (
                      <TableCell key={cell}>
                        <Skeleton width={width} className="my-2" />
                      </TableCell>
                    ),
                  )}
                </TableRow>
              ))
            ) : filteredSales.length > 0 ? (
              filteredSales.map((sale) => {
                const meta = typeMeta(sale.saleType);
                const Icon = meta.icon;
                const customerName = sale?.details?.customerName;
                const customerPhone = sale?.details?.customerPhone;

                return (
                  <TableRow
                    key={sale.id}
                    clickable
                    accentColor={meta.accent}
                    onClick={() => setSelectedSale(sale)}
                    className="group"
                  >
                    <TableCell>
                      <p className="font-medium leading-4 text-slate-700 dark:text-slate-200">
                        {formatDate(sale.occurredAt ?? sale.saleDate)}
                      </p>
                      {sale.occurredAt && (
                        <p className="flex items-center gap-1 text-[11px] leading-4 text-slate-400">
                          <Clock3 size={10} />
                          {formatTime(sale.occurredAt)}
                        </p>
                      )}
                    </TableCell>

                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                      >
                        <Icon size={12} />
                        {sale.saleType || "Unknown"}
                      </span>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${meta.avatar}`}
                        >
                          {getInitials(customerName)}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[180px] truncate font-medium leading-4 text-slate-700 dark:text-slate-200">
                            {displayValue(customerName)}
                          </p>
                          {customerPhone && (
                            <p className="flex items-center gap-1 text-[11px] leading-4 text-slate-400">
                              <Phone size={10} />
                              {customerPhone}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell align="center">
                      <span className="inline-flex min-w-8 items-center justify-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {sale.details?.itemCount ?? 0}
                      </span>
                    </TableCell>

                    <TableCell align="right">
                      <span className="font-bold tabular-nums text-slate-800 dark:text-slate-100">
                        {formatCurrency(sale.saleValue)}
                      </span>
                    </TableCell>

                    <TableCell align="center">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedSale(sale);
                        }}
                        title="View sale"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-blue-950/60"
                      >
                        <Eye size={14} />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableEmptyRow
                colSpan={6}
                icon={ShoppingBag}
                title={hasActiveFilters ? "No matching sales" : "No sales yet"}
                description={
                  hasActiveFilters
                    ? "Try a different search term or clear your filters."
                    : "Sales will show up here once transactions come in."
                }
                action={
                  hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className={`${CONTROL} cursor-pointer px-3.5 font-semibold`}
                    >
                      Clear filters
                    </button>
                  )
                }
              />
            )}
          </TableBody>
        </DataTable>
      </div>

      {selectedSale && (
        <SaleDetailModal
          sale={selectedSale}
          onClose={() => setSelectedSale(null)}
        />
      )}
    </div>
  );
};

const SortIcon = ({ column, sort }) => {
  if (sort.key !== column) {
    return (
      <ArrowUpDown size={13} className="text-slate-300 dark:text-slate-600" />
    );
  }

  const Arrow = sort.direction === "asc" ? ArrowUp : ArrowDown;
  return <Arrow size={13} className="text-blue-600 dark:text-blue-400" />;
};

const Skeleton = ({ width = "w-16", className = "" }) => (
  <div
    className={`h-3.5 animate-pulse rounded bg-slate-100 dark:bg-slate-800 ${width} ${className}`}
  />
);

const SaleDetailModal = ({ sale, onClose }) => {
  const meta = typeMeta(sale.saleType);
  const Icon = meta.icon;
  const details = sale?.details ?? {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 dark:bg-black/60"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badge}`}
            >
              <Icon size={12} />
              {sale.saleType || "Unknown"}
            </span>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Sale Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          <dl className="grid grid-cols-2 gap-4">
            <DetailItem
              label="Sale Value"
              value={formatCurrency(sale.saleValue)}
              valueClass="font-bold text-slate-800 dark:text-slate-100"
            />
            <DetailItem
              label="Sale Date"
              value={formatDate(sale.occurredAt ?? sale.saleDate)}
            />
            <DetailItem
              label="Sale Time"
              value={formatTime(sale.occurredAt) || "Not available"}
            />
            <DetailItem label="Customer" value={details.customerName} />
            <DetailItem label="Phone" value={details.customerPhone} />
            <DetailItem label="Item Name" value={details.itemName} />
            <DetailItem label="Items" value={details.itemCount} />
          </dl>
        </div>
      </div>
    </div>
  );
};

const DetailItem = ({
  label,
  value,
  valueClass = "text-slate-700 dark:text-slate-200",
}) => (
  <div className="min-w-0">
    <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {label}
    </dt>
    <dd className={`mt-1 break-words text-sm ${valueClass}`}>
      {displayValue(value)}
    </dd>
  </div>
);

export default Sales;
