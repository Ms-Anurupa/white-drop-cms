/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  Phone,
  Eye,
  ChevronLeft,
  ChevronRight,
  Bike,
  UserRound,
  MapPin,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import deliveryPartnerStore from "../../zustand/Store/deliveryPartnerStore";
import noDoc from "../../assets/images/nodoc.svg";
import Loader from "../../components/Loader";
import useSignedImages from "../../hooks/useSignedImages";
import { toast } from "react-toastify";
import { SplitButton, SplitButtonItem } from "../../components/SplitButton";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";

const PAGE_LIMIT = 10;

const CONTROL =
  "h-8 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

const getFullName = (p) =>
  [p?.firstName, p?.lastName].filter(Boolean).join(" ") || "Not Provided";

const getInitials = (p) => {
  const name = [p?.firstName, p?.lastName].filter(Boolean).join(" ");
  if (!name) return <UserRound size={14} />;
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

const formatDate = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const getPageNumbers = (current, total) => {
  if (total <= 1) return [1];
  const delta = 1;
  const range = [];
  for (
    let i = Math.max(2, current - delta);
    i <= Math.min(total - 1, current + delta);
    i++
  ) {
    range.push(i);
  }
  if (current - delta > 2) range.unshift("...");
  if (current + delta < total - 1) range.push("...");
  range.unshift(1);
  range.push(total);
  return range;
};

const JOIN_FILTERS = [
  { key: "all", label: "All time", countLabel: "Total partners" },
  { key: "today", label: "Today", countLabel: "Joined today" },
  { key: "week", label: "This week", countLabel: "Joined this week" },
  { key: "month", label: "This month", countLabel: "Joined this month" },
];

const matchesJoinFilter = (partner, filter) => {
  if (filter === "all") return true;

  const joined = new Date(partner.createdAt);
  if (Number.isNaN(joined.getTime())) return false;

  const now = new Date();
  if (filter === "today") return joined.toDateString() === now.toDateString();
  if (filter === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(now.getDate() - 7);
    return joined >= weekAgo;
  }
  if (filter === "month") {
    return (
      joined.getMonth() === now.getMonth() &&
      joined.getFullYear() === now.getFullYear()
    );
  }
  return true;
};

const AreaCoverCell = ({ text }) => {
  const [isTruncated, setIsTruncated] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const textRef = useRef(null);

  useEffect(() => {
    if (textRef.current) {
      setIsTruncated(textRef.current.scrollWidth > textRef.current.clientWidth);
    }
  }, [text]);

  if (!text) {
    return (
      <span className="italic text-gray-400 dark:text-slate-500">
        Not Assigned
      </span>
    );
  }

  const handleMouseEnter = () => {
    if (!isTruncated || !textRef.current) return;
    const rect = textRef.current.getBoundingClientRect();
    const left = Math.min(rect.left, window.innerWidth - 256 - 16);
    setTooltipPos({ top: rect.bottom + 8, left: Math.max(left, 8) });
    setShowTooltip(true);
  };

  return (
    <>
      <span className="flex max-w-[180px] items-center gap-1.5 text-gray-600 dark:text-slate-300">
        <MapPin
          size={14}
          className="shrink-0 text-gray-400 dark:text-slate-500"
        />
        <span
          ref={textRef}
          className="truncate"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setShowTooltip(false)}
        >
          {text}
        </span>
      </span>
      {showTooltip &&
        isTruncated &&
        createPortal(
          <div
            style={{ top: tooltipPos.top, left: tooltipPos.left }}
            className="pointer-events-none fixed z-100 w-64 break-words rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-gray-950 shadow-lg shadow-gray-500 dark:border dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:shadow-black/50"
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
};

const DeliveryPartnerList = () => {
  const getDeliveryPersons = deliveryPartnerStore(
    (state) => state.getDeliveryPersons,
  );
  const partners = deliveryPartnerStore((state) => state.partners);
  const pagination = deliveryPartnerStore((state) => state.pagination) || {};
  const updateStatusDelPerson = deliveryPartnerStore(
    (state) => state.updateStatusDelPerson,
  );
  const imageUrls = useSignedImages(
    partners,
    "photo",
    "delPersonDocs",
    "deliveryPersonId",
  );

  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [joinFilter, setJoinFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const navigate = useNavigate();

  const joinCounts = useMemo(
    () =>
      Object.fromEntries(
        JOIN_FILTERS.map(({ key }) => [
          key,
          partners.filter((p) => matchesJoinFilter(p, key)).length,
        ]),
      ),
    [partners],
  );

  const filteredPartners = useMemo(
    () => partners.filter((p) => matchesJoinFilter(p, joinFilter)),
    [partners, joinFilter],
  );

  const totalPages = pagination.totalPages || 1;
  const total = pagination.total ?? partners.length;

  useEffect(() => {
    if (Boolean(fromDate) !== Boolean(toDate)) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        await getDeliveryPersons({
          search: search.trim(),
          page,
          limit: PAGE_LIMIT,
          fromDate,
          toDate,
        });
      } catch (error) {
        console.error("Failed to load delivery partners:", error);
        toast.error("Failed to load delivery partners");
      } finally {
        setLoading(false);
        setHasLoaded(true);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search, page, fromDate, toDate, getDeliveryPersons]);

  const handleStatusChange = async (active, deliveryPersonId) => {
    try {
      await updateStatusDelPerson({ deliveryPersonId, status: active });
      toast.success("Status updated successfully");
      if (Boolean(fromDate) === Boolean(toDate)) {
        await getDeliveryPersons({
          search: search.trim(),
          page,
          limit: PAGE_LIMIT,
          fromDate,
          toDate,
        });
      }
    } catch {
      toast.error("Failed to update status");
    }
  };

  const viewPartner = (id) =>
    navigate(`/dashboard/deliveryPartnerDetails/${id}`);

  const activeOnPage = filteredPartners.filter((p) => p?.active).length;
  const verifiedOnPage = filteredPartners.filter(
    (p) => p?.documentsVerified,
  ).length;

  // Full-page loader on the first load only, so the search box keeps focus while typing.
  if (loading && !hasLoaded) {
    return <Loader text="Loading delivery partners..." />;
  }

  const stats = [
    ["Total partners", total],
    ["Active (this page)", activeOnPage],
    ["Inactive (this page)", filteredPartners.length - activeOnPage],
    ["Docs verified (this page)", verifiedOnPage],
  ];

  return (
    <div className="cms-page-locked">
      {/* Single header row: title, stats, search, add */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div title="Manage riders, verify documents, and track onboarding.">
          <h1 className="cms-page-title">Delivery Partners</h1>
          <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
            {JOIN_FILTERS.find((f) => f.key === joinFilter)?.countLabel}:{" "}
            {joinCounts[joinFilter]}
          </p>
        </div>

        <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4 xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
          {stats.map(([label, value]) => (
            <div
              key={label}
              title={`${label}: ${value}`}
              className="min-w-0 py-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="py-2 truncate text-[10px] leading-3 text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <p className="text-sm font-bold leading-4 tabular-nums text-slate-900 dark:text-slate-100">
                {value}
              </p>
            </div>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <div className="relative w-44">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search partners..."
              className={`${CONTROL} w-full pl-8 pr-2`}
            />
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard/createDeliveryPartner")}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus size={14} />
            Add Partner
          </button>
        </div>
      </div>

      {/* Single filter row */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {JOIN_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => {
              setJoinFilter(f.key);
              setPage(1);
            }}
            className={`h-8 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-xs font-medium ${
              joinFilter === f.key
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {f.label} ({joinCounts[f.key]})
          </button>
        ))}

        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
          Joined date
        </span>
        <input
          type="date"
          aria-label="Joined from"
          value={fromDate}
          max={toDate || undefined}
          onChange={(e) => setFromDate(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker()}
          className={`${CONTROL} cursor-pointer w-36 px-2 dark:[color-scheme:dark]`}
        />
        <span className="text-xs text-slate-400">to</span>
        <input
          type="date"
          aria-label="Joined to"
          value={toDate}
          min={fromDate || undefined}
          onChange={(e) => setToDate(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker()}
          className={`${CONTROL} cursor-pointer w-36 px-2 dark:[color-scheme:dark]`}
        />
        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className={`${CONTROL} cursor-pointer px-2.5`}
          >
            Clear
          </button>
        )}

        <span className="ml-auto pr-1 text-xs text-slate-500 dark:text-slate-400">
          {loading
            ? "Loading..."
            : `${total} partner${total === 1 ? "" : "s"} found`}
        </span>
      </div>

      {filteredPartners.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No delivery partners match these filters.
        </div>
      )}

      {filteredPartners.length > 0 && (
        <DataTable
          fillHeight
          stickyHeader
          mobileBreakpoint="md"
          className="lg:min-h-0 lg:flex-1 [&_.cms-table-scroll]:lg:min-h-0 [&_.cms-table-scroll]:lg:flex-1 [&_th]:!h-auto [&_th]:!py-2 [&_td]:!py-2.5"
          mobileView={filteredPartners.map((p, idx) => (
            <div key={p?.deliveryPersonId} className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  SL.NO. {(page - 1) * PAGE_LIMIT + idx + 1}
                </span>
                <span
                  className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    p?.active
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${p?.active ? "bg-emerald-500" : "bg-slate-400"}`}
                  />
                  {p?.active ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Avatar
                  partner={p}
                  url={imageUrls[p.deliveryPersonId]}
                  size="h-11 w-11"
                />
                <div className="min-w-0">
                  <p
                    className={
                      p?.firstName
                        ? "text-sm font-medium text-slate-800 dark:text-slate-100"
                        : "text-sm italic text-slate-400"
                    }
                  >
                    {getFullName(p)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Bike size={12} />
                    {p?.vehicleNumber || "No vehicle on file"}
                  </p>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-1.5">
                  <Phone size={12} /> {p?.phoneNo || "Not Provided"}
                </p>
                <p className="text-slate-400">
                  Joined {formatDate(p?.createdAt)}
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin size={12} className="mt-0.5 shrink-0" />
                  {p?.areaCovered ? (
                    <span className="text-sm">{p.areaCovered}</span>
                  ) : (
                    <span className="italic text-slate-400">
                      Area not assigned
                    </span>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => viewPartner(p?.deliveryPersonId)}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-50 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-400"
              >
                <Eye size={14} />
                View
              </button>
            </div>
          ))}
          footer={
            <div className="flex flex-col items-center justify-between gap-2 px-3 py-1.5 sm:flex-row">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing page {page} of {totalPages} · {total} total
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={!pagination.hasPreviousPage && page === 1}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronLeft size={14} />
                </button>

                {getPageNumbers(page, totalPages).map((num, i) =>
                  num === "..." ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="px-1 text-xs text-slate-400"
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`h-7 w-7 cursor-pointer rounded-lg text-xs font-medium ${
                        num === page
                          ? "bg-blue-600 text-white"
                          : "border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {num}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={!pagination.hasNextPage && page === totalPages}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 disabled:opacity-40 dark:border-slate-700"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          }
        >
          <TableHeader>
            <TableRow noHover>
              <TableHead className="w-16">Sl No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Vehicle No.</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Area Covered</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredPartners.map((p, idx) => (
              <TableRow key={p?.deliveryPersonId}>
                <TableCell numeric muted className="font-medium">
                  {(page - 1) * PAGE_LIMIT + idx + 1}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      partner={p}
                      url={imageUrls[p.deliveryPersonId]}
                      size="h-7 w-7"
                    />
                    <span
                      className={
                        p?.firstName
                          ? "font-medium text-slate-800 dark:text-slate-100"
                          : "italic text-slate-400"
                      }
                    >
                      {getFullName(p)}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1.5">
                    <Bike size={14} className="text-slate-400" />
                    {p?.vehicleNumber || "Not Provided"}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1.5">
                    <Phone size={14} className="text-slate-400" />
                    {p?.phoneNo || "Not Provided"}
                  </span>
                </TableCell>
                <TableCell>{formatDate(p?.createdAt)}</TableCell>
                <TableCell>
                  <div className="[&_button]:!h-7 [&_button]:!py-0 [&_button]:!text-xs">
                    <DeliveryStatusSelect
                      person={p}
                      onChange={handleStatusChange}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <AreaCoverCell text={p?.areaCovered} />
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => viewPartner(p?.deliveryPersonId)}
                    className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50/50 px-2.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-400"
                  >
                    <Eye size={13} />
                    View
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}
    </div>
  );
};

const Avatar = ({ partner, url, size }) => (
  <div
    className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300`}
  >
    {partner?.photo?.length > 0 ? (
      <img
        src={url || noDoc}
        alt={getFullName(partner)}
        className="h-full w-full object-cover"
      />
    ) : (
      getInitials(partner)
    )}
  </div>
);

const DeliveryStatusSelect = ({
  person,
  onChange,
  disabled,
  className = "w-28",
}) => {
  const isActive = person.active;

  return (
    <SplitButton
      variant="blue"
      disabled={disabled}
      className={className}
      onClick={() => {}}
      menuContent={[true, false].map((status) => (
        <SplitButtonItem
          key={String(status)}
          onClick={() => onChange(status, person.deliveryPersonId)}
        >
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`h-1.5 w-1.5 rounded-full ${status ? "bg-emerald-500" : "bg-red-500"}`}
              />
              <span>{status ? "Active" : "Inactive"}</span>
            </div>
            {Boolean(isActive) === status && (
              <span className="text-blue-600 dark:text-blue-400">✓</span>
            )}
          </div>
        </SplitButtonItem>
      ))}
    >
      <div className="flex items-center gap-2">
        <span
          className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-red-500"}`}
        />
        <span>{isActive ? "Active" : "Inactive"}</span>
      </div>
    </SplitButton>
  );
};

export default DeliveryPartnerList;
