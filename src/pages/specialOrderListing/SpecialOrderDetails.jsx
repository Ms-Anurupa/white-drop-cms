/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Phone,
  CreditCard,
  CalendarDays,
  Clock3,
  Package,
  Pencil,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import specialOrderStore from "@/zustand/Store/specialOrderStore";
import deliveryJobStore from "@/zustand/Store/deliveryJobStore";
import { resolveFirebaseUrl } from "@/utils/resolveUrl";

const SpecialOrderDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const specialOrderDetails = specialOrderStore(
    (state) => state.specialOrderDetails,
  );
  const getSpecialOrderDetails = specialOrderStore(
    (state) => state.getSpecialOrderDetails,
  );
  const approveAndUpdateSpecialRequest = specialOrderStore(
    (state) => state.approveAndUpdateSpecialRequest,
  );
  const deliverySlots = deliveryJobStore((state) => state.deliverySlots) || [];
  const getDeliverySlots = deliveryJobStore((state) => state.getDeliverySlots);
  const [paymentMode, setPaymentMode] = useState("");
  const [cart, setCart] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliverySlotId, setDeliverySlotId] = useState("");
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (id) {
      getSpecialOrderDetails(id);
    }
  }, [id, getSpecialOrderDetails]);

  useEffect(() => {
    getDeliverySlots().catch((error) => {
      console.error("Failed to fetch delivery slots:", error);
    });
  }, [getDeliverySlots]);

  useEffect(() => {
    if (!specialOrderDetails) return;

    setPaymentMode(specialOrderDetails?.paymentMode || "");

    setCart(
      Array.isArray(specialOrderDetails?.cart)
        ? specialOrderDetails.cart.map((cartItem) => ({
            ...cartItem,
            qty: Number(cartItem?.qty || 0),
            item: {
              ...cartItem?.item,
              price: Number(cartItem?.item?.price || 0),
            },
          }))
        : [],
    );

    setIsEditing(false);
  }, [specialOrderDetails]);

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
        return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300";

      case "PENDING":
        return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300";

      case "REJECTED":
        return "border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300";

      case "CANCELLED":
        return "border-gray-200 bg-gray-50 text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

      default:
        return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300";
    }
  };

  const handleQuantityChange = (index, value) => {
    const quantity = Math.max(1, Number(value) || 1);

    setCart((prev) =>
      prev.map((cartItem, itemIndex) =>
        itemIndex === index
          ? {
              ...cartItem,
              qty: quantity,
            }
          : cartItem,
      ),
    );

    setIsEditing(true);
  };

  const handlePriceChange = (index, value) => {
    const price = Math.max(0, Number(value) || 0);

    setCart((prev) =>
      prev.map((cartItem, itemIndex) =>
        itemIndex === index
          ? {
              ...cartItem,
              item: {
                ...cartItem.item,
                price,
              },
            }
          : cartItem,
      ),
    );

    setIsEditing(true);
  };

  const handlePaymentChange = (value) => {
    setPaymentMode(value);
    setIsEditing(true);
  };

  const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const minDeliveryDate = getTodayDateString();

  const handleOpenApproveModal = () => {
    setModalError("");
    if (deliverySlots.length === 0) {
      getDeliverySlots().catch((error) => {
        console.error("Failed to fetch delivery slots:", error);
      });
    }
    setIsApproveModalOpen(true);
  };

  const handleCloseApproveModal = () => {
    if (isSubmitting) return;
    setModalError("");
    setIsApproveModalOpen(false);
  };

  const handleUpdateAndApprove = async (e) => {
    e?.preventDefault();
    setModalError("");

    if (!deliveryDate) {
      setModalError("Please select a delivery date.");
      return;
    }

    if (deliveryDate < getTodayDateString()) {
      setModalError("Back dates cannot be selected for delivery.");
      return;
    }

    if (!deliverySlotId) {
      setModalError("Please select a delivery slot.");
      return;
    }

    try {
      setIsSubmitting(true);

      const updatedCart = cart.map((cartItem) => ({
        qty: Number(cartItem?.qty || 0),
        item: {
          ...cartItem?.item,
          price: Number(cartItem?.item?.price || 0),
        },
      }));

      const updatedOrderTotal = updatedCart.reduce(
        (total, cartItem) =>
          total +
          Number(cartItem?.qty || 0) * Number(cartItem?.item?.price || 0),
        0,
      );

      const updatedPaymentMode = paymentMode;

      const payload = {
        requestId: id,
        updatedCart,
        updatedOrderTotal,
        updatedPaymentMode,
        deliveryDate: new Date(deliveryDate).toISOString(),
        deliverySlotId: String(deliverySlotId),
      };

      console.log("Update & Approve Payload:", payload);

      await approveAndUpdateSpecialRequest(payload);
      await getSpecialOrderDetails(id);

      toast.success("Special order approved successfully");
      setIsEditing(false);
      setIsApproveModalOpen(false);
      setDeliveryDate("");
      setDeliverySlotId("");
    } catch (error) {
      console.error("Update & Approve Error:", error);

      const backendMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.response?.data?.data?.message ||
        error?.response?.data?.data?.error ||
        error?.message ||
        "Failed to update the special order request";

      setModalError(backendMessage);
      toast.error(backendMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelEdit = () => {
    setPaymentMode(specialOrderDetails?.paymentMode || "");

    setCart(
      Array.isArray(specialOrderDetails?.cart)
        ? specialOrderDetails.cart.map((cartItem) => ({
            ...cartItem,
            qty: Number(cartItem?.qty || 0),
            item: {
              ...cartItem?.item,
              price: Number(cartItem?.item?.price || 0),
            },
          }))
        : [],
    );

    setIsEditing(false);
  };

  if (!specialOrderDetails) {
    return (
      <div className="min-h-full bg-slate-50 dark:bg-slate-950 p-4 sm:p-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm transition hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ArrowLeft size={16} />
          Back
        </button>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
            <Package size={26} className="text-slate-400 dark:text-slate-500" />
          </div>

          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Order not found
          </h2>

          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Unable to load special order details.
          </p>
        </div>
      </div>
    );
  }

  const isApproved =
    specialOrderDetails?.status?.toUpperCase() === "APPROVED";

  const customerName = specialOrderDetails?.user?.customer_name || "-";

  const phone = specialOrderDetails?.user?.phone_num || "-";

  const totalItems = cart.reduce(
    (total, item) => total + Number(item?.qty || 0),
    0,
  );

  const calculatedTotal = cart.reduce(
    (total, cartItem) =>
      total + Number(cartItem?.qty || 0) * Number(cartItem?.item?.price || 0),
    0,
  );

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 p-3 sm:p-5 lg:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mt-0.5 flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 shadow-sm transition hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                  Special Order Details
                </h1>

                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${getStatusClass(
                    specialOrderDetails?.status,
                  )}`}
                >
                  {specialOrderDetails?.status || "PENDING"}
                </span>
              </div>

              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Review order information and update requested quantities.
              </p>
            </div>
          </div>

          <div className="flex w-full sm:w-auto shrink-0 items-center justify-between sm:justify-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <Package size={16} />
              </div>

              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Order Total
                </p>

                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ₹{calculatedTotal.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-sm transition hover:shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <CreditCard size={18} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Payment Mode
                </p>

                <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {paymentMode || "-"}
                </p>
              </div>
            </div>
          </div>

          <div className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-sm transition hover:shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                <Package size={18} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Total Items
                </p>

                <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {totalItems}
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 shadow-sm transition hover:shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
                <CalendarDays size={18} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Order Date
                </p>

                <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {formatDate(specialOrderDetails?.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Information Cards */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Customer */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Customer Details
                </h2>

                <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                  Customer information
                </p>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <UserRound size={17} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <UserRound size={16} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Customer Name
                </p>

                <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {customerName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <Phone size={16} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Phone Number
                </p>

                <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {phone}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                <UserRound size={16} />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Customer Type
                </p>

                <p className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {specialOrderDetails?.user?.customer_type || "Customer"}
                </p>
              </div>
            </div>
          </div>
        </div>

          {/* Order Information */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Order Information
                </h2>

                <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                  Payment and creation details
                </p>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <CreditCard size={17} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:gap-4 sm:p-5">
            <div className="rounded-xl border border-slate-100 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="mb-2 flex items-center gap-2">
                <CreditCard size={15} className="text-blue-600 dark:text-blue-400" />

                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
                  Payment Mode
                </p>
              </div>

              <select
                value={paymentMode}
                onChange={(e) => handlePaymentChange(e.target.value)}
                className="h-9 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm font-semibold text-slate-700 dark:text-slate-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50 dark:focus:ring-blue-500/20"
              >
                <option value="COD">COD</option>
                <option value="ONLINE">ONLINE</option>
              </select>
            </div>

            <div className="rounded-xl border border-slate-100 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="mb-2 flex items-center gap-2">
                <CalendarDays size={15} className="text-orange-600 dark:text-orange-400" />

                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
                  Created Date
                </p>
              </div>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {formatDate(specialOrderDetails?.createdAt)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 dark:border-slate-700/70 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="mb-2 flex items-center gap-2">
                <Clock3 size={15} className="text-violet-600 dark:text-violet-400" />

                <p className="text-[11px] font-medium text-slate-400 dark:text-slate-400">
                  Created Time
                </p>
              </div>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {formatTime(specialOrderDetails?.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </div>

        {/* Products */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                  <Package size={16} />
                </div>

                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Order Products
                </h2>
              </div>

              <p className="mt-1 sm:pl-10 text-xs text-slate-400 dark:text-slate-500">
                Adjust quantity and price before approving the order.
              </p>
            </div>

            {/* Auto calculated total */}
            <div className="flex w-full sm:w-auto items-center justify-between gap-4 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 sm:justify-end">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current Total
              </span>

              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                ₹{calculatedTotal.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Mobile Products View */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
            {cart.length > 0 ? (
              cart.map((cartItem, index) => {
                const item = cartItem?.item || {};
                const qty = Number(cartItem?.qty || 0);
                const price = Number(item?.price || 0);
                const subtotal = qty * price;

                return (
                  <div
                    key={item?.variant_id || item?.product_id || index}
                    className="space-y-3 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                        {item?.product_images?.[0] ? (
                          <img
                            src={resolveFirebaseUrl({
                              folderName: "productImages",
                              fileName: item.product_images[0],
                            })}
                            alt={item?.product_name || "Product"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package
                            size={19}
                            className="text-slate-400 dark:text-slate-500"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {item?.product_name || "-"}
                        </p>
                        {item?.product_description && (
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-400 dark:text-slate-500">
                            {item.product_description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                          {item?.package && (
                            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300">
                              {item.package}
                            </span>
                          )}
                          {item?.quantity && (
                            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300">
                              {item.quantity} {item.unit || ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Quantity
                        </label>
                        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                          <input
                            type="number"
                            min="1"
                            value={qty}
                            onChange={(e) =>
                              handleQuantityChange(index, e.target.value)
                            }
                            className="h-9 w-full rounded-lg bg-transparent px-2.5 text-sm font-semibold text-slate-700 dark:text-slate-100 outline-none"
                          />
                          <Pencil
                            size={13}
                            className="mr-2.5 shrink-0 text-slate-300 dark:text-slate-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Price (₹)
                        </label>
                        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={price}
                            onChange={(e) =>
                              handlePriceChange(index, e.target.value)
                            }
                            className="h-9 w-full rounded-lg bg-transparent px-2.5 text-sm font-semibold text-slate-700 dark:text-slate-100 outline-none"
                          />
                          <Pencil
                            size={13}
                            className="mr-2.5 shrink-0 text-slate-300 dark:text-slate-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs">
                      <span className="font-medium text-slate-500 dark:text-slate-400">
                        Subtotal
                      </span>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        ₹{subtotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto flex max-w-xs flex-col items-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                    <Package
                      size={22}
                      className="text-slate-400 dark:text-slate-500"
                    />
                  </div>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    No products found
                  </p>
                  <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                    This order does not contain any products.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70">
                  <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Product
                  </th>

                  <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Package
                  </th>

                  <th className="px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Product Size
                  </th>

                  <th className="px-4 py-3.5 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Quantity
                  </th>

                  <th className="px-4 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Price
                  </th>

                  <th className="px-4 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-400 lg:px-5">
                    Subtotal
                  </th>
                </tr>
              </thead>

            <tbody>
              {cart.length > 0 ? (
                cart.map((cartItem, index) => {
                  const item = cartItem?.item || {};
                  const qty = Number(cartItem?.qty || 0);
                  const price = Number(item?.price || 0);
                  const subtotal = qty * price;

                  return (
                    <tr
                      key={item?.variant_id || item?.product_id || index}
                      className="border-b border-slate-100 dark:border-slate-800 transition last:border-0 hover:bg-slate-50/60 dark:hover:bg-slate-800/60"
                    >
                      {/* Product */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                            {item?.product_images?.[0] ? (
                              <img
                                src={resolveFirebaseUrl({
                                  folderName: "productImages",
                                  fileName: item.product_images[0],
                                })}
                                alt={item?.product_name || "Product"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package size={19} className="text-slate-400 dark:text-slate-500" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="max-w-[180px] lg:max-w-[240px] truncate font-semibold text-slate-700 dark:text-slate-200">
                              {item?.product_name || "-"}
                            </p>

                            <p className="mt-1 max-w-[200px] lg:max-w-[260px] truncate text-xs text-slate-400 dark:text-slate-500">
                              {item?.product_description || "-"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Package */}
                      <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                        {item?.package || "-"}
                      </td>

                      {/* Product Size */}
                      <td className="px-5 py-4">
                        {item?.quantity ? (
                          <span className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                            {item.quantity} {item.unit || ""}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">-</span>
                        )}
                      </td>

                      {/* Quantity */}
                      <td className="px-5 py-4 text-center">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
                          <input
                            type="number"
                            min="1"
                            value={qty}
                            onChange={(e) =>
                              handleQuantityChange(index, e.target.value)
                            }
                            className="h-9 w-20 rounded-lg bg-transparent px-2 text-center text-sm font-semibold text-slate-700 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-500/20"
                          />

                          <Pencil size={13} className="mr-2 text-slate-300 dark:text-slate-500" />
                        </div>
                      </td>

                      {/* Editable Price */}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <span className="text-sm text-slate-400 dark:text-slate-500">₹</span>

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={price}
                            onChange={(e) =>
                              handlePriceChange(index, e.target.value)
                            }
                            className="h-9 w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-right text-sm font-semibold text-slate-700 dark:text-slate-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-500/20"
                          />

                          <Pencil size={13} className="text-slate-300 dark:text-slate-500" />
                        </div>
                      </td>

                      {/* Auto calculated Subtotal */}
                      <td className="px-5 py-4 text-right font-bold text-slate-800 dark:text-slate-100">
                        ₹{subtotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="px-5 py-14 text-center">
                    <div className="mx-auto flex max-w-xs flex-col items-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                        <Package size={22} className="text-slate-400 dark:text-slate-500" />
                      </div>

                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        No products found
                      </p>

                      <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                        This order does not contain any products.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Total */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 px-5 py-4">
          <div>
            <p className="text-xs font-medium text-slate-400 dark:text-slate-400">
              {totalItems} total items
            </p>

            <p className="mt-0.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Order Total
            </p>
          </div>

          <p className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            ₹{calculatedTotal.toFixed(2)}
          </p>
        </div>
      </div>

          {/* Sticky Actions */}
          {!isApproved && (
            <div className="sticky bottom-3 sm:bottom-4 z-20">
              <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3.5 sm:p-4 shadow-[0_10px_40px_rgba(15,23,42,0.14)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    {isEditing ? <Pencil size={15} /> : <Check size={15} />}
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {isEditing ? "Unsaved changes" : "Ready for approval"}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {isEditing
                        ? "Quantity, price, or payment mode has been modified."
                        : "Review details above, adjust if needed, and approve this special order."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:w-auto sm:shrink-0">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={isSubmitting}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenApproveModal}
                    disabled={isSubmitting}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    <Check size={16} />

                    {isEditing ? "Update & Approve" : "Approve Order"}
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>

      {/* Approve Order Schedule Modal */}
      {isApproveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400">
                  <CalendarDays size={17} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Schedule Delivery &amp; Approve
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose delivery date and slot for this order
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseApproveModal}
                disabled={isSubmitting}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdateAndApprove} className="space-y-4 p-5">
              {modalError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-3 py-2.5 text-xs font-medium text-red-600 dark:text-red-300">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <CalendarDays
                    size={14}
                    className="text-slate-400 dark:text-slate-500"
                  />
                  Delivery Date <span className="text-red-500">*</span>
                </label>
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
                  className="cursor-pointer"
                >
                  <input
                    type="date"
                    value={deliveryDate}
                    min={minDeliveryDate}
                    onChange={(e) => {
                      setDeliveryDate(e.target.value);
                      if (modalError) setModalError("");
                    }}
                    onClick={(e) => {
                      try {
                        e.currentTarget.showPicker?.();
                      } catch {
                        // Ignore on browsers without showPicker
                      }
                    }}
                    required
                    className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-100 dark:[color-scheme:dark] outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Clock3
                    size={14}
                    className="text-slate-400 dark:text-slate-500"
                  />
                  Delivery Slot <span className="text-red-500">*</span>
                </label>
                <select
                  value={deliverySlotId}
                  onChange={(e) => {
                    setDeliverySlotId(e.target.value);
                    if (modalError) setModalError("");
                  }}
                  required
                  className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Select a delivery slot...</option>
                  {deliverySlots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.name} ({slot.from} - {slot.to})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCloseApproveModal}
                  disabled={isSubmitting}
                  className="w-full cursor-pointer rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                >
                  <Check size={16} />
                  {isSubmitting
                    ? isEditing
                      ? "Updating..."
                      : "Approving..."
                    : "Confirm & Approve"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpecialOrderDetails;
