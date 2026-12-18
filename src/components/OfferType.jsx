import React, { useEffect, useMemo, useState } from "react";
import {
  Trash2,
  X,
  Power,
  PowerOff,
  Tag,
  AlertCircle,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import useOfferStore from "../zustand/Store/offerStore";
import useThemeStore from "@/zustand/Store/themeStore";

const LIGHT_THEME_VARS = {
  "--bg": "#F8FAFC",
  "--panel": "#FFFFFF",
  "--panel-soft": "#F8FAFC",
  "--panel-2": "#F1F5F9",
  "--line": "#E2E8F0",
  "--line-dark": "#CBD5E1",
  "--text": "#0F172A",
  "--muted": "#475569",
  "--muted-2": "#64748B",
  "--primary": "#4F46E5",
  "--primary-soft": "rgba(79, 70, 229, 0.08)",
  "--danger": "#DC2626",
  "--danger-soft": "rgba(220, 38, 38, 0.08)",
  "--success": "#059669",
  "--success-soft": "rgba(5, 150, 105, 0.1)",
};

const DARK_THEME_VARS = {
  "--bg": "#020617",
  "--panel": "#0F172A",
  "--panel-soft": "#1E293B",
  "--panel-2": "#1E293B",
  "--line": "#1E293B",
  "--line-dark": "#334155",
  "--text": "#F8FAFC",
  "--muted": "#CBD5E1",
  "--muted-2": "#94A3B8",
  "--primary": "#818CF8",
  "--primary-soft": "rgba(129, 140, 248, 0.14)",
  "--danger": "#F87171",
  "--danger-soft": "rgba(248, 113, 113, 0.14)",
  "--success": "#34D399",
  "--success-soft": "rgba(52, 211, 153, 0.14)",
};

const SCOPED_CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap');

#offer-type-root {
  font-family: 'DM Sans', system-ui, sans-serif;
}

#offer-type-root .display {
  font-family: 'Manrope', sans-serif;
}

#offer-type-root button,
#offer-type-root input {
  font-family: inherit;
}

#offer-type-root button {
  cursor: pointer;
}

#offer-type-root .fadein {
  animation: offerFade 0.2s ease both;
}

@keyframes offerFade {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

#offer-type-root .offer-card {
  transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease;
}

#offer-type-root .offer-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.06);
  border-color: var(--line-dark) !important;
}

.dark #offer-type-root .offer-card:hover {
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
}

#offer-type-root .search-input:focus {
  outline: none;
  border-color: var(--primary) !important;
  box-shadow: 0 0 0 3px var(--primary-soft);
}
`;

const ACCENT_PALETTE = [
  "#0284C7",
  "#D97706",
  "#7C3AED",
  "#059669",
  "#2563EB",
  "#DB2777",
  "#EA580C",
  "#0D9488",
];

function accentFor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function useScopedStyles() {
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = SCOPED_CSS;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);
}

function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  danger,
  onConfirm,
  onCancel,
  loading = false,
  isDark = false,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{
        background: isDark ? "rgba(2,6,23,0.72)" : "rgba(15,23,42,0.42)",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        className="fadein w-full max-w-[440px] overflow-hidden rounded-2xl shadow-2xl"
        style={{
          background: "var(--panel)",
          border: "1px solid var(--line)",
        }}
      >
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                background: danger ? "var(--danger-soft)" : "var(--primary-soft)",
                color: danger ? "var(--danger)" : "var(--primary)",
              }}
            >
              <AlertCircle size={20} />
            </span>

            <div className="min-w-0">
              <div
                className="display text-[17px] font-bold"
                style={{ color: "var(--text)" }}
              >
                {title}
              </div>
              <div
                className="mt-1.5 text-[14px] leading-6"
                style={{ color: "var(--muted)" }}
              >
                {body}
              </div>
            </div>
          </div>
        </div>

        <div
          className="flex justify-end gap-2.5 px-6 py-4"
          style={{
            borderTop: "1px solid var(--line)",
            background: "var(--panel-soft)",
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-xl px-4 py-2 text-[14px] font-semibold disabled:opacity-50"
            style={{
              color: "var(--muted)",
              background: "var(--panel)",
              border: "1px solid var(--line)",
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-[14px] font-semibold text-white disabled:opacity-60"
            style={{
              background: danger
                ? isDark
                  ? "#DC2626"
                  : "var(--danger)"
                : isDark
                  ? "#4F46E5"
                  : "var(--primary)",
            }}
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div
      className="animate-pulse rounded-2xl p-6"
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div>
            <div className="h-5 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-2 h-4 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="mt-4 h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-2 h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />

      <div className="mt-6 space-y-3">
        <div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
      </div>
    </div>
  );
}

const OfferType = () => {
  useScopedStyles();

  const resolvedTheme = useThemeStore((s) => s.resolvedTheme);
  const isDark = resolvedTheme === "dark";
  const themeVars = isDark ? DARK_THEME_VARS : LIGHT_THEME_VARS;

  const getAllOfferTypes = useOfferStore((state) => state.getAllOfferTypes);
  const offerTypes = useOfferStore((state) => state.offerTypes);
  const loading = useOfferStore((state) => state.loading);
  const error = useOfferStore((state) => state.error);
  const updateOfferTypeStatus = useOfferStore(
    (state) => state.updateOfferTypeStatus,
  );
  const deleteOfferType = useOfferStore((state) => state.deleteOfferType);

  const [page, setPage] = useState(1);
  const [limit] = useState(9);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusLoadingId, setStatusLoadingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    const fetchOfferTypes = async () => {
      try {
        const response = await getAllOfferTypes({
          page,
          limit,
          search: debouncedSearch,
          status,
        });

        if (cancelled) return;

        if (response?.pagination) {
          setPagination(response.pagination);
        }
      } catch (err) {
        console.error("Failed to fetch offer types:", err);
      }
    };

    fetchOfferTypes();

    return () => {
      cancelled = true;
    };
  }, [getAllOfferTypes, page, limit, debouncedSearch, status]);

  const activeCount = useMemo(
    () => offerTypes.filter((item) => item.isActive).length,
    [offerTypes],
  );

  const inactiveCount = useMemo(
    () => offerTypes.filter((item) => !item.isActive).length,
    [offerTypes],
  );

  const handleToggleStatus = async (offerType) => {
    if (statusLoadingId) return;

    const nextStatus = !offerType.isActive;

    try {
      setStatusLoadingId(offerType.offerTypeId);

      await updateOfferTypeStatus({
        offerTypeId: offerType.offerTypeId,
        status: nextStatus,
      });

      await getAllOfferTypes({
        page,
        limit,
        search: debouncedSearch,
        status,
      });
    } catch (err) {
      console.error("Failed to update offer type status:", err);
    } finally {
      setStatusLoadingId(null);
    }
  };

  const handlePermanentDelete = (offerType) => {
    setConfirmDelete(offerType);
  };

  const confirmPermanentDelete = async () => {
    const offerType = confirmDelete;
    if (!offerType) return;

    try {
      setDeleteLoading(true);

      await deleteOfferType({
        offerTypeId: offerType.offerTypeId,
      });

      setConfirmDelete(null);

      if (offerTypes.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await getAllOfferTypes({
          page,
          limit,
          search: debouncedSearch,
          status,
        });
      }
    } catch (err) {
      console.error("Failed to permanently delete offer type:", err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleStatusFilter = (value) => {
    setStatus(value);
    setPage(1);
  };

  const totalPages = Math.max(1, pagination?.totalPages || 1);
  const totalItems = pagination?.total || 0;
  const startItem = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, totalItems);

  const filterTabs = [
    { value: "", label: "All" },
    { value: "active", label: "Active", count: activeCount },
    { value: "inactive", label: "Inactive", count: inactiveCount },
  ];

  return (
    <div
      id="offer-type-root"
      style={{
        ...themeVars,
        minHeight: "100vh",
        background: "var(--bg)",
        color: "var(--text)",
      }}
    >
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8">
        {/* HEADER */}
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1
              className="display text-[28px] font-extrabold tracking-[-0.025em] sm:text-[32px]"
              style={{ color: "var(--text)" }}
            >
              Offer Types
            </h1>
            <p
              className="mt-1.5 text-[15px] leading-6"
              style={{ color: "var(--muted)" }}
            >
              Manage offer templates and the rule fields used when creating offers.
            </p>
          </div>

          <div
            className="text-[14px]"
            style={{ color: "var(--muted-2)" }}
          >
            {loading ? (
              "Loading offer types..."
            ) : (
              <>
                Showing{" "}
                <strong style={{ color: "var(--text)" }}>
                  {startItem}–{endItem}
                </strong>{" "}
                of <strong style={{ color: "var(--text)" }}>{totalItems}</strong>{" "}
                offer types
              </>
            )}
          </div>
        </header>

        {/* TOOLBAR: SEARCH & STATUS FILTER */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-[380px]">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: "var(--muted-2)" }}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search offer types..."
              className="search-input h-11 w-full rounded-xl pl-10 pr-10 text-[14px] placeholder:text-slate-400 dark:placeholder:text-slate-500"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
                color: "var(--text)",
              }}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                style={{ color: "var(--muted-2)" }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div
            className="inline-flex self-start rounded-xl p-1 sm:self-auto"
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
            }}
          >
            {filterTabs.map((tab) => {
              const active = status === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => handleStatusFilter(tab.value)}
                  className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-[14px] font-semibold transition-colors"
                  style={{
                    background: active ? "var(--text)" : "transparent",
                    color: active
                      ? isDark
                        ? "#0F172A"
                        : "#FFFFFF"
                      : "var(--muted)",
                  }}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[12px] font-medium"
                      style={{
                        background: active
                          ? isDark
                            ? "rgba(15,23,42,0.14)"
                            : "rgba(255,255,255,0.2)"
                          : "var(--panel-2)",
                        color: active
                          ? isDark
                            ? "#0F172A"
                            : "#FFFFFF"
                          : "var(--muted-2)",
                      }}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div
            className="mt-6 flex items-center gap-2.5 rounded-xl px-4 py-3.5 text-[14px]"
            style={{
              background: "var(--danger-soft)",
              border: isDark
                ? "1px solid rgba(248,113,113,0.28)"
                : "1px solid rgba(220,38,38,0.18)",
              color: "var(--danger)",
            }}
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* CONTENT */}
        <main className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: limit }).map((_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : offerTypes.length === 0 ? (
            <div
              className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl px-6 text-center"
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
              }}
            >
              <div
                className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
                style={{
                  background: "var(--panel-2)",
                  color: "var(--muted-2)",
                }}
              >
                {search || status ? <Search size={24} /> : <Tag size={24} />}
              </div>

              <h3
                className="display text-[18px] font-bold"
                style={{ color: "var(--text)" }}
              >
                {search || status
                  ? "No matching offer types"
                  : "No offer types yet"}
              </h3>

              <p
                className="mt-2 max-w-[420px] text-[14px] leading-6"
                style={{ color: "var(--muted)" }}
              >
                {search || status
                  ? "Try adjusting your search term or switching the status filter."
                  : "Offer types will appear here once they are configured."}
              </p>

              {(search || status) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatus("");
                    setPage(1);
                  }}
                  className="mt-5 rounded-xl px-5 py-2.5 text-[14px] font-semibold"
                  style={{
                    background: "var(--text)",
                    color: isDark ? "#0F172A" : "#FFFFFF",
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {offerTypes.map((item) => {
                  const properties = item.offerRule?.properties || {};
                  const propertyEntries = Object.entries(properties);
                  const required = item.offerRule?.required || [];
                  const isActive = item.isActive !== false;
                  const accent = accentFor(item.name?.trim() || "?");
                  const isStatusUpdating =
                    statusLoadingId === item.offerTypeId;

                  return (
                    <div
                      key={item.offerTypeId}
                      className="offer-card flex flex-col rounded-2xl p-6"
                      style={{
                        background: "var(--panel)",
                        border: "1px solid var(--line)",
                      }}
                    >
                      {/* CARD HEADER */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <span
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              background: isActive
                                ? `${accent}15`
                                : "var(--panel-2)",
                              color: isActive ? accent : "var(--muted-2)",
                            }}
                          >
                            <Tag size={20} />
                          </span>

                          <div className="min-w-0">
                            <h2
                              className="display truncate text-[17px] font-bold leading-snug"
                              style={{ color: "var(--text)" }}
                              title={item.name}
                            >
                              {item.name?.trim()}
                            </h2>

                            <div className="mt-1.5 flex items-center gap-2.5">
                              <span
                                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                                style={{
                                  background: isActive
                                    ? "var(--success-soft)"
                                    : "var(--panel-2)",
                                  color: isActive
                                    ? "var(--success)"
                                    : "var(--muted-2)",
                                }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ background: "currentColor" }}
                                />
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* ACTIONS */}
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            title={isActive ? "Deactivate" : "Activate"}
                            disabled={isStatusUpdating}
                            onClick={() => handleToggleStatus(item)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                            style={{
                              color: isActive
                                ? "var(--success)"
                                : "var(--muted-2)",
                            }}
                          >
                            {isStatusUpdating ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : isActive ? (
                              <Power size={17} />
                            ) : (
                              <PowerOff size={17} />
                            )}
                          </button>

                          <button
                            type="button"
                            title="Delete permanently"
                            onClick={() => handlePermanentDelete(item)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-red-50 dark:hover:bg-red-950/60"
                            style={{ color: "var(--danger)" }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>

                      {/* DESCRIPTION */}
                      {item.description && (
                        <p
                          className="mt-4 line-clamp-2 text-[14px] leading-6"
                          style={{ color: "var(--muted)" }}
                        >
                          {item.description}
                        </p>
                      )}

                      {/* RULE FIELDS */}
                      <div
                        className="mt-5 flex-1 pt-4"
                        style={{ borderTop: "1px solid var(--line)" }}
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span
                            className="text-[13px] font-semibold"
                            style={{ color: "var(--muted-2)" }}
                          >
                            Rule Fields
                          </span>
                          <span
                            className="text-[13px] font-medium"
                            style={{ color: "var(--muted-2)" }}
                          >
                            {propertyEntries.length}{" "}
                            {propertyEntries.length === 1 ? "field" : "fields"}
                          </span>
                        </div>

                        {propertyEntries.length === 0 ? (
                          <div
                            className="rounded-xl px-4 py-4 text-center text-[13px]"
                            style={{
                              background: "var(--panel-soft)",
                              color: "var(--muted-2)",
                            }}
                          >
                            No rule fields configured
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {propertyEntries.map(([key, definition]) => {
                              const isRequired = required.includes(key);
                              const hasEnum = definition?.enum?.length > 0;
                              const hasRange =
                                definition?.minimum !== undefined ||
                                definition?.maximum !== undefined;

                              return (
                                <div
                                  key={key}
                                  className="rounded-xl px-3.5 py-3"
                                  style={{
                                    background: "var(--panel-soft)",
                                  }}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className="truncate text-[14px] font-semibold"
                                      style={{ color: "var(--text)" }}
                                      title={key}
                                    >
                                      {key}
                                    </span>

                                    {isRequired && (
                                      <span
                                        className="shrink-0 rounded-md px-2 py-0.5 text-[12px] font-semibold"
                                        style={{
                                          background: "var(--danger-soft)",
                                          color: "var(--danger)",
                                        }}
                                      >
                                        Required
                                      </span>
                                    )}
                                  </div>

                                  {definition?.description && (
                                    <p
                                      className="mt-1 text-[13px] leading-5"
                                      style={{ color: "var(--muted)" }}
                                    >
                                      {definition.description}
                                    </p>
                                  )}

                                  {(hasEnum || hasRange) && (
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                      {hasEnum && (
                                        <span
                                          className="rounded-md px-2 py-0.5 text-[12px] font-medium"
                                          style={{
                                            background: "var(--primary-soft)",
                                            color: "var(--primary)",
                                          }}
                                        >
                                          {definition.enum.join(" · ")}
                                        </span>
                                      )}

                                      {hasRange && (
                                        <span
                                          className="rounded-md px-2 py-0.5 text-[12px] font-medium"
                                          style={{
                                            background: "var(--panel-2)",
                                            color: "var(--muted)",
                                          }}
                                        >
                                          {definition.minimum ?? "−"} –{" "}
                                          {definition.maximum ?? "∞"}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PAGINATION */}
              <div
                className="mt-6 flex flex-col gap-3 rounded-2xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  background: "var(--panel)",
                  border: "1px solid var(--line)",
                }}
              >
                <div className="text-[14px]" style={{ color: "var(--muted)" }}>
                  Page <strong style={{ color: "var(--text)" }}>{page}</strong>{" "}
                  of{" "}
                  <strong style={{ color: "var(--text)" }}>
                    {totalPages}
                  </strong>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    aria-label="Previous page"
                    className="flex h-9 w-9 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-35"
                    style={{
                      background: "var(--panel)",
                      border: "1px solid var(--line)",
                      color: "var(--text)",
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, index) => index + 1)
                    .filter((pageNumber) => {
                      if (totalPages <= 5) return true;
                      return (
                        pageNumber === 1 ||
                        pageNumber === totalPages ||
                        Math.abs(pageNumber - page) <= 1
                      );
                    })
                    .map((pageNumber, index, pages) => {
                      const previousPage = pages[index - 1];
                      const showEllipsis =
                        previousPage && pageNumber - previousPage > 1;

                      return (
                        <React.Fragment key={pageNumber}>
                          {showEllipsis && (
                            <span
                              className="flex h-9 w-9 items-center justify-center text-[13px]"
                              style={{ color: "var(--muted-2)" }}
                            >
                              …
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setPage(pageNumber)}
                            className="flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-[13px] font-semibold"
                            style={{
                              background:
                                page === pageNumber
                                  ? "var(--text)"
                                  : "var(--panel)",
                              color:
                                page === pageNumber
                                  ? isDark
                                    ? "#0F172A"
                                    : "#FFFFFF"
                                  : "var(--muted)",
                              border:
                                page === pageNumber
                                  ? "1px solid var(--text)"
                                  : "1px solid var(--line)",
                            }}
                          >
                            {pageNumber}
                          </button>
                        </React.Fragment>
                      );
                    })}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    aria-label="Next page"
                    className="flex h-9 w-9 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-35"
                    style={{
                      background: "var(--panel)",
                      border: "1px solid var(--line)",
                      color: "var(--text)",
                    }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Offer Type Permanently"
        body={`Are you sure you want to permanently delete "${confirmDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        danger
        loading={deleteLoading}
        isDark={isDark}
        onConfirm={confirmPermanentDelete}
        onCancel={() => {
          if (!deleteLoading) {
            setConfirmDelete(null);
          }
        }}
      />
    </div>
  );
};

export default OfferType;
