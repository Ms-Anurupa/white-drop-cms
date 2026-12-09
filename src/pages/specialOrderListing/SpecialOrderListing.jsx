import { useEffect, useRef, useState } from "react";
import specialOrderStore from "@/zustand/Store/specialOrderStore";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  UserRound,
  Phone,
  CreditCard,
  Eye,
  RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Loader from "@/components/Loader";

const SpecialOrderListing = () => {
  const navigate = useNavigate();
  const specialOrder = specialOrderStore((state) => state.specialOrder);
  const getSpecialOrderRequests = specialOrderStore(
    (state) => state.getSpecialOrderRequests,
  );
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const prevSearchRef = useRef("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dateFilter, setDateFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const orders = Array.isArray(specialOrder?.list) ? specialOrder.list : [];
  const pagination = specialOrder?.pagination || {};
  const total = Number(pagination?.totalItems || 0);
  const totalPages = Math.max(
    1,
    Number(pagination?.totalPages || Math.ceil(total / limit)),
  );

  useEffect(() => {
    const fetchSpecialOrders = async () => {
      try {
        setLoading(true);

        await getSpecialOrderRequests({
          search,
          page,
          limit,
          dateFilter,
          startDate,
          endDate,
        });
      } catch (error) {
        console.error("Failed to fetch special orders:", error);
      } finally {
        setLoading(false);
        setInitialLoadDone(true);
      }
    };

    fetchSpecialOrders();
  }, [
    getSpecialOrderRequests,
    search,
    page,
    limit,
    dateFilter,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    const timer = setTimeout(() => {
      if (prevSearchRef.current !== trimmed) {
        prevSearchRef.current = trimmed;
        setSearch(trimmed);
        setPage(1);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSearch = (value) => {
    setSearchInput(value);
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await getSpecialOrderRequests({
        search,
        page,
        limit,
        dateFilter,
        startDate,
        endDate,
      });
      toast.success("Special orders refreshed");
    } catch {
      toast.error("Unable to refresh special orders");
    } finally {
      setRefreshing(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    switch (status?.toUpperCase()) {
      case "APPROVED":
        return "bg-green-50 text-green-600 border-green-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800";

      case "PENDING":
        return "bg-yellow-50 text-yellow-600 border-yellow-100 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800";

      case "REJECTED":
        return "bg-red-50 text-red-600 border-red-100 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800";

      case "CANCELLED":
        return "bg-gray-50 text-gray-600 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

      default:
        return "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800";
    }
  };

  const getItemCount = (order) => {
    if (!Array.isArray(order?.cart)) return 0;

    return order.cart.reduce(
      (totalQty, cartItem) => totalQty + Number(cartItem?.qty || 0),
      0,
    );
  };

  const getProductCount = (order) => {
    if (!Array.isArray(order?.cart)) return 0;

    return order.cart.length;
  };

  const fromRecord = total > 0 ? (page - 1) * limit + 1 : 0;

  const toRecord = total > 0 ? Math.min(page * limit, total) : 0;

  if (!initialLoadDone) {
    return <Loader text="Loading special orders..." />;
  }

  return (
    <div className="min-h-full bg-gray-50 dark:bg-slate-950 p-4 sm:p-6">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-800 dark:text-slate-100">
            Special Orders
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage and review special order requests
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-blue-100 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3 py-1.5">
          <span className="text-xs font-medium text-blue-600 dark:text-blue-300">
            Total Orders
          </span>

          <span className="text-sm font-semibold text-blue-700 dark:text-blue-200">
            {total}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="relative w-full lg:w-80">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />

            <input
              type="text"
              value={searchInput}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search special orders..."
              className="
                h-10
                w-full
                rounded-lg
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                pl-9
                pr-3
                text-sm
                text-gray-700
                dark:text-slate-100
                placeholder:text-gray-400
                dark:placeholder:text-slate-500
                outline-none
                focus:border-blue-400
                focus:ring-1
                focus:ring-blue-100
                dark:focus:ring-blue-500/20
              "
            />
          </div>

          {/* Date Filters & Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="
                inline-flex
                h-10
                cursor-pointer
                items-center
                gap-1.5
                rounded-lg
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                px-3
                text-sm
                font-medium
                text-gray-700
                dark:text-slate-200
                transition
                hover:bg-gray-50
                dark:hover:bg-slate-700
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="
                h-10
                cursor-pointer
                rounded-lg
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                px-3
                text-sm
                text-gray-600
                dark:text-slate-200
                outline-none
              "
            >
              <option value="">All Dates</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>

            <div
              onClick={(e) => {
                const input =
                  e.currentTarget.querySelector('input[type="date"]');
                try {
                  input?.showPicker?.();
                } catch {
                  input?.focus();
                }
              }}
            >
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="
                  cursor-pointer
                  h-10
                  rounded-lg
                  border
                  border-gray-200
                  dark:border-slate-700
                  bg-white
                  dark:bg-slate-800
                  px-3
                  text-sm
                  text-gray-600
                  dark:text-slate-200
                  dark:[color-scheme:dark]
                  outline-none
                "
              />
            </div>

            <div
              onClick={(e) => {
                const input =
                  e.currentTarget.querySelector('input[type="date"]');
                try {
                  input?.showPicker?.();
                } catch {
                  input?.focus();
                }
              }}
            >
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="
                  cursor-pointer
                  h-10
                  rounded-lg
                  border
                  border-gray-200
                  dark:border-slate-700
                  bg-white
                  dark:bg-slate-800
                  px-3
                  text-sm
                  text-gray-600
                  dark:text-slate-200
                  dark:[color-scheme:dark]
                  outline-none
                "
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1400px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/70">
                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Sl No.
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Customer
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Contact
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Product
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Qty
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Total
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Payment
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Date
                </th>

                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-slate-300">
                  Status
                </th>

                <th className="w-16 px-2.5 py-2.5 mr-6 text-left text-xs font-semibold text-gray-500 dark:text-slate-400">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                Array.from({ length: limit > 8 ? 8 : limit }).map(
                  (_, index) => (
                    <tr
                      key={index}
                      className="border-b border-gray-100 dark:border-slate-800"
                    >
                      {Array.from({ length: 10 }).map((__, cellIndex) => (
                        <td key={cellIndex} className="px-4 py-3">
                          <div
                            className={`h-3 animate-pulse rounded bg-gray-100 dark:bg-slate-800 ${
                              cellIndex === 0
                                ? "w-6"
                                : cellIndex === 1
                                  ? "w-32"
                                  : "w-16"
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  ),
                )
              ) : orders.length > 0 ? (
                orders.map((order, index) => {
                  const customerName = order?.user?.customer_name || "-";

                  const phone = order?.user?.phone_num || "-";

                  const firstItem = order?.cart?.[0]?.item;

                  const itemCount = getItemCount(order);

                  const productCount = getProductCount(order);

                  return (
                    <tr
                      key={order?.id || index}
                      className="
                        border-b
                        border-gray-100
                        dark:border-slate-800
                        transition
                        hover:bg-gray-50
                        dark:hover:bg-slate-800/60
                      "
                    >
                      {/* Sl No */}
                      <td className="px-4 py-3 text-gray-500 dark:text-slate-400">
                        {(page - 1) * limit + index + 1}
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="
                              flex
                              h-8
                              w-8
                              shrink-0
                              items-center
                              justify-center
                              rounded-full
                              bg-blue-50
                              dark:bg-blue-950/60
                              text-blue-600
                              dark:text-blue-400
                            "
                          >
                            <UserRound size={15} />
                          </div>

                          <div>
                            <div className="font-medium text-gray-700 dark:text-slate-200">
                              {customerName}
                            </div>

                            <div className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
                              CUSTOMER
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 whitespace-nowrap text-gray-600 dark:text-slate-300">
                          <Phone
                            size={14}
                            className="text-gray-400 dark:text-slate-500"
                          />

                          {phone}
                        </div>
                      </td>

                      {/* Product */}
                      <td className="px-4 py-3">
                        <div className="max-w-[280px]">
                          <div className="font-medium text-gray-700 dark:text-slate-200">
                            {firstItem?.product_name || "-"}
                          </div>

                          <div className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                            {firstItem?.quantity
                              ? `${firstItem.quantity} ${firstItem.unit || ""}`
                              : "-"}
                          </div>

                          {productCount > 1 && (
                            <div className="mt-1 text-xs text-blue-600 dark:text-blue-400">
                              + {productCount - 1} more product
                              {productCount - 1 !== 1 ? "s" : ""}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Qty */}
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                        {itemCount}
                      </td>

                      {/* Total */}
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-800 dark:text-slate-100">
                        ₹{Number(order?.orderTotal || 0).toFixed(2)}
                      </td>

                      {/* Payment */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <CreditCard
                            size={14}
                            className="text-gray-400 dark:text-slate-500"
                          />

                          <span className="text-sm font-medium text-gray-600 dark:text-slate-300">
                            {order?.paymentMode || "-"}
                          </span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="text-gray-600 dark:text-slate-300">
                          {formatDate(order?.createdAt)}
                        </div>

                        <div className="mt-1 text-xs text-gray-400 dark:text-slate-500">
                          {formatTime(order?.createdAt)}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <span
                          className={`
                            inline-flex
                            rounded-full
                            border
                            px-2.5
                            py-1
                            text-xs
                            font-medium
                            ${getStatusClass(order?.status)}
                          `}
                        >
                          {order?.status || "PENDING"}
                        </span>
                      </td>

                      <td className="px-2.5 py-2.5 pr-6 m-6">
                        <button
                          onClick={() =>
                            navigate(
                              `/dashboard/special-orders/specialOrderDetails/${order.id}`,
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1.5 cursor-pointer text-xs font-medium rounded-md border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 transition"
                        >
                          <Eye size={12} />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="9"
                    className="px-4 py-12 text-center text-sm text-gray-400 dark:text-slate-500"
                  >
                    No special orders found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 dark:border-slate-800 px-4 py-3 sm:flex-row">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <span>Rows:</span>

            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="
                h-8
                cursor-pointer
                rounded-md
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                text-gray-700
                dark:text-slate-200
                px-2
                text-sm
                outline-none
              "
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>

            <span>
              {total > 0
                ? `${fromRecord}-${toRecord} of ${total}`
                : "0 records"}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* First */}
            <button
              type="button"
              disabled={page === 1 || loading}
              onClick={() => setPage(1)}
              className="
                flex
                h-8
                w-8
                cursor-pointer
                items-center
                justify-center
                rounded-md
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                text-gray-500
                dark:text-slate-400
                hover:bg-gray-50
                dark:hover:bg-slate-700
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <ChevronsLeft size={16} />
            </button>

            {/* Previous */}
            <button
              type="button"
              disabled={page === 1 || loading}
              onClick={() => setPage((prev) => prev - 1)}
              className="
                flex
                h-8
                w-8
                cursor-pointer
                items-center
                justify-center
                rounded-md
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                text-gray-500
                dark:text-slate-400
                hover:bg-gray-50
                dark:hover:bg-slate-700
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <ChevronLeft size={16} />
            </button>

            <span className="px-3 text-sm text-gray-600 dark:text-slate-300">
              {page} / {totalPages}
            </span>

            {/* Next */}
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => prev + 1)}
              className="
                flex
                h-8
                w-8
                cursor-pointer
                items-center
                justify-center
                rounded-md
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                text-gray-500
                dark:text-slate-400
                hover:bg-gray-50
                dark:hover:bg-slate-700
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <ChevronRight size={16} />
            </button>

            {/* Last */}
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(totalPages)}
              className="
                flex
                h-8
                w-8
                cursor-pointer
                items-center
                justify-center
                rounded-md
                border
                border-gray-200
                dark:border-slate-700
                bg-white
                dark:bg-slate-800
                text-gray-500
                dark:text-slate-400
                hover:bg-gray-50
                dark:hover:bg-slate-700
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <ChevronsRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpecialOrderListing;
