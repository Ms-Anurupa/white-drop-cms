/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  CalendarDays,
  Clock3,
  Package,
  User,
  CreditCard,
  Truck,
  Repeat,
  Undo2,
  X,
  SquarePen,
} from "lucide-react";
import subscriptionStore from "../../zustand/Store/subscriptionStore";
import { resolveFirebaseUrl } from "../../utils/resolveUrl";
import { SplitButton, SplitButtonItem } from "../../components/SplitButton";
import Loader from "@/components/Loader";
import ExportExcelButton from "@/components/ExportExcelButton";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const DATE_FILTERS = [
  {
    key: "all",
    label: "All subscriptions",
  },
  {
    key: "today",
    label: "Today",
  },
  {
    key: "thisWeek",
    label: "This week",
  },
  {
    key: "thisMonth",
    label: "This month",
  },
];

const STATUS_DOTS = {
  ACTIVE: "bg-emerald-500",
  PENDING: "bg-amber-500",
  PAUSED: "bg-blue-500",
  EXPIRED: "bg-gray-400",
  CANCELLED: "bg-red-500",
};

const PAYMENT_STATUS_STYLES = {
  COMPLETE: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  POSTPAID: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
  PENDING: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  FAILED_AUTH: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const PAYMENT_STATUS_DOTS = {
  COMPLETE: "bg-emerald-500",
  POSTPAID: "bg-purple-500",
  PENDING: "bg-amber-500",
  FAILED: "bg-red-500",
  FAILED_AUTH: "bg-red-500",
};

const STATUS_OPTIONS = [
  {
    value: "ACTIVE",
    label: "Active",
    dot: "bg-emerald-500",
  },
  {
    value: "PENDING",
    label: "Pending",
    dot: "bg-amber-500",
  },
  {
    value: "PAUSED",
    label: "Paused",
    dot: "bg-blue-500",
  },
  {
    value: "EXPIRED",
    label: "Expired",
    dot: "bg-gray-400",
  },
  {
    value: "CANCELLED",
    label: "Cancelled",
    dot: "bg-red-500",
  },
];

const formatStatusLabel = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const toYMD = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const getQuickRangeDates = (filter) => {
  const now = new Date();

  if (filter === "today") {
    const ymd = toYMD(now);

    return {
      from: ymd,
      to: ymd,
    };
  }

  if (filter === "thisWeek") {
    const weekStart = new Date(now);

    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(now.getDate() - 6);

    return {
      from: toYMD(weekStart),
      to: toYMD(now),
    };
  }

  if (filter === "thisMonth") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return {
      from: toYMD(monthStart),
      to: toYMD(now),
    };
  }

  return {
    from: "",
    to: "",
  };
};

const formatShortDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (value) => {
  const amount = Number(value);

  if (Number.isNaN(amount)) {
    return "₹0";
  }

  return `₹${amount.toLocaleString("en-IN")}`;
};

const ScrollbarStyle = () => (
  <style>{`
    .subscription-scroll {
      scrollbar-width: thin;
      scrollbar-color: #94a3b8 #f1f5f9;
    }

    .subscription-scroll::-webkit-scrollbar {
      width: 7px;
      height: 7px;
    }

    .subscription-scroll::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 999px;
    }

    .subscription-scroll::-webkit-scrollbar-thumb {
      background: #94a3b8;
      border-radius: 999px;
    }

    .subscription-scroll::-webkit-scrollbar-thumb:hover {
      background: #64748b;
    }

    .subscription-scroll::-webkit-scrollbar-corner {
      background: transparent;
    }

    .dark .subscription-scroll {
      scrollbar-color: #475569 #0f172a;
    }

    .dark .subscription-scroll::-webkit-scrollbar-track {
      background: #0f172a;
    }

    .dark .subscription-scroll::-webkit-scrollbar-thumb {
      background: #475569;
    }

    .dark .subscription-scroll::-webkit-scrollbar-thumb:hover {
      background: #64748b;
    }
  `}</style>
);

const StatusPill = ({ status, styles = {}, dots = {} }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
        styles?.[status] || "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          dots?.[status] || "bg-gray-400"
        }`}
      />

      {formatStatusLabel(status)}
    </span>
  );
};

const PageButton = ({ children, onClick, disabled, label }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
  >
    {children}
  </button>
);

const SubscriptionOrder = () => {
  const navigate = useNavigate();

  const getSubscriptionListing = subscriptionStore(
    (state) => state.getSubscriptionListing,
  );
  const subscriptionLists = subscriptionStore(
    (state) => state.subscriptionLists,
  );
  const subscriptionLoading = subscriptionStore(
    (state) => state.subscriptionLoading,
  );
  const updateSubStatus = subscriptionStore((state) => state.updateSubStatus);
  const pagination = subscriptionStore((state) => state.subscriptionPagination);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const prevSearchRef = useRef("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const subscriptions = subscriptionLists;
  const paginationData = pagination || {};
  const totalItems = Number(paginationData?.totalItems ?? 0);
  const totalPages = Math.max(1, Number(paginationData?.totalPages ?? 1));
  const currentPage = Math.max(1, Number(paginationData?.currentPage));
  const itemsPerPage = Math.max(1, Number(paginationData?.itemsPerPage));
  const dateCounts = paginationData?.dateCounts || {};
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  const getDateCount = (key) => {
    if (key === "all") {
      return Number(dateCounts?.all ?? totalItems);
    }

    return Number(dateCounts?.[key] ?? 0);
  };

  const getActiveDateRange = () => {
    if (dateFilter !== "all") {
      return getQuickRangeDates(dateFilter);
    }

    return {
      from: fromDate,
      to: toDate,
    };
  };

  const hasInvalidDateRange =
    Boolean(fromDate && toDate) && new Date(fromDate) > new Date(toDate);

  useEffect(() => {
    const trimmed = search.trim();
    const timer = setTimeout(() => {
      if (prevSearchRef.current !== trimmed) {
        prevSearchRef.current = trimmed;
        setDebouncedSearch(trimmed);
        setPage(1);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const { from, to } = getActiveDateRange();

    if ((from && !to) || (!from && to)) {
      return;
    }

    if (hasInvalidDateRange) {
      return;
    }

    const loadSubscriptions = async () => {
      try {
        await getSubscriptionListing({
          page: 1,
          limit: pageSize,
          search: debouncedSearch,
          status,
          paymentStatus,
          paymentMode,
          fromDate: from,
          toDate: to,
        });

        setPage(1);
      } catch (error) {
        console.error("Failed to load subscriptions:", error);
      } finally {
        setInitialLoadDone(true);
      }
    };

    loadSubscriptions();
  }, [
    debouncedSearch,
    status,
    paymentStatus,
    paymentMode,
    fromDate,
    toDate,
    dateFilter,
    pageSize,
  ]);

  useEffect(() => {
    if (page === 1) return;

    const { from, to } = getActiveDateRange();

    if ((from && !to) || (!from && to)) {
      return;
    }

    if (hasInvalidDateRange) {
      return;
    }

    const loadPage = async () => {
      try {
        await getSubscriptionListing({
          page,
          limit: pageSize,
          search: debouncedSearch,
          status,
          paymentStatus,
          paymentMode,
          fromDate: from,
          toDate: to,
        });
      } catch (error) {
        console.error("Failed to load subscription page:", error);
      }
    };

    loadPage();
  }, [page]);

  const handleDateFilter = (key) => {
    setDateFilter(key);
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleFromDateChange = (value) => {
    setFromDate(value);
    setDateFilter("all");
    setPage(1);
  };

  const handleToDateChange = (value) => {
    setToDate(value);
    setDateFilter("all");
    setPage(1);
  };

  const clearDates = () => {
    setFromDate("");
    setToDate("");
    setDateFilter("all");
    setPage(1);
  };

  const resetFilters = () => {
    prevSearchRef.current = "";
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setPaymentStatus("");
    setPaymentMode("");
    setFromDate("");
    setToDate("");
    setDateFilter("all");
    setPage(1);
  };

  const hasFilters = Boolean(
    search ||
    status ||
    paymentStatus ||
    paymentMode ||
    fromDate ||
    toDate ||
    dateFilter !== "all",
  );

  const handleRefresh = async () => {
    const { from, to } = getActiveDateRange();

    if (hasInvalidDateRange) {
      return;
    }

    try {
      await getSubscriptionListing({
        page: currentPage,
        limit: pageSize,
        search: debouncedSearch,
        status,
        paymentStatus,
        paymentMode,
        fromDate: from,
        toDate: to,
      });
    } catch (error) {
      console.error("Failed to refresh subscriptions:", error);
    }
  };

  const handleStatusChange = async (item, newStatus) => {
    const subscriptionId = item?.id || item?.subId;

    if (!subscriptionId) {
      console.error("Subscription ID not found", item);
      return;
    }

    if (item?.status === newStatus) {
      return;
    }

    try {
      const payload = {
        id: subscriptionId,
        status: newStatus,
      };

      await updateSubStatus(payload);

      const { from, to } = getActiveDateRange();

      await getSubscriptionListing({
        page: currentPage,
        limit: pageSize,
        search: debouncedSearch,
        status,
        paymentStatus,
        paymentMode,
        fromDate: from,
        toDate: to,
      });
    } catch (error) {
      console.error(
        `Failed to change subscription status to ${newStatus}:`,
        error,
      );
    }
  };

  const stats = useMemo(() => {
    return {
      active: subscriptions.filter((item) => item?.status === "ACTIVE").length,

      pending: subscriptions.filter((item) => item?.status === "PENDING")
        .length,

      paused: subscriptions.filter((item) => item?.status === "PAUSED").length,

      expired: subscriptions.filter((item) => item?.status === "EXPIRED")
        .length,
    };
  }, [subscriptions]);

  const hasPreviousPage = currentPage > 1;

  const hasNextPage = currentPage < totalPages;

  const startIndex = (currentPage - 1) * itemsPerPage;

  if (!initialLoadDone) {
    return <Loader text="Loading subscription order history lists..." />;
  }

  const handleDetailsNavigate = (subId) => {
    navigate(`/dashboard/subscription-details/${subId}`);
  };

  return (
    <div className="flex h-screen flex-col gap-2 overflow-hidden bg-gray-50 px-4 py-3 dark:bg-slate-950">
      <ScrollbarStyle />

      {/* HEADER */}
      <div className="flex shrink-0 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline gap-3">
          <div className="flex items-center gap-2">
            <Repeat size={17} className="text-blue-600 dark:text-blue-400" />

            <h1 className="text-lg font-semibold tracking-tight text-gray-900 dark:text-slate-100">
              Subscription Orders
            </h1>
          </div>

          <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Total: {totalItems}
          </span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={subscriptionLoading}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              size={14}
              className={subscriptionLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
          <button
            onClick={() =>
              navigate("/dashboard/subscription-orders/add-subscription-orders")
            }
            className="h-8 cursor-pointer px-4 flex items-center gap-2 rounded-lg shrink-0 bg-white text-black text-sm hover:bg-blue-400 transition disabled:opacity-60 disabled:cursor-not-allowed dark:border dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-blue-600 dark:hover:text-white"
          >
            <SquarePen size={16} />
            Add Offline Subscription
          </button>

          <ExportExcelButton type="subs" />
        </div>

        <div className="flex w-full items-center gap-2 lg:w-auto">
          <div className="relative w-full sm:w-72 lg:w-80">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscription, customer, phone..."
              className="h-8 w-full rounded-lg border border-gray-200 bg-white pl-8 pr-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="subscription-scroll flex shrink-0 items-center gap-2 overflow-x-auto rounded-xl border border-gray-100 bg-white px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* DATE FILTERS */}
        <div className="flex shrink-0 items-center gap-1.5">
          {DATE_FILTERS.map((filter) => {
            const active = dateFilter === filter.key;

            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => handleDateFilter(filter.key)}
                className={`flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {filter.key !== "all" && <CalendarDays size={12} />}

                {filter.label}

                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  {getDateCount(filter.key)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden h-6 w-px shrink-0 bg-gray-100 xl:block dark:bg-slate-800" />

        {/* CUSTOM DATES */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="w-full cursor-pointer"
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              try {
                input?.showPicker?.();
              } catch {
                input?.focus();
              }
            }}
          >
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
              className={`h-8 cursor-pointer rounded-lg border bg-white px-2 text-xs text-gray-600 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-slate-200 dark:[color-scheme:dark] ${
                hasInvalidDateRange
                  ? "border-red-300 focus:border-red-400 focus:ring-red-500/20 dark:border-red-700 dark:focus:border-red-500"
                  : "border-gray-200 focus:border-blue-400 focus:ring-blue-500/20 dark:border-slate-700 dark:focus:border-blue-500"
              }`}
            />
          </div>

          <span className="text-xs text-gray-300 dark:text-slate-600">→</span>

          <div
            className="w-full cursor-pointer"
            onClick={(e) => {
              const input = e.currentTarget.querySelector('input[type="date"]');
              try {
                input?.showPicker?.();
              } catch {
                input?.focus();
              }
            }}
          >

            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => handleToDateChange(e.target.value)}
              className={`h-8 cursor-pointer rounded-lg border bg-white px-2 text-xs text-gray-600 outline-none transition focus:ring-2 dark:bg-slate-800 dark:text-slate-200 dark:[color-scheme:dark] ${
                hasInvalidDateRange
                  ? "border-red-300 focus:border-red-400 focus:ring-red-500/20 dark:border-red-700 dark:focus:border-red-500"
                  : "border-gray-200 focus:border-blue-400 focus:ring-blue-500/20 dark:border-slate-700 dark:focus:border-blue-500"
              }`}
            />
          </div>

          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={clearDates}
              title="Clear dates"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-50 hover:text-gray-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="hidden h-6 w-px shrink-0 bg-gray-100 xl:block dark:bg-slate-800" />

        {/* STATUS FILTERS */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* SUBSCRIPTION STATUS */}
          <div className="relative">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-8 min-w-[125px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white px-2.5 pr-7 text-xs text-gray-600 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500"
            >
              <option value="">All status</option>

              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
          </div>

          {/* PAYMENT STATUS */}
          <div className="relative">
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
              }}
              className="h-8 min-w-[125px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white px-2.5 pr-7 text-xs text-gray-600 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500"
            >
              <option value="">All payment</option>
              <option value="COMPLETE">Complete</option>
              <option value="PENDING">Pending</option>
              <option value="POSTPAID">Postpaid</option>
              <option value="FAILED">Failed</option>
              <option value="FAILED_AUTH">Failed Auth</option>
            </select>

            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
          </div>

          {/* PAYMENT MODE */}
          <div className="relative">
            <select
              value={paymentMode}
              onChange={(e) => {
                setPaymentMode(e.target.value);
                setPage(1);
              }}
              className="h-8 min-w-[115px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white px-2.5 pr-7 text-xs text-gray-600 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500"
            >
              <option value="">All modes</option>
              <option value="COD">COD</option>
              <option value="PG">Payment Gateway</option>
            </select>

            <ChevronDown
              size={13}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
          </div>
        </div>

        {/* RESET */}
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Undo2 size={13} />
            Reset
          </button>
        )}
      </div>

      {/* INVALID DATE MESSAGE */}
      {hasInvalidDateRange && (
        <div className="shrink-0 rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-[11px] font-medium text-red-600 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300">
          The start date cannot be after the end date.
        </div>
      )}

      {/* SUMMARY */}
      <div className="flex shrink-0 items-center gap-4 px-1 py-0.5">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

          <span className="text-[11px] text-gray-500 dark:text-slate-400">Active</span>

          <span className="text-[11px] font-semibold text-gray-700 dark:text-slate-200">
            {stats.active}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />

          <span className="text-[11px] text-gray-500 dark:text-slate-400">Pending</span>

          <span className="text-[11px] font-semibold text-gray-700 dark:text-slate-200">
            {stats.pending}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
          <span className="text-[11px] text-gray-500 dark:text-slate-400">Paused</span>
          <span className="text-[11px] font-semibold text-gray-700 dark:text-slate-200">
            {stats.paused}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
          <span className="text-[11px] text-gray-500 dark:text-slate-400">Expired</span>
          <span className="text-[11px] font-semibold text-gray-700 dark:text-slate-200">
            {stats.expired}
          </span>
        </div>

        <span className="ml-auto text-[11px] text-gray-400 dark:text-slate-400">
          Showing {subscriptions.length} of {totalItems}
        </span>
      </div>

      {/* TABLE */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-gray-100 bg-[#dfe1eb] dark:border-slate-800 dark:bg-slate-900">
        <div className="subscription-scroll min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[1370px] table-fixed text-xs">
            <thead className="sticky top-0 z-10 bg-[#274de4] dark:bg-slate-800">
              <tr className="border-b border-gray-300 dark:border-slate-700">
                <th className="w-12 px-2 py-2 text-left text-[11px] font-semibold whitespace-nowrap text-white dark:text-slate-200">
                  Sl No.
                </th>
                <th className="w-40 px-2 py-2 text-left text-[11px] font-semibold whitespace-nowrap text-white dark:text-slate-200">
                  Subscription
                </th>
                <th className="w-44 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Customer
                </th>
                <th className="w-48 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Product
                </th>
                <th className="w-48 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Plan
                </th>
                <th className="w-48 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Delivery
                </th>
                <th className="w-28 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Amount
                </th>
                <th className="w-32 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Payment
                </th>
                <th className="w-32 px-2 py-2 text-left text-[11px] font-semibold text-white dark:text-slate-200">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* LOADING */}
              {subscriptionLoading ? (
                Array.from({
                  length: pageSize > 25 ? 8 : 7,
                }).map((_, index) => (
                  <tr key={index}>
                    {Array.from({
                      length: 9,
                    }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-2 py-3">
                        <div
                          className={`h-3 animate-pulse rounded bg-gray-100 dark:bg-slate-800 ${
                            cellIndex === 0
                              ? "w-6"
                              : cellIndex === 1
                                ? "w-32"
                                : "w-24"
                          }`}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : subscriptions.length === 0 ? (
                /* EMPTY */
                <tr>
                  <td colSpan={9} className="px-6 py-16">
                    <div className="flex flex-col items-center justify-center gap-2 text-gray-400 dark:text-slate-500">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 dark:bg-slate-800">
                        <Repeat size={25} className="text-gray-300 dark:text-slate-600" />
                      </div>

                      <p className="mt-1 text-sm font-medium text-gray-500 dark:text-slate-300">
                        No subscriptions found
                      </p>

                      <p className="text-xs text-gray-400 dark:text-slate-400">
                        Try adjusting your search or filters
                      </p>

                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-2 cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                /* DATA */
                subscriptions.map((item, index) => {
                  const rowStatus = item?.status;

                  return (
                    <tr
                      key={item?.id || item?.subId || index}
                      className="transition hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-800/60"
                      title="Click to view more details"
                      onClick={() => handleDetailsNavigate(item.id)}
                    >
                      {/* SL NO */}
                      <td className="px-2 py-2 text-gray-400 dark:text-slate-500">
                        {startIndex + index + 1}
                      </td>

                      {/* SUBSCRIPTION */}
                      <td className="px-2 py-2">
                        <p className="truncate font-semibold text-blue-900 dark:text-blue-400">
                          {item?.subId || "-"}
                        </p>

                        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-gray-400 dark:text-slate-400">
                          <CalendarDays size={10} />

                          {formatShortDate(item?.startDate)}
                        </div>
                      </td>

                      {/* CUSTOMER */}
                      <td className="px-2 py-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                            <User size={12} />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-800 dark:text-slate-200">
                              {item?.user?.customer_name || "Unknown"}
                            </p>

                            <p className="truncate text-[10px] text-gray-400 dark:text-slate-400">
                              {item?.user?.phone_num || "-"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* PRODUCT */}
                      <td className="px-2 py-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-100 bg-gray-50 dark:border-slate-700 dark:bg-slate-800">
                            {item?.product?.product_images?.[0] ? (
                              <img
                                src={resolveFirebaseUrl({
                                  folderName: "productImages",
                                  fileName: item.product.product_images[0],
                                })}
                                alt={item?.product?.product_name || "Product"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={13} className="text-gray-400 dark:text-slate-500" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                              {item?.product?.product_name || "-"}
                            </p>

                            <p className="truncate text-[10px] text-gray-500 dark:text-slate-400">
                              {item?.variant?.quantity
                                ? `${item.variant.quantity} ${
                                    item?.variant?.unit || ""
                                  }`
                                : "-"}

                              {item?.variant?.package
                                ? ` · ${item.variant.package}`
                                : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* PLAN */}
                      <td className="px-2 py-2">
                        <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                          {item?.plan?.name || "-"}
                        </p>

                        <p className="mt-0.5 truncate text-[10px] text-gray-500 dark:text-slate-400">
                          {item?.durationMonths || 0} month
                          {Number(item?.durationMonths) > 1 ? "s" : ""} ·{" "}
                          {item?.totalDeliveries || 0} deliveries
                        </p>

                        {item?.plan?.description && (
                          <p className="mt-0.5 truncate text-[10px] text-gray-400 dark:text-slate-500">
                            {item.plan.description}
                          </p>
                        )}
                      </td>

                      {/* DELIVERY */}
                      <td className="px-2 py-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 truncate font-medium text-gray-700 dark:text-slate-200">
                            <Clock3
                              size={11}
                              className="shrink-0 text-gray-400 dark:text-slate-500"
                            />

                            <span className="truncate">
                              {item?.deliverySlot?.name || "-"}
                            </span>
                          </div>

                          {(item?.deliverySlot?.from ||
                            item?.deliverySlot?.to) && (
                            <p className="text-[10px] text-gray-400 dark:text-slate-400">
                              {item?.deliverySlot?.from || ""}

                              {item?.deliverySlot?.to
                                ? ` - ${item.deliverySlot.to}`
                                : ""}
                            </p>
                          )}

                          <div className="flex items-center gap-1.5">
                            <Truck
                              size={11}
                              className="shrink-0 text-gray-400 dark:text-slate-500"
                            />

                            <span className="truncate text-[10px] text-gray-400 dark:text-slate-400">
                              {Array.isArray(item?.selectedDays)
                                ? item.selectedDays
                                    .map(
                                      (day) =>
                                        ({
                                          MONDAY: "Mon",
                                          TUESDAY: "Tue",
                                          WEDNESDAY: "Wed",
                                          THURSDAY: "Thu",
                                          FRIDAY: "Fri",
                                          SATURDAY: "Sat",
                                          SUNDAY: "Sun",
                                        })[day] || day,
                                    )
                                    .join(" · ")
                                : "-"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* AMOUNT */}
                      <td className="px-2 py-2">
                        <p className="font-semibold text-green-900 dark:text-emerald-400">
                          {formatCurrency(item?.totalAmount)}
                        </p>

                        <p className="mt-0.5 text-[10px] text-gray-500 dark:text-slate-400">
                          Qty {item?.qtyPerDelivery || 0} / delivery
                        </p>

                        <p className="text-[10px] text-gray-400 dark:text-slate-400">
                          {item?.deliveriesRemaining || 0} remaining
                        </p>
                      </td>

                      {/* PAYMENT */}
                      <td className="px-2 py-2">
                        <StatusPill
                          status={item?.paymentStatus}
                          styles={PAYMENT_STATUS_STYLES}
                          dots={PAYMENT_STATUS_DOTS}
                        />

                        <div className="mt-1 flex items-center gap-1 text-[10px] text-gray-400 dark:text-slate-400">
                          <CreditCard size={10} />

                          <span className="truncate">
                            {item?.paymentMode === "PG"
                              ? "Payment Gateway"
                              : item?.paymentMode || "-"}
                          </span>
                        </div>

                        {item?.paymentInfo?.paymentMethod && (
                          <p className="mt-0.5 truncate text-[10px] text-gray-400 dark:text-slate-400">
                            {item.paymentInfo.paymentMethod}
                          </p>
                        )}
                      </td>

                      {/* STATUS */}
                      <td className="px-1 py-3">
                        {" "}
                        {/* or whatever your td classes are */}
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                        >
                          <SplitButton
                            variant="outline"
                            className="w-full"
                            menuContent={
                              <div className="relative z-[100]">
                                {STATUS_OPTIONS.map((option) => (
                                  <SplitButtonItem
                                    key={option.value}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      handleStatusChange(item, option.value);
                                    }}
                                  >
                                    <div className="flex w-full items-center justify-between gap-3">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`h-1.5 w-1.5 rounded-full ${option.dot}`}
                                        />
                                        <span>{option.label}</span>
                                      </div>

                                      {rowStatus === option.value && (
                                        <span className="text-blue-600 dark:text-blue-400">✓</span>
                                      )}
                                    </div>
                                  </SplitButtonItem>
                                ))}
                              </div>
                            }
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  STATUS_DOTS[rowStatus] || "bg-gray-400"
                                }`}
                              />
                              <span className="truncate">
                                {formatStatusLabel(rowStatus)}
                              </span>
                            </div>
                          </SplitButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex shrink-0 items-center justify-between border-t border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/70">
          {/* LEFT */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-gray-500 dark:text-slate-400">
              Page{" "}
              <span className="font-semibold text-gray-700 dark:text-slate-200">{currentPage}</span>{" "}
              of{" "}
              <span className="font-semibold text-gray-700 dark:text-slate-200">{totalPages}</span>
            </span>

            <span className="hidden text-[11px] text-gray-400 sm:block dark:text-slate-400">
              {totalItems} subscriptions
            </span>

            {/* PAGE SIZE */}
            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="text-[11px] text-gray-400 dark:text-slate-400">Rows</span>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 cursor-pointer rounded-md border border-gray-200 bg-white px-1.5 text-[11px] text-gray-600 outline-none focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-blue-500"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* RIGHT */}
          <div className="flex items-center gap-2">
            <PageButton
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={!hasPreviousPage || subscriptionLoading}
              label="Previous page"
            >
              <ChevronLeft size={14} />
            </PageButton>

            <span className="min-w-[25px] text-center text-[11px] font-medium text-gray-500 dark:text-slate-300">
              {currentPage}
            </span>

            <PageButton
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={!hasNextPage || subscriptionLoading}
              label="Next page"
            >
              <ChevronRight size={14} />
            </PageButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionOrder;
