/* eslint-disable no-unused-vars */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  PackageSearch,
  Loader2,
  Clock3,
  RefreshCw,
  SquarePen,
} from "lucide-react";
import { toast } from "react-toastify";
import orderDataStore from "../../zustand/Store/orderDataStore";
import { useNavigate } from "react-router-dom";
import Loader from "../../components/Loader";
import DateFilter from "../../components/DateFilter";
import { SplitButton, SplitButtonItem } from "../../components/SplitButton";
import { resolveFirebaseUrl } from "../../utils/resolveUrl";
import excelStore from "@/zustand/Store/excelStore";
import ExportExcelButton from "@/components/ExportExcelButton";

const PAGE_SIZE_OPTIONS = [8, 15, 25, 50];

// Keep this in sync with deliveryStatus enum in schema.prisma
const ORDER_STATUSES = [
  "PLACED",
  "PROCESSING",
  "INTRANSIT",
  "DELIVERED",
  "FAILED",
  "CANCELLED",
];

const STATUS_DOT = {
  PLACED: "bg-green-400",
  DELIVERED: "bg-emerald-500",
  INTRANSIT: "bg-blue-500",
  PROCESSING: "bg-amber-500",
  CANCELLED: "bg-red-500",
  FAILED: "bg-red-500",
};

const PAYMENT_STATUS_STYLES = {
  COMPLETE: {
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  PENDING: {
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  FAILED: {
    dot: "bg-red-500",
    badge:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
  },
  POSTPAID: {
    dot: "bg-blue-500",
    badge:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  FAILED_AUTH: {
    dot: "bg-orange-500",
    badge:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
};

/* UI-only class strings */
const TH_CLASS =
  "px-2.5 py-2 text-left text-xs font-medium text-gray-500 dark:text-slate-400 whitespace-nowrap";

// Forces the (external) export trigger button to match the 40px toolbar height,
// without affecting sibling or modal elements.
const EXPORT_WRAPPER_CLASS =
  "h-10 shrink-0 " +
  "[&>button]:!h-10 [&>button]:!min-h-0 [&>button]:!py-0 [&>button]:!w-auto [&>button]:!whitespace-nowrap";

const formatDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateOnly = (value) => {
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

const formatTimeOnly = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getDateRange = (filter) => {
  const now = new Date();

  // ALL
  if (filter === "all") {
    return {
      fromDate: "",
      toDate: "",
    };
  }

  // TODAY
  if (filter === "today") {
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);

    const to = new Date(now);
    to.setHours(23, 59, 59, 999);

    return {
      fromDate: from.toISOString(),
      toDate: to.toISOString(),
    };
  }

  // THIS WEEK - Monday to today
  if (filter === "week") {
    const from = new Date(now);

    const day = from.getDay();

    // Sunday = 0
    // Monday = 1
    const distanceToMonday = day === 0 ? 6 : day - 1;

    from.setDate(from.getDate() - distanceToMonday);
    from.setHours(0, 0, 0, 0);

    const to = new Date(now);
    to.setHours(23, 59, 59, 999);

    return {
      fromDate: from.toISOString(),
      toDate: to.toISOString(),
    };
  }

  // THIS MONTH - first day to today
  if (filter === "month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const to = new Date(now);
    to.setHours(23, 59, 59, 999);

    return {
      fromDate: from.toISOString(),
      toDate: to.toISOString(),
    };
  }

  return {
    fromDate: "",
    toDate: "",
  };
};

const PageStyles = () => (
  <style>{`
    .futuristic-scroll {
      scrollbar-width: thin;
      scrollbar-color: #6366f1 rgba(241, 245, 249, 0.6);
    }

    .futuristic-scroll::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }

    .futuristic-scroll::-webkit-scrollbar-track {
      background: linear-gradient(180deg, #f8fafc 0%, #eef1f6 100%);
      border-radius: 999px;
      margin: 4px 0;
    }

    .futuristic-scroll::-webkit-scrollbar-thumb {
      border-radius: 999px;
      background: linear-gradient(
        180deg,
        #818cf8 0%,
        #6366f1 45%,
        #06b6d4 100%
      );
      background-size: 100% 200%;
      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.6) inset,
        0 0 6px rgba(99, 102, 241, 0.45);
      transition:
        box-shadow 0.25s ease,
        background-position 0.6s ease;
    }

    .futuristic-scroll::-webkit-scrollbar-thumb:hover {
      background-position: 0 30%;
      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.7) inset,
        0 0 14px rgba(6, 182, 212, 0.65);
    }

    .futuristic-scroll::-webkit-scrollbar-thumb:active {
      background: linear-gradient(
        180deg,
        #6366f1 0%,
        #06b6d4 100%
      );

      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.8) inset,
        0 0 18px rgba(6, 182, 212, 0.85);
    }

    .futuristic-scroll::-webkit-scrollbar-corner {
      background: transparent;
    }

    .order-table-card {
      box-shadow:
        0 1px 2px rgba(15, 23, 42, 0.04),
        0 0 0 1px rgba(99, 102, 241, 0.06),
        0 12px 32px -16px rgba(99, 102, 241, 0.18);
    }

    .order-table-head {
      background: linear-gradient(
        180deg,
        rgba(249, 250, 251, 0.96) 0%,
        rgba(249, 250, 251, 0.88) 100%
      );

      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
    }

    .order-table-head::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 1px;

      background: linear-gradient(
        90deg,
        transparent,
        rgba(99, 102, 241, 0.35),
        rgba(6, 182, 212, 0.35),
        transparent
      );
    }

    .order-row {
      transition: background-color 0.15s ease;
    }

    .date-click-area input[type="date"] {
      cursor: pointer;
    }

    .dark .futuristic-scroll {
      scrollbar-color: #6366f1 rgba(15, 23, 42, 0.75);
    }

    .dark .futuristic-scroll::-webkit-scrollbar-track {
      background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
    }

    .dark .futuristic-scroll::-webkit-scrollbar-thumb {
      box-shadow:
        0 0 0 1px rgba(255, 255, 255, 0.15) inset,
        0 0 6px rgba(99, 102, 241, 0.45);
    }

    .dark .order-table-card {
      box-shadow:
        0 1px 2px rgba(0, 0, 0, 0.4),
        0 0 0 1px rgba(99, 102, 241, 0.14),
        0 12px 32px -16px rgba(2, 6, 23, 0.8);
    }

    .dark .order-table-head {
      background: linear-gradient(
        180deg,
        rgba(15, 23, 42, 0.96) 0%,
        rgba(15, 23, 42, 0.88) 100%
      );
    }

    .dark .date-click-area input[type="date"] {
      color-scheme: dark;
    }
  `}</style>
);

const Order = () => {
  const { isDownloading, downloadExcel } = excelStore();
  const getOrderListing = orderDataStore((state) => state.getOrderListing);
  const exportOrderDetails = orderDataStore(
    (state) => state.exportOrderDetails,
  );
  const updateOrderStatus = orderDataStore((state) => state.updateOrderStatus);
  const orders = orderDataStore((state) => state.orders);
  const meta = orderDataStore((state) => state.meta);
  const orderSummary = orderDataStore((state) => state.orderSummary);
  const loading = orderDataStore((state) => state.loading);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const prevSearchRef = useRef("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [dateFilter, setDateFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedFromDate, setAppliedFromDate] = useState("");
  const [appliedToDate, setAppliedToDate] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [hoveredOrder, setHoveredOrder] = useState(null);
  const [popoverPos, setPopoverPos] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [dateFilterType, setDateFilterType] = useState("createdAt");

  const popoverRef = useRef(null);

  const navigate = useNavigate();

  const showAddressPopover = (e, order) => {
    const anchor = e.currentTarget.getBoundingClientRect();

    setPopoverPos(null);

    setHoveredOrder({
      order,
      type: "customer",
      anchor,
    });
  };

  const hideAddressPopover = () => {
    setHoveredOrder(null);
    setPopoverPos(null);
  };

  const handleExport = async () => {
    try {
      await downloadExcel("order", appliedFromDate || "", appliedToDate || "");

      toast.success("Order data exported successfully");
    } catch (error) {
      console.error("Failed to export orders:", error);

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to export order details",
      );
    }
  };

  // Opens the native calendar when the user clicks anywhere on a date input
  // (not just the small calendar icon). Falls back silently where unsupported.
  const openDatePicker = (e) => {
    const el = e.target;

    if (el instanceof HTMLInputElement && el.type === "date") {
      try {
        el.showPicker?.();
      } catch {
        // showPicker can throw if the picker is already open — safe to ignore
      }
    }
  };

  const showPopover = (e, order, type) => {
    const anchor = e.currentTarget.getBoundingClientRect();

    setPopoverPos(null);

    setHoveredOrder({
      order,
      type,
      anchor,
    });
  };

  const hidePopover = () => {
    setHoveredOrder(null);
    setPopoverPos(null);
  };

  useLayoutEffect(() => {
    if (!hoveredOrder || !popoverRef.current) {
      return;
    }

    const { anchor } = hoveredOrder;
    const { width, height } = popoverRef.current.getBoundingClientRect();

    const margin = 12;
    const gap = 2;

    let left = anchor.left;

    if (left + width + margin > window.innerWidth) {
      left = window.innerWidth - width - margin;
    }

    left = Math.max(left, margin);

    const spaceBelow = window.innerHeight - anchor.bottom;
    const spaceAbove = anchor.top;

    let top;

    if (spaceBelow >= height + gap + margin || spaceBelow >= spaceAbove) {
      top = anchor.bottom + gap;
      top = Math.min(top, window.innerHeight - margin - height);
    } else {
      top = anchor.top - height - gap;
    }

    top = Math.max(top, margin);

    setPopoverPos({
      top,
      left,
    });
  }, [hoveredOrder]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === prevSearchRef.current) return undefined;

    const timer = setTimeout(() => {
      prevSearchRef.current = trimmed;
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const hasDateRange = Boolean(appliedFromDate && appliedToDate);
    getOrderListing({
      status: status || "",
      search: debouncedSearch || "",
      page,
      limit: pageSize,
      fromDate: appliedFromDate || "",
      toDate: appliedToDate || "",
      dateFilterType: hasDateRange ? dateFilterType : "",
    }).finally(() => {
      setInitialLoadDone(true);
    });
  }, [
    getOrderListing,
    debouncedSearch,
    status,
    page,
    pageSize,
    appliedFromDate,
    appliedToDate,
    dateFilterType,
  ]);

  const handlePillFilterChange = (key) => {
    const range = getDateRange(key);

    setDateFilter(key);

    // Clear custom date inputs
    setFromDate("");
    setToDate("");

    // Apply selected predefined date range
    setAppliedFromDate(range.fromDate);
    setAppliedToDate(range.toDate);

    // Reset pagination
    setPage(1);
  };

  const handleFromDateChange = (value) => {
    setFromDate(value);

    if (!value || !toDate) {
      setDateFilter("custom");

      setAppliedFromDate("");
      setAppliedToDate("");

      return;
    }

    if (value > toDate) {
      toast.error("From Date cannot be after To Date.");

      setFromDate("");
      setAppliedFromDate("");
      setAppliedToDate("");
      setDateFilter("all");
      setPage(1);

      return;
    }

    const from = new Date(`${value}T00:00:00`);

    const to = new Date(`${toDate}T23:59:59.999`);

    setAppliedFromDate(from.toISOString());
    setAppliedToDate(to.toISOString());

    setDateFilter("custom");

    setPage(1);
  };

  const handleToDateChange = (value) => {
    setToDate(value);

    if (!value || !fromDate) {
      setDateFilter("custom");

      setAppliedFromDate("");
      setAppliedToDate("");

      return;
    }

    if (fromDate > value) {
      toast.error("To Date cannot be before From Date.");

      setToDate("");
      setAppliedFromDate("");
      setAppliedToDate("");
      setDateFilter("all");
      setPage(1);

      return;
    }

    const from = new Date(`${fromDate}T00:00:00`);

    const to = new Date(`${value}T23:59:59.999`);

    setAppliedFromDate(from.toISOString());
    setAppliedToDate(to.toISOString());

    setDateFilter("custom");

    setPage(1);
  };

  const clearDates = () => {
    setFromDate("");
    setToDate("");

    setAppliedFromDate("");
    setAppliedToDate("");

    setDateFilter("all");

    setPage(1);
  };

  const dateCounts = {
    all: Number(orderSummary?.allOrders ?? 0),

    today: Number(orderSummary?.todayOrders ?? 0),

    week: Number(orderSummary?.thisWeekOrders ?? 0),

    month: Number(orderSummary?.thisMonthOrders ?? 0),
  };

  const DATE_FILTERS = [
    {
      key: "all",
      label: "All",
    },
    {
      key: "today",
      label: "Today",
    },
    {
      key: "week",
      label: "This week",
    },
    {
      key: "month",
      label: "This month",
    },
  ];

  const totalItems = Number(meta?.totalItems ?? 0);

  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));

  const currentPage = Math.min(page, totalPages);

  const start = (currentPage - 1) * pageSize;

  const paginated = Array.isArray(orders) ? orders : [];

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await getOrderListing({
        status: status || "",
        search: debouncedSearch || "",
        page: currentPage,
        limit: pageSize,
        fromDate: appliedFromDate || "",
        toDate: appliedToDate || "",
      });

      toast.success("Orders refreshed successfully");
    } catch (error) {
      // console.error("Failed to refresh orders:", error);
      toast.error("Failed to refresh orders");
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (order, newStatus) => {
    if (!newStatus || newStatus === order.orderStatus) {
      return;
    }

    setUpdatingId(order.id);

    try {
      await updateOrderStatus({
        id: order.id,
        status: newStatus,
      });

      toast.success(`Order ${order.orderId} marked as ${newStatus}`);

      await getOrderListing({
        status: status || "",
        search: debouncedSearch || "",
        page: currentPage,
        limit: pageSize,
        fromDate: appliedFromDate || "",
        toDate: appliedToDate || "",
      });
    } catch (error) {
      console.error("Failed to update order status:", error);

      toast.error(
        error?.response?.data?.message || "Failed to update order status",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const getPageNumbers = () => {
    const pages = [];

    const windowSize = 1;

    const addRange = (from, to) => {
      for (let i = from; i <= to; i++) {
        pages.push(i);
      }
    };

    if (totalPages <= 7) {
      addRange(1, totalPages);

      return pages;
    }

    pages.push(1);

    const left = Math.max(2, currentPage - windowSize);

    const right = Math.min(totalPages - 1, currentPage + windowSize);

    if (left > 2) {
      pages.push("ellipsis-left");
    }

    addRange(left, right);

    if (right < totalPages - 1) {
      pages.push("ellipsis-right");
    }

    pages.push(totalPages);

    return pages;
  };

  if (!initialLoadDone) {
    return <Loader text="Loading order history lists..." />;
  }

  return (
    <div className="relative p-4 sm:px-2 lg:p-5 space-y-4 bg-gray-50 dark:bg-slate-950">
      <PageStyles />

      {/* HEADER */}
      <div className="relative z-[10000] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-slate-100 tracking-tight">
            Order Management
          </h1>

          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Track orders, delivery &amp; status:</span>

            <span className="text-blue-600 dark:text-blue-400 font-medium">
              Total Order Count: {dateCounts.all}
            </span>
          </p>
        </div>

        {/* TOOLBAR — every control is exactly h-10 and vertically centred */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative w-full sm:w-64 lg:w-72">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
              }}
              placeholder="Search orders..."
              className="w-full h-10 pl-9 pr-3 text-sm rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="h-10 cursor-pointer px-4 flex items-center gap-2 rounded-lg shrink-0 whitespace-nowrap bg-blue-600 text-white text-sm font-medium border border-blue-600 hover:bg-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => navigate("/dashboard/orders/add-offline-orders")}
              disabled={refreshing}
              className="h-10 cursor-pointer px-4 flex items-center gap-2 rounded-lg shrink-0 whitespace-nowrap bg-white dark:bg-slate-900 text-gray-800 dark:text-slate-200 text-sm font-medium border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <SquarePen size={16} />
              Add Offline Order
            </button>

            <div className={EXPORT_WRAPPER_CLASS}>
              <ExportExcelButton type="orders" />
            </div>
          </div>
        </div>
      </div>

      {/* DATE FILTER + STATUS */}
      <div className="relative z-40 bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm p-3">
        {/* items-end → status dropdown sits on the same line as From / To inputs */}
        <div className="flex items-end gap-3 futuristic-scroll">
          {/* display:contents keeps layout identical; the wrapper only listens
              for clicks so the whole From / To field opens the calendar */}
          <div className="contents date-click-area" onClick={openDatePicker}>
            <DateFilter
              filters={DATE_FILTERS.map((f) => ({
                ...f,
                count: dateCounts[f.key],
              }))}
              activeFilter={dateFilter}
              onFilterChange={handlePillFilterChange}
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={handleFromDateChange}
              onToDateChange={handleToDateChange}
              onClear={fromDate || toDate ? clearDates : undefined}
              dateFilterType={dateFilterType}
              onDateTypeChange={(value) => {
                setDateFilterType(value);
                setPage(1);
              }}
              dateTypeOptions={[
                { value: "createdAt", label: "Created Date" },
                { value: "deliveryDate", label: "Delivery Date" },
              ]}
              bare
            />
          </div>

          <div className="ml-auto flex shrink-0 items-end gap-3">
            <div className="w-px h-10 shrink-0 bg-gray-100 dark:bg-slate-800" />

            {/* STATUS FILTER */}
            <div className="relative z-100 shrink-0">
              <p className="mb-1 text-[11px] leading-4 text-gray-500 dark:text-slate-400">
                Order status
              </p>

              <SplitButton
                variant="outline"
                className="w-40"
                onClick={() => {}}
                menuContent={
                  <>
                    <SplitButtonItem
                      onClick={() => {
                        setStatus("");
                        setPage(1);
                      }}
                    >
                      <div className="flex w-full h-full items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />

                          <span>All Statuses</span>
                        </div>

                        {status === "" && (
                          <span className="text-blue-600 dark:text-blue-400">✓</span>
                        )}
                      </div>
                    </SplitButtonItem>

                    {ORDER_STATUSES.map((item) => (
                      <SplitButtonItem
                        key={item}
                        onClick={() => {
                          setStatus(item);
                          setPage(1);
                        }}
                      >
                        <div className="flex w-full h-full items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                STATUS_DOT[item] || "bg-gray-400"
                              }`}
                            />

                            <span>
                              {item
                                .replaceAll("_", " ")
                                .toLowerCase()
                                .replace(/\b\w/g, (c) => c.toUpperCase())}
                            </span>
                          </div>

                          {status === item && (
                            <span className="text-blue-600 dark:text-blue-400">✓</span>
                          )}
                        </div>
                      </SplitButtonItem>
                    ))}
                  </>
                }
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status
                        ? STATUS_DOT[status] || "bg-gray-400"
                        : "bg-gray-400"
                    }`}
                  />

                  <span>
                    {status
                      ? status
                          .replaceAll("_", " ")
                          .toLowerCase()
                          .replace(/\b\w/g, (c) => c.toUpperCase())
                      : "All Statuses"}
                  </span>
                </div>
              </SplitButton>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE CARD */}
      <div className="order-table-card relative bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 overflow-visible">
        {loading && (
          <div className="pointer-events-none absolute inset-0 z-[1010] flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px] dark:bg-slate-900/60">
            <div className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Loader2 size={14} className="animate-spin text-blue-600 dark:text-blue-400" />
              Loading orders...
            </div>
          </div>
        )}
        {/* MOBILE VIEW */}
        <div className="block sm:hidden divide-y divide-gray-100 dark:divide-slate-800 max-h-[70vh] overflow-y-auto futuristic-scroll">
          {paginated.length === 0 ? (
            <EmptyState />
          ) : (
            paginated.map((o, idx) => (
              <div key={o.orderId} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 dark:text-slate-500 shrink-0">
                        #{start + idx + 1}
                      </span>

                      <h3 className="font-medium text-gray-900 dark:text-slate-100 truncate">
                        {o.orderId}
                      </h3>
                    </div>

                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                      {formatDate(o.deliveryDate)}
                    </p>

                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <StatusSelect
                        order={o}
                        onChange={handleStatusChange}
                        disabled={updatingId === o.id}
                        className="w-36"
                      />
                    </div>
                  </div>

                  <img
                    src={resolveFirebaseUrl({
                      folderName: "productImages",
                      fileName:
                        o?.orderItems?.[0]?.product?.product_images?.[0],
                    })}
                    alt="Product"
                    className="w-14 h-14 rounded-lg object-cover shrink-0 border border-gray-100 dark:border-slate-800"
                  />
                </div>

                <div className="mt-3 text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                  <p className="font-medium text-gray-700 dark:text-slate-300">
                    {o.user?.customer_name}
                  </p>

                  <p>{o.user?.phone_num}</p>

                  <p>
                    {[o.shippingAddress?.apartment, o.shippingAddress?.locality]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                <button
                  onClick={() =>
                    navigate(`/dashboard/orders/orderDetails/${o.id}`)
                  }
                  className="mt-3 w-full py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-1.5"
                >
                  <Eye size={13} />
                  View details
                </button>
              </div>
            ))
          )}
        </div>

        {/* DESKTOP TABLE — compact rows, light font weights */}
        <div className="hidden sm:block max-h-[calc(100vh-250px)] overflow-x-auto overflow-y-auto futuristic-scroll">
          <table className="w-full table-fixed text-[13px] text-gray-700 dark:text-slate-300">
            <thead
              className="order-table-head sticky top-0"
              style={{ zIndex: "1000" }}
            >
              <tr className="border-b border-transparent">
                <th className={`w-12 ${TH_CLASS}`}>Sl No.</th>
                <th className={`w-32 ${TH_CLASS}`}>Order ID</th>
                <th className={`w-14 ${TH_CLASS}`}>Image</th>
                <th className={`w-[72px] ${TH_CLASS}`}>Total</th>
                <th className={`w-48 ${TH_CLASS}`}>Customer</th>
                <th className={`w-[168px] ${TH_CLASS}`}>Order Status</th>
                <th className={`w-32 ${TH_CLASS}`}>Payment Status</th>
                <th className={`w-24 ${TH_CLASS}`}>Payment Mode</th>
                <th className={`w-32 ${TH_CLASS}`}>Delivery Slot</th>
                <th className={`w-[104px] ${TH_CLASS}`}>Delivery Date</th>
                <th className={`w-20 ${TH_CLASS}`}>Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <EmptyState />
                  </td>
                </tr>
              ) : (
                paginated.map((o, idx) => (
                  <tr key={o.orderId} className="order-row hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <td className="px-2.5 py-1.5 text-gray-400 dark:text-slate-500">
                      {start + idx + 1}
                    </td>

                    <td
                      className="px-2.5 py-1.5 text-gray-900 dark:text-slate-100 whitespace-nowrap overflow-hidden text-ellipsis cursor-default"
                      onMouseEnter={(e) => showPopover(e, o, "orderId")}
                      onMouseLeave={hidePopover}
                    >
                      <span className="block truncate">{o.orderId}</span>
                    </td>

                    <td className="px-2.5 py-1.5">
                      <img
                        src={resolveFirebaseUrl({
                          folderName: "productImages",
                          fileName:
                            o?.orderItems?.[0]?.product?.product_images?.[0],
                        })}
                        alt="Product"
                        className="w-8 h-8 rounded-md object-cover border border-gray-100 dark:border-slate-800"
                      />
                    </td>

                    <td className="px-2.5 py-1.5 text-gray-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                      ₹{o.orderTotal}
                    </td>

                    <td
                      className="px-2.5 py-1.5 cursor-default"
                      onMouseEnter={(e) => showAddressPopover(e, o, "customer")}
                      onMouseLeave={hidePopover}
                    >
                      <p className="truncate text-[13px] leading-4 text-gray-900 dark:text-slate-100">
                        {o.user?.customer_name}
                      </p>

                      <p className="mt-0.5 truncate text-xs leading-4 text-gray-500 dark:text-slate-400">
                        {[
                          o.user?.phone_num,
                          [
                            o.shippingAddress?.apartment,
                            o.shippingAddress?.locality,
                          ]
                            .filter(Boolean)
                            .join(", "),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>

                    <td className="px-2.5 py-1.5 align-middle">
                      <StatusSelect
                        order={o}
                        onChange={handleStatusChange}
                        disabled={updatingId === o.id}
                        className="w-36"
                      />
                    </td>

                    <td className="px-2.5 py-1.5 whitespace-nowrap">
                      <PaymentStatusBadge status={o.paymentStatus} />
                    </td>

                    <td className="px-2.5 py-1.5 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          o.paymentMode === "PG"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : o.paymentMode === "COD"
                              ? "text-blue-900 dark:text-blue-300"
                              : "text-gray-700 dark:text-slate-300"
                        }`}
                      >
                        {o.paymentMode === "PG"
                          ? "Paid"
                          : o.paymentMode === "COD"
                            ? "COD"
                            : o.paymentMode || "-"}
                      </span>
                    </td>

                    <td
                      className="px-2.5 py-1.5 cursor-default"
                      onMouseEnter={(e) => showPopover(e, o, "deliverySlot")}
                      onMouseLeave={hidePopover}
                    >
                      {o.deliverySlot?.name ? (
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-md bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center shrink-0 overflow-hidden">
                            {o.deliverySlot?.icon ? (
                              <img
                                src={resolveFirebaseUrl({
                                  folderName: "public",
                                  fileName: o.deliverySlot.icon,
                                })}
                                alt={o.deliverySlot.name}
                                className="w-3.5 h-3.5 object-contain"
                              />
                            ) : (
                              <Clock3 size={11} className="text-blue-600 dark:text-blue-400" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <p className="text-xs leading-4 text-gray-800 dark:text-slate-200 truncate">
                              {o.deliverySlot.name}
                            </p>

                            {o.deliverySlot?.from && o.deliverySlot?.to && (
                              <p className="text-[11px] leading-4 text-gray-400 dark:text-slate-500 truncate">
                                {o.deliverySlot.from}–{o.deliverySlot.to}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-slate-500">—</span>
                      )}
                    </td>

                    <td className="px-2.5 py-1.5 whitespace-nowrap">
                      <p className="text-xs leading-4 text-gray-700 dark:text-slate-300">
                        {formatDateOnly(o.deliveryDate)}
                      </p>

                      <p className="text-[11px] leading-4 text-gray-400 dark:text-slate-500">
                        {formatTimeOnly(o.deliveryDate)}
                      </p>
                    </td>

                    <td className="px-2.5 py-1.5">
                      <button
                        onClick={() =>
                          navigate(`/dashboard/orders/orderDetails/${o.id}`)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 cursor-pointer text-xs font-normal rounded-md border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 transition"
                      >
                        <Eye size={12} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          
        </div>

        {/* PAGINATION */}
        <div className="border-t border-gray-100 dark:border-slate-800 px-4 sm:px-5 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
            <span>
              {totalItems === 0
                ? "No results"
                : `Showing ${start + 1}–${Math.min(
                    start + paginated.length,
                    totalItems,
                  )} of ${totalItems}`}
            </span>

            <label className="flex items-center gap-1.5">
              <span className="hidden md:inline">Rows per page</span>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));

                  setPage(1);
                }}
                className="cursor-pointer text-xs border border-gray-200 dark:border-slate-700 rounded-md px-1.5 py-1 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1">
            <PageButton
              onClick={() => setPage(1)}
              disabled={currentPage === 1}
              label="First page"
            >
              <ChevronsLeft size={14} />
            </PageButton>

            <PageButton
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              label="Previous page"
            >
              <ChevronLeft size={14} />
            </PageButton>

            <div className="flex items-center gap-1 mx-1">
              {getPageNumbers().map((p, i) =>
                typeof p === "number" ? (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    aria-current={p === currentPage ? "page" : undefined}
                    className={`min-w-8 h-8 px-1 cursor-pointer rounded-md text-xs font-medium transition ${
                      p === currentPage
                        ? "bg-blue-600 text-white"
                        : "text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {p}
                  </button>
                ) : (
                  <span
                    key={`${p}-${i}`}
                    className="w-8 h-8 flex items-center justify-center text-gray-300 dark:text-slate-600 text-xs"
                  >
                    …
                  </span>
                ),
              )}
            </div>

            <PageButton
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              label="Next page"
            >
              <ChevronRight size={14} />
            </PageButton>

            <PageButton
              onClick={() => setPage(totalPages)}
              disabled={currentPage >= totalPages}
              label="Last page"
            >
              <ChevronsRight size={14} />
            </PageButton>
          </div>
        </div>
      </div>

      {/* ADDRESS POPOVER */}
      {hoveredOrder && (
        <div
          ref={popoverRef}
          className="fixed z-[10001] w-72 bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-lg p-4 pointer-events-none transition-opacity duration-100"
          style={
            popoverPos
              ? {
                  top: popoverPos.top,
                  left: popoverPos.left,
                  opacity: 1,
                }
              : {
                  top: 0,
                  left: 0,
                  opacity: 0,
                }
          }
        >
          {hoveredOrder.type === "orderId" && (
            <>
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wide">
                Order ID
              </p>

              <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 break-all">
                {hoveredOrder.order.orderId}
              </p>

              <p className="text-xs text-gray-400 dark:text-slate-500">
                Created: {formatDate(hoveredOrder.order.createdAt)}
              </p>
            </>
          )}

          {hoveredOrder.type === "deliverySlot" && (
            <>
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wide">
                Delivery Slot
              </p>

              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center shrink-0">
                  {hoveredOrder.order.deliverySlot?.icon ? (
                    <img
                      src={resolveFirebaseUrl({
                        folderName: "public",
                        fileName: hoveredOrder.order.deliverySlot.icon,
                      })}
                      alt={hoveredOrder.order.deliverySlot.name}
                      className="w-4 h-4 object-contain"
                    />
                  ) : (
                    <Clock3 size={14} className="text-blue-600 dark:text-blue-400" />
                  )}
                </span>

                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                    {hoveredOrder.order.deliverySlot?.name || "—"}
                  </p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                    {hoveredOrder.order.deliveryDate
                      ? new Intl.DateTimeFormat("en-US", {
                          dateStyle: "medium",
                        }).format(new Date(hoveredOrder.order.deliveryDate))
                      : "—"}
                  </p>

                  {hoveredOrder.order.deliverySlot?.from &&
                    hoveredOrder.order.deliverySlot?.to && (
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                        {hoveredOrder.order.deliverySlot.from} -{" "}
                        {hoveredOrder.order.deliverySlot.to}
                      </p>
                    )}
                </div>
              </div>
            </>
          )}

          {hoveredOrder.type === "customer" && (
            <>
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wide mb-2">
                Delivery address
              </p>

              <p className="text-sm font-medium text-gray-900 dark:text-slate-100">
                {hoveredOrder.order.user?.customer_name}
              </p>

              <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                {hoveredOrder.order.user?.phone_num}
              </p>

              <p className="text-sm text-gray-600 dark:text-slate-300 mt-2 leading-relaxed">
                {[
                  hoveredOrder.order.shippingAddress?.apartment,
                  hoveredOrder.order.shippingAddress?.locality,
                  hoveredOrder.order.shippingAddress?.landmark,
                  hoveredOrder.order.shippingAddress?.city,
                  hoveredOrder.order.shippingAddress?.state,
                  hoveredOrder.order.shippingAddress?.pincode,
                ]
                  .filter(Boolean)
                  .join(", ") || "No address details available"}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/*
 * ---------------------------------------------------------
 * PAGE BUTTON
 * ---------------------------------------------------------
 */

const PageButton = ({ children, onClick, disabled, label }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="w-8 h-8 cursor-pointer rounded-md border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
  >
    {children}
  </button>
);

/*
 * ---------------------------------------------------------
 * STATUS SELECT
 * ---------------------------------------------------------
 */

const StatusSelect = ({
  order,
  onChange,
  disabled,
  className = "w-36 z-[999]",
}) => {
  return (
    <SplitButton
      variant="outline"
      disabled={disabled}
      className={className}
      onClick={() => {}}
      menuContent={
        <>
          {ORDER_STATUSES.map((status) => (
            <SplitButtonItem
              key={status}
              onClick={() => onChange(order, status)}
            >
              <div className="flex w-full h-full items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      STATUS_DOT[status] || "bg-gray-400"
                    }`}
                  />

                  <span className="capitalize">
                    {status.replaceAll("_", " ").toLowerCase()}
                  </span>
                </div>

                {order.orderStatus === status && (
                  <span className="text-blue-600 dark:text-blue-400">✓</span>
                )}
              </div>
            </SplitButtonItem>
          ))}
        </>
      }
    >
      <div className="flex items-center gap-2">
        {disabled ? (
          <Loader2 size={11} className="animate-spin text-gray-500 dark:text-slate-400" />
        ) : (
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              STATUS_DOT[order.orderStatus] || "bg-gray-400"
            }`}
          />
        )}

        <span>
          {order.orderStatus
            ?.replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (c) => c.toUpperCase())}
        </span>
      </div>
    </SplitButton>
  );
};

const PaymentStatusBadge = ({ status }) => {
  const config = PAYMENT_STATUS_STYLES[status] || {
    dot: "bg-gray-400",
    badge:
      "bg-gray-50 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  };

  const label = status
    ? status
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : "Unknown";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${config.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {label}
    </span>
  );
};

/*
 * ---------------------------------------------------------
 * EMPTY STATE
 * ---------------------------------------------------------
 */

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center gap-2 py-16 text-gray-400 dark:text-slate-500">
    <PackageSearch size={32} className="text-gray-300 dark:text-slate-600" />

    <p className="text-sm font-medium text-gray-500 dark:text-slate-400">No orders found</p>

    <p className="text-xs text-gray-400 dark:text-slate-500">
      Try adjusting your search or filters
    </p>
  </div>
);

export default Order;
