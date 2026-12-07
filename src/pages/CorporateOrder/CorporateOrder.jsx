/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  PackageSearch,
  Building2,
  Plus,
  RotateCcw,
  EyeIcon,
  RefreshCw,
  Undo2,
  Pencil,
  X,
  Loader2,
  ReceiptText
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import corporateDataStore from "../../zustand/Store/corporateDataStore";
import Loader from "../../components/Loader";
import { toast } from "react-toastify";
import ExportExcelButton from "@/components/ExportExcelButton";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const DELIVERY_STATUS_STYLES = {
  PLACED: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  PROCESSING: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  INTRANSIT: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  DELIVERED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
  CANCELLED: "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300",
};

const DELIVERY_STATUS_DOT = {
  PLACED: "bg-blue-500",
  PROCESSING: "bg-amber-500",
  INTRANSIT: "bg-indigo-500",
  DELIVERED: "bg-emerald-500",
  FAILED: "bg-red-500",
  CANCELLED: "bg-gray-400",
};

const PAYMENT_STATUS_STYLES = {
  COMPLETE: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  POSTPAID: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
  PENDING: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  FAILED: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300",
};

const PAYMENT_STATUS_DOT = {
  COMPLETE: "bg-emerald-500",
  POSTPAID: "bg-purple-500",
  PENDING: "bg-amber-500",
  FAILED: "bg-red-500",
};

const DATE_FILTERS = [
  { key: "all", label: "All orders" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
];

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

// Scoped, "futuristic" scrollbar — a slim rounded track with a
// blue → indigo gradient thumb that brightens on hover. Applied via the
// `.futuristic-scroll` class on whichever element needs to scroll.
const ScrollbarStyle = () => (
  <style>{`
    .futuristic-scroll {
      scrollbar-width: thin;
      scrollbar-color: #6366f1 #eef2ff;
    }
    .futuristic-scroll::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    .futuristic-scroll::-webkit-scrollbar-track {
      background: #eef2ff;
      border-radius: 999px;
    }
    .futuristic-scroll::-webkit-scrollbar-thumb {
      background: linear-gradient(180deg, #60a5fa, #6366f1);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: padding-box;
      transition: background 0.2s ease;
    }
    .futuristic-scroll::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(180deg, #3b82f6, #4f46e5);
      background-clip: padding-box;
      box-shadow: 0 0 6px rgba(99, 102, 241, 0.6);
    }
    .futuristic-scroll::-webkit-scrollbar-corner {
      background: transparent;
    }
    .dark .futuristic-scroll {
      scrollbar-color: #6366f1 #0f172a;
    }
    .dark .futuristic-scroll::-webkit-scrollbar-track {
      background: #0f172a;
    }
  `}</style>
);

// ── quick-range date helpers (pure, no component state needed) ──
const toYMD = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const getQuickRangeDates = (filter) => {
  const now = new Date();

  if (filter === "today") {
    const ymd = toYMD(now);
    return { from: ymd, to: ymd };
  }
  if (filter === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 6); // inclusive of today = 7 days
    return { from: toYMD(weekAgo), to: toYMD(now) };
  }
  if (filter === "month") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toYMD(monthStart), to: toYMD(now) };
  }
  return { from: "", to: "" };
};

const CorporateOrder = () => {
  const navigate = useNavigate();

  const getCorporateOrders = corporateDataStore(
    (state) => state.getCorporateOrders,
  );
  const corporateOrderLists = corporateDataStore(
    (state) => state.corporateOrderLists,
  );
  const corporateOrderPagination = corporateDataStore(
    (state) => state.corporateOrderPagination,
  );
  const getCorporateInvoice = corporateDataStore(
    (state) => state.getCorporateInvoice,
  );
  const corporateOrderMeta = corporateDataStore(
    (state) => state.corporateOrderMeta,
  );
  const dateCounts = corporateOrderMeta?.dateCounts ?? {
    all: 0,
    today: 0,
    week: 0,
    month: 0,
  };

  // ── search + filters (all sent to the server as search params) ──
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const prevSearchRef = useRef("");
  const [deliveryStatus, setDeliveryStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [openMenu, setOpenMenu] = useState(null); // orderId whose invoice dropdown is open
  const [dateFilter, setDateFilter] = useState("all");
  const [hoveredOrder, setHoveredOrder] = useState(null); // { order, anchor }
  const [popoverPos, setPopoverPos] = useState(null);
  const popoverRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const orders = corporateOrderLists || [];
  const [invoiceLoading, setInvoiceLoading] = useState({
    view: null,
    download: null,
    regenerate: null,
  });

  const showCompanyPopover = (e, order) => {
    const anchor = e.currentTarget.getBoundingClientRect();
    setPopoverPos(null);
    setHoveredOrder({ order, anchor });
  };

  const hideCompanyPopover = () => {
    setHoveredOrder(null);
    setPopoverPos(null);
  };

  useLayoutEffect(() => {
    if (!hoveredOrder || !popoverRef.current) return;

    const { anchor } = hoveredOrder;
    const { width, height } = popoverRef.current.getBoundingClientRect();
    const margin = 12;
    const gap = 8;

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

    setPopoverPos({ top, left });
  }, [hoveredOrder]);

  // close the invoice dropdown on outside click
  useEffect(() => {
    if (!openMenu) return;
    const handler = (e) => {
      if (!e.target.closest("[data-invoice-menu]")) setOpenMenu(null);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [openMenu]);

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

  // fetch whenever debounced search / filters / pageSize change — resets to page 1
  useEffect(() => {
    const { from, to } =
      dateFilter !== "all"
        ? getQuickRangeDates(dateFilter)
        : { from: fromDate, to: toDate };

    if ((from && !to) || (!from && to)) return;

    const loadOrders = async () => {
      try {
        setLoading(true);
        setPage(1);

        await getCorporateOrders({
          search: debouncedSearch,
          deliStatus: deliveryStatus,
          payStatus: paymentStatus,
          fromDate: from,
          toDate: to,
          page: 1,
          limit: pageSize,
        });
      } catch (error) {
        console.error("Failed to load corporate orders:", error);
        toast.error("Failed to load corporate orders");
      } finally {
        setLoading(false);
        setInitialLoadDone(true);
      }
    };

    loadOrders();
  }, [
    debouncedSearch,
    deliveryStatus,
    paymentStatus,
    fromDate,
    toDate,
    dateFilter,
    pageSize,
  ]);

  // plain page-change fetch (no debounce, no reset)
  useEffect(() => {
    if (page === 1) return;

    const { from, to } =
      dateFilter !== "all"
        ? getQuickRangeDates(dateFilter)
        : { from: fromDate, to: toDate };

    if ((from && !to) || (!from && to)) return;

    const loadPage = async () => {
      try {
        setLoading(true);

        await getCorporateOrders({
          search: debouncedSearch,
          deliStatus: deliveryStatus,
          payStatus: paymentStatus,
          fromDate: from,
          toDate: to,
          page,
          limit: pageSize,
        });
      } catch (error) {
        console.error("Failed to load corporate orders:", error);
        toast.error("Failed to load corporate orders");
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, [page]);

  const handlePillClick = (key) => {
    setDateFilter(key);
    setFromDate("");
    setToDate("");
  };

  const handleFromDateChange = (value) => {
    setFromDate(value);
    setDateFilter("all");
  };

  const handleToDateChange = (value) => {
    setToDate(value);
    setDateFilter("all");
  };

  const clearDates = () => {
    setFromDate("");
    setToDate("");
  };

  const hasOrders = orders.length > 0;
  const start = (page - 1) * pageSize;
  const isLastPage = orders.length < pageSize;

  const resetFilters = () => {
    prevSearchRef.current = "";
    setSearch("");
    setDebouncedSearch("");
    setDeliveryStatus("");
    setPaymentStatus("");
    setFromDate("");
    setToDate("");
    setDateFilter("all");
    setPage(1);
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);

      const { from, to } =
        dateFilter !== "all"
          ? getQuickRangeDates(dateFilter)
          : { from: fromDate, to: toDate };

      await getCorporateOrders({
        search: debouncedSearch,
        deliStatus: deliveryStatus,
        payStatus: paymentStatus,
        fromDate: from,
        toDate: to,
        page,
        limit: pageSize,
      });

      toast.success("Orders refreshed");
    } catch (error) {
      console.error("Failed to refresh orders:", error);
      toast.error("Failed to refresh orders");
    } finally {
      setLoading(false);
    }
  };

  //download invoice
  const handleViewInvoice = async (orderId) => {
    if (invoiceLoading.view === orderId) return;

    try {
      setInvoiceLoading((prev) => ({
        ...prev,
        view: orderId,
      }));

      // Wait for the invoice API to finish first
      const data = await getCorporateInvoice(orderId);

      // Validate the response
      if (!data?.signedUrl) {
        throw new Error("Invoice URL was not generated");
      }

      // Open the invoice only after successful loading
      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      console.error("Failed to view invoice:", err);

      toast.error(err?.message || "Failed to load invoice. Please try again.");
    } finally {
      setInvoiceLoading((prev) => ({
        ...prev,
        view: null,
      }));
    }
  };

  const handleDownloadInvoice = async (id, orderId) => {
    if (invoiceLoading.download === id) return;

    try {
      setInvoiceLoading((prev) => ({
        ...prev,
        download: id,
      }));

      const data = await getCorporateInvoice(id);

      const fileResponse = await fetch(data.signedUrl);

      if (!fileResponse.ok) {
        throw new Error("Failed to download invoice");
      }

      const pdfBlob = await fileResponse.blob();

      const url = window.URL.createObjectURL(pdfBlob);

      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice-${orderId}.pdf`;

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Failed to download invoice");
    } finally {
      setInvoiceLoading((prev) => ({
        ...prev,
        download: null,
      }));
    }
  };

  const handleRegenerateInvoice = async (orderId) => {
    if (invoiceLoading.regenerate === orderId) return;

    try {
      setInvoiceLoading((prev) => ({
        ...prev,
        regenerate: orderId,
      }));

      await getCorporateInvoice(orderId, true);

      toast.success("Invoice regenerated successfully");
    } catch (err) {
      toast.error("Failed to regenerate invoice");
    } finally {
      setInvoiceLoading((prev) => ({
        ...prev,
        regenerate: null,
      }));
    }
  };

  if (!initialLoadDone) return <Loader text="Loading corporate orders..." />;

  const handleDetailsNavigate = ((orderId)=>{
    navigate(`/dashboard/corporate-orders/details/${orderId}`)
  })

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50 px-4 py-3 gap-2 dark:bg-slate-950">
      <ScrollbarStyle />

      {/* ── HEADER ── */}
      <div className="shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="text-lg font-semibold text-gray-900 tracking-tight dark:text-slate-100">
            Corporate / Bulk Orders
          </h1>
          <span className="text-xs text-blue-600 font-medium dark:text-blue-400">
            Total: {corporateOrderPagination?.pagination?.totalCount ?? 0}
          </span>
          <button
            onClick={handleRefresh}
            className="h-8 px-2.5 cursor-pointer rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 transition flex items-center gap-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
          <ExportExcelButton type="corp-orders" />
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap sm:flex-nowrap gap-2 items-stretch sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, company, GST..."
              className="w-full h-8 pl-8 pr-3 text-xs rounded-lg bg-white border border-gray-200
                focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
            />
          </div>

          <button
            onClick={() =>
              navigate("/dashboard/corporate-orders/create-corporate-order")
            }
            className="h-8 px-3 flex items-center justify-center gap-1.5 rounded-lg shrink-0
              bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition
              whitespace-nowrap cursor-pointer"
          >
            <Building2 size={14} />
            Create Corporate Order
            <Plus size={12} />
          </button>
        </div>
      </div>

      {/* ── FILTER BAR — everything on one line on desktop ── */}
      <div className="shrink-0 bg-white rounded-xl border border-gray-100 shadow-sm px-3 py-2 flex flex-wrap xl:flex-nowrap items-center gap-2 overflow-x-auto futuristic-scroll dark:bg-slate-900 dark:border-slate-800">
        {/* date-range pills */}
        <div className="flex items-center gap-1.5 shrink-0">
          {DATE_FILTERS.map((f) => {
            const active = dateFilter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => handlePillClick(f.key)}
                className={`h-8 px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {f.label}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  {dateCounts[f.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden xl:block w-px h-6 bg-gray-100 shrink-0 dark:bg-slate-800" />

        {/* explicit from/to range */}
        <div className="flex items-center gap-1.5 shrink-0">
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
              className="h-8 rounded-lg border border-gray-200 px-2 text-xs text-gray-600 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500 dark:[color-scheme:dark]"
            />
          </div>
          <span className="text-gray-300 text-xs dark:text-slate-600">→</span>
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
              onChange={(e) => handleToDateChange(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 px-2 text-xs text-gray-600 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500 dark:[color-scheme:dark]"
            />
          </div>
          {(fromDate || toDate) && (
            <button
              onClick={clearDates}
              title="Clear dates"
              className="h-8 w-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="hidden xl:block w-px h-6 bg-gray-100 shrink-0 dark:bg-slate-800" />

        {/* status selects + actions */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0 xl:ml-auto">
          <select
            value={deliveryStatus}
            onChange={(e) => setDeliveryStatus(e.target.value)}
            className="cursor-pointer h-8 rounded-lg border border-gray-200 px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500"
            title="Delivery status"
          >
            <option value="">All delivery</option>
            <option value="PLACED">Placed</option>
            <option value="PROCESSING">Processing</option>
            <option value="INTRANSIT">In Transit</option>
            <option value="DELIVERED">Delivered</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="cursor-pointer h-8 rounded-lg border border-gray-200 px-2 text-xs outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-blue-500"
            title="Payment status"
          >
            <option value="">All payment</option>
            <option value="COMPLETE">Complete</option>
            <option value="PENDING">Pending</option>
            <option value="POSTPAID">Postpaid</option>
            <option value="FAILED">Failed</option>
          </select>

          <button
            onClick={resetFilters}
            className="h-8 px-2.5 cursor-pointer rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 transition flex items-center gap-1.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Undo2 size={14} />
            Reset
          </button>
        </div>
      </div>

      {/* ── TABLE CARD — fills all remaining vertical space ── */}
      <div className="relative flex-1 min-h-0 flex flex-col bg-white rounded-xl border border-gray-100 dark:bg-slate-900 dark:border-slate-800">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px] dark:bg-slate-900/60">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Loader2 size={14} className="animate-spin text-blue-600" />
              <span>Loading corporate orders...</span>
            </div>
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-auto futuristic-scroll">
          <table className="min-w-[1300px] w-full table-fixed text-xs">
            <thead className="bg-gray-100 sticky top-0 z-10 dark:bg-slate-800">
              <tr className="border-b border-gray-300 dark:border-slate-700">
                <th className="w-10 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 whitespace-nowrap dark:text-slate-400">
                  Sl No.
                </th>
                <th className="w-36 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 whitespace-nowrap dark:text-slate-400">
                  Order ID
                </th>
                <th className="w-40 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Company
                </th>
                <th className="w-24 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Product
                </th>
                <th className="w-14 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Qty
                </th>
                {/* <th className="w-16 px-2 py-2 text-left text-[11px] font-semibold text-gray-500">
                  Price/unit
                </th> */}
                <th className="w-20 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Total
                </th>
                <th className="w-24 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Delivery
                </th>
                <th className="w-24 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Payment
                </th>
                <th className="w-24 px-2 py-2 text-left text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Created
                </th>
                <th className="w-24 px-2 py-2 text-center text-[11px] font-semibold text-gray-500 dark:text-slate-400">
                  Invoice
                </th>
                {/* <th className="w-16 px-2 py-2 text-center text-[11px] font-semibold text-gray-500">
                  Action
                </th> */}
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-50 dark:bg-slate-900 dark:divide-slate-800">
              {!hasOrders ? (
                <tr>
                  <td colSpan={12}>
                    <EmptyState
                      onCreate={() =>
                        navigate(
                          "/dashboard/corporate-orders/create-corporate-order",
                        )
                      }
                    />
                  </td>
                </tr>
              ) : (
                orders.map((o, idx) => (
                  <tr
                    key={o.id}
                    className="transition hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-800/60"
                    title="Click to view more details"
                    onClick={() => handleDetailsNavigate(o.id)}
                  >
                    <td className="px-2 py-1.5 text-gray-400 dark:text-slate-500">
                      {start + idx + 1}
                    </td>

                    <td className="px-2 py-1.5 font-medium text-blue-900 truncate dark:text-blue-400">
                      {o.orderId}
                    </td>

                    <td
                      className="px-2 py-1.5 text-gray-700 cursor-default dark:text-slate-300"
                      onMouseEnter={(e) => showCompanyPopover(e, o)}
                      onMouseLeave={hideCompanyPopover}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Building2
                          size={12}
                          className="text-gray-400 shrink-0 dark:text-slate-500"
                        />
                        <span className="truncate font-medium">
                          {o.corpoAcc?.businessName}
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400 truncate dark:text-slate-400">
                        GST: {o.corpoAcc?.gstNo || "-"}
                      </p>
                    </td>

                    <td className="px-2 py-1.5 min-w-0">
                      <p className="font-medium text-gray-900 truncate dark:text-slate-100">
                        {o.orderDetails?.productName}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate dark:text-slate-400">
                        {o.orderDetails?.description}
                      </p>
                    </td>

                    <td className="px-2 py-1.5 text-gray-800 whitespace-nowrap dark:text-slate-200">
                      {o.orderDetails?.receivedQuantity}{" "}
                      {o.orderDetails?.receivedUnit}
                    </td>

                    {/* <td className="px-2 py-1.5 text-green-600 whitespace-nowrap">
                      {formatCurrency(o.orderDetails?.pricePerUnit)}
                    </td> */}

                    <td className="px-2 py-1.5 font-semibold text-green-900 whitespace-nowrap dark:text-emerald-400">
                      {formatCurrency(
                        o.orderDetails?.receivedTotalPrice == 0
                          ? o.orderDetails?.grandTotal
                          : o.orderDetails?.receivedTotalPrice,
                      )}
                    </td>

                    <td className="px-2 py-1.5">
                      <StatusPill
                        status={o.deliveryStatus}
                        styles={DELIVERY_STATUS_STYLES}
                        dots={DELIVERY_STATUS_DOT}
                      />
                    </td>

                    <td className="px-2 py-1.5">
                      <StatusPill
                        status={o.paymentStatus}
                        styles={PAYMENT_STATUS_STYLES}
                        dots={PAYMENT_STATUS_DOT}
                      />
                    </td>

                    <td className="px-2 py-1.5 text-gray-500 whitespace-nowrap text-[11px] dark:text-slate-400">
                      {formatDate(o.createdAt)}
                    </td>

                    {/* compact custom split button — replaces the old
                        oversized SplitButton component */}
                    <td className="px-2 py-1.5">
                      <div
                        className="relative inline-flex w-full justify-center"
                        data-invoice-menu
                      >
                        <div className="inline-flex rounded-md overflow-hidden shadow-sm">
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // Prevents row click
                              handleDetailsNavigate(o.id);
                            }}
                            disabled={invoiceLoading.view === o.id}
                            className="h-7 pl-2 pr-2 flex items-center gap-1 bg-blue-600 text-white text-[11px] font-medium hover:bg-blue-700 transition cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                            title="View invoice"
                          >
                            {invoiceLoading.view === o.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <EyeIcon size={12} />
                            )}

                            {invoiceLoading.view === o.id
                              ? "Loading..."
                              : "View"}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation(); // Prevents row click
                              setOpenMenu(openMenu === o.id ? null : o.id);
                            }}
                            className="h-7 w-6 flex items-center justify-center bg-blue-700 text-white hover:bg-blue-800 transition cursor-pointer border-l border-blue-500/40"
                            title="More invoice actions"
                          >
                            <ChevronDown size={12} />
                          </button>
                        </div>

                        {openMenu === o.id && (
                          <div
                            className="absolute right-0 top-full mt-1 w-36 bg-white border border-gray-100 rounded-lg shadow-lg py-1 z-20 text-left dark:bg-slate-800 dark:border-slate-700"
                            onClick={(e) => e.stopPropagation()} // Prevents clicks inside the menu from triggering the row
                          >
                            <button
                              disabled={invoiceLoading.regenerate === o.id}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevents row click
                                handleViewInvoice(o.id);
                                setOpenMenu(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              {invoiceLoading.regenerate === o.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <ReceiptText size={12} />
                              )}

                              {"View Invoice"}
                            </button>
                            <button
                              disabled={invoiceLoading.regenerate === o.id}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevents row click
                                handleRegenerateInvoice(o.id);
                                setOpenMenu(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              {invoiceLoading.regenerate === o.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <RotateCcw size={12} />
                              )}

                              {invoiceLoading.regenerate === o.id
                                ? "Regenerating..."
                                : "Regenerate"}
                            </button>
                            <button
                              disabled={invoiceLoading.download === o.id}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevents row click
                                handleDownloadInvoice(o.id, o.orderId);
                                setOpenMenu(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              {invoiceLoading.download === o.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Download size={12} />
                              )}

                              {invoiceLoading.download === o.id
                                ? "Downloading..."
                                : "Download"}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* <td className="px-2 py-1.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() =>
                            navigate(`/dashboard/corporate-orders/view/${o.id}`)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 transition cursor-pointer"
                          title="View"
                        >
                          <Eye size={14} />
                        </button>
                      </div>
                    </td> */}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION — always pinned to the bottom of the card */}
        <div className="shrink-0 border-t border-gray-100 px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 dark:border-slate-800">
          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
            <span>
              {orders.length === 0
                ? "No results"
                : `Showing ${start + 1}–${start + orders.length}`}
            </span>

            <label className="flex items-center gap-1.5">
              <span className="hidden md:inline">Rows per page</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="cursor-pointer text-xs border border-gray-200 rounded-md px-1.5 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 dark:text-slate-400">Page {page}</span>

            <PageButton
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              label="Previous page"
            >
              <ChevronLeft size={14} />
            </PageButton>

            <PageButton
              onClick={() => setPage((p) => p + 1)}
              disabled={isLastPage}
              label="Next page"
            >
              <ChevronRight size={14} />
            </PageButton>
          </div>
        </div>
      </div>

      {/* COMPANY DETAILS POPOVER */}
      {hoveredOrder && (
        <div
          ref={popoverRef}
          className="fixed z-50 w-80 bg-white border border-gray-100 rounded-xl shadow-lg p-4 pointer-events-none transition-opacity duration-100 dark:bg-slate-900 dark:border-slate-700"
          style={
            popoverPos
              ? { top: popoverPos.top, left: popoverPos.left, opacity: 1 }
              : { top: 0, left: 0, opacity: 0 }
          }
        >
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 dark:text-slate-400">
            Company details
          </p>
          <p className="text-sm font-medium text-gray-900 dark:text-slate-100">
            {hoveredOrder.order.corpoAcc?.businessName}
          </p>
          <p className="text-sm text-gray-500 mt-0.5 dark:text-slate-400">
            GST: {hoveredOrder.order.corpoAcc?.gstNo || "-"}
          </p>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed dark:text-slate-300">
            Address:{" "}
            {hoveredOrder.order.corpoAcc?.address ||
              "No address details available"}
          </p>
          {hoveredOrder.order.orderDetails?.notes && (
            <>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-3 mb-1 dark:text-slate-400">
                Notes
              </p>
              <p className="text-sm text-gray-600 leading-relaxed dark:text-slate-300">
                {hoveredOrder.order.orderDetails.notes}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const PageButton = ({ children, onClick, disabled, label }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="w-8 h-8 cursor-pointer rounded-md border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
  >
    {children}
  </button>
);

const StatusPill = ({ status, styles, dots }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
      styles[status] || "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${dots[status] || "bg-gray-400"}`}
    />
    {status || "UNKNOWN"}
  </span>
);

const EmptyState = ({ onCreate }) => (
  <div className="flex flex-col items-center justify-center gap-2 py-16 text-gray-400 dark:text-slate-500">
    <PackageSearch size={32} className="text-gray-300 dark:text-slate-600" />
    <p className="text-sm font-medium text-gray-500 dark:text-slate-300">
      No corporate orders found
    </p>
    <p className="text-xs text-gray-400 dark:text-slate-400">
      Try adjusting your search or filters
    </p>
    {onCreate && (
      <button
        onClick={onCreate}
        className="mt-3 cursor-pointer inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition"
      >
        <Plus size={14} />
        Create corporate order
      </button>
    )}
  </div>
);

export default CorporateOrder;
