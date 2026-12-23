import { useEffect, useMemo, useState } from "react";
import {
  Package,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Loader2,
  ShoppingBag,
  Repeat,
  Boxes,
  AlertCircle,
  RefreshCw,
  Plus,
  Check,
  RotateCcw,
} from "lucide-react";
import usePackagingJobStore from "@/zustand/Store/packagingJobStore";
import Loader from "./Loader";
import { SplitButton, SplitButtonItem } from "./SplitButton";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";
import TablePagination from "@/components/ui/TablePagination";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const fmtDateTime = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

const fmtNum = (n) => new Intl.NumberFormat("en-IN").format(n ?? 0);

const isToday = (d) => {
  const a = new Date(d);
  const b = new Date();
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
};

const MUTED = "text-slate-500 dark:text-slate-400";
const CONTROL =
  "h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";

// Summary strip: today / yesterday / this week / this month.
function SummaryStrip({ summary, loading }) {
  const cards = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "thisWeek", label: "This week" },
    { key: "thisMonth", label: "This month" },
  ];

  return (
    <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4 xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
      {cards.map(({ key, label }) => {
        const s = summary?.[key];
        const detail = s
          ? `${fmtNum(s.jobsDone)} ${s.jobsDone === 1 ? "job" : "jobs"} · ${fmtNum(s.totalOrders)} orders · ${fmtNum(s.totalSubscriptions)} subs`
          : "";

        return (
          <div
            key={key}
            title={detail}
            className="min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className={`truncate text-[11px] ${MUTED}`}>{label}</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {loading || !s ? "…" : fmtNum(s.totalCount)}
              </span>
            </div>
            <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
              {loading ? "…" : detail}
            </p>
          </div>
        );
      })}
    </div>
  );
}

// Filter row: date range + sort direction.
function FilterBar({ filters, onChange, onReset }) {
  const openPicker = (e) => {
    try {
      e.currentTarget.showPicker();
    } catch {
      e.currentTarget.focus();
    }
  };
  const ascending = filters.sortOrder === "asc";
  const SortArrow = ascending ? ArrowUp : ArrowDown;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900">
      {[
        ["startDate", "From"],
        ["endDate", "To"],
      ].map(([field, label]) => (
        <label
          key={field}
          className={`flex items-center gap-1.5 text-xs font-medium ${MUTED}`}
        >
          {label}
          <input
            type="date"
            value={filters[field]}
            onChange={(e) => onChange({ [field]: e.target.value })}
            onClick={openPicker}
            className={`${CONTROL} cursor-pointer dark:[color-scheme:dark]`}
          />
        </label>
      ))}

      <button
        type="button"
        onClick={() => onChange({ sortOrder: ascending ? "desc" : "asc" })}
        className={`${CONTROL} flex cursor-pointer items-center gap-1.5`}
      >
        <SortArrow className="h-3.5 w-3.5" />
        {ascending ? "Ascending" : "Descending"}
      </button>

      {(filters.startDate || filters.endDate) && (
        <button
          type="button"
          onClick={onReset}
          className={`${CONTROL} cursor-pointer !text-red-500 dark:!text-red-400`}
        >
          Clear dates
        </button>
      )}
    </div>
  );
}

function SortHeader({ field, label, filters, onChange }) {
  const active = filters.sortBy === field;
  const Arrow = !active
    ? ArrowUpDown
    : filters.sortOrder === "desc"
      ? ArrowDown
      : ArrowUp;

  return (
    <button
      type="button"
      onClick={() =>
        onChange({
          sortBy: field,
          sortOrder: active && filters.sortOrder === "desc" ? "asc" : "desc",
        })
      }
      className={`flex w-full cursor-pointer items-center gap-1 text-xs font-medium uppercase tracking-wide hover:text-slate-700 dark:hover:text-slate-200 ${MUTED}`}
    >
      {label}
      <Arrow className={`h-3 w-3 ${active ? "" : "opacity-40"}`} />
    </button>
  );
}

// Inline editable "Extra" cell. The endpoint increments the stored value,
// so this asks for a delta (+/-), not a replacement number.
function ExtraCell({ job }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");

  const extraUpdatingId = usePackagingJobStore((s) => s.extraUpdatingId);
  const extraUpdateError = usePackagingJobStore((s) => s.extraUpdateError);
  const addExtraPackaging = usePackagingJobStore((s) => s.addExtraPackaging);

  const isSaving = extraUpdatingId === job.id;

  const startEditing = (e) => {
    e.stopPropagation();
    setValue("");
    setEditing(true);
  };

  const cancelEditing = (e) => {
    e?.stopPropagation();
    setEditing(false);
    setValue("");
  };

  const submit = async (e) => {
    e.stopPropagation();
    const delta = Number(value);
    if (!value || Number.isNaN(delta) || delta === 0) return;

    const ok = await addExtraPackaging(job.id, delta);
    if (ok) {
      setEditing(false);
      setValue("");
    }
  };

  const iconButton =
    "flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800";

  if (!editing) {
    return (
      <div
        className="flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {fmtNum(job.extra)}
        </span>
        <button
          type="button"
          onClick={startEditing}
          title="Add extra"
          className={`${iconButton} text-slate-400`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1">
        <input
          type="number"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit(e);
            if (e.key === "Escape") cancelEditing(e);
          }}
          placeholder="±qty"
          disabled={isSaving}
          className={`${CONTROL} !h-7 w-20 tabular-nums disabled:opacity-50`}
        />
        <button
          type="button"
          onClick={submit}
          disabled={isSaving}
          title="Save"
          className={`${iconButton} text-emerald-600`}
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={cancelEditing}
          disabled={isSaving}
          title="Cancel"
          className={`${iconButton} text-slate-400`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {extraUpdateError && (
        <span className="text-[11px] text-red-500 dark:text-red-400">
          {extraUpdateError}
        </span>
      )}
    </div>
  );
}

const COLUMNS = [
  ["deliveryDate", "Delivery date"],
  ["totalOrders", "Orders"],
  ["totalSubscriptions", "Subs"],
  ["extra", "Extra"],
  ["totalCount", "Total"],
  ["createdAt", "Generated"],
];

function JobsTable({ jobs, filters, onChange, onSelect, footer }) {
  if (!jobs.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <Boxes className="h-8 w-8 text-slate-300 dark:text-slate-600" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          No packaging jobs in this range
        </p>
        <p className="text-xs text-slate-400">
          Try widening the date filter or clearing it.
        </p>
      </div>
    );
  }

  return (
    <DataTable
      fillHeight
      stickyHeader
      footer={footer}
      className="lg:min-h-0 lg:flex-1 [&_.cms-table-scroll]:lg:min-h-0 [&_.cms-table-scroll]:lg:flex-1 [&_th]:!h-auto [&_th]:!py-2 [&_td]:!py-1.5"
    >
      <TableHeader>
        <TableRow noHover>
          {COLUMNS.map(([field, label]) => (
            <TableHead key={field}>
              <SortHeader
                field={field}
                label={label}
                filters={filters}
                onChange={onChange}
              />
            </TableHead>
          ))}
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => (
          <TableRow
            key={job.id}
            clickable
            onClick={() => onSelect(job.id)}
            className="hover:bg-sky-50/60 dark:hover:bg-slate-800/60"
          >
            <TableCell>
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {fmtDate(job.deliveryDate)}
                </span>
                {isToday(job.deliveryDate) && (
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    Today
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell numeric className="font-mono">
              {fmtNum(job.totalOrders)}
            </TableCell>
            <TableCell numeric className="font-mono">
              {fmtNum(job.totalSubscriptions)}
            </TableCell>
            <TableCell>
              <ExtraCell job={job} />
            </TableCell>
            <TableCell
              numeric
              className="font-mono font-semibold text-slate-900 dark:text-slate-100"
            >
              {fmtNum(job.totalCount + job.extra)}
            </TableCell>
            <TableCell muted>{fmtDateTime(job.createdAt)}</TableCell>
            <TableCell>
              <span className="whitespace-nowrap text-xs font-medium text-sky-600 dark:text-sky-400">
                View breakdown &rsaquo;
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}

// Slide-over detail panel: per-variant breakdown for one packaging job.
function JobDetailPanel({ onClose }) {
  // Individual selectors only, to avoid the Zustand infinite re-render bug.
  // The row click already started the fetch.
  const job = usePackagingJobStore((s) => s.selectedJob);
  const loading = usePackagingJobStore((s) => s.selectedJobLoading);
  const error = usePackagingJobStore((s) => s.selectedJobError);

  const details = job?.packagingDetails ?? [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/30 dark:bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl dark:border-l dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className={`text-sm font-medium ${MUTED}`}>Packaging job</h2>
            <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {job ? fmtDate(job.deliveryDate) : loading ? "Loading…" : "—"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading && (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {job && !loading && (
            <>
              <div className="mb-5 grid grid-cols-3 gap-2">
                {[
                  [ShoppingBag, job.totalOrders, "Orders"],
                  [Repeat, job.totalSubscriptions, "Subscriptions"],
                  [Package, job.totalCount, "Total"],
                ].map(([Icon, value, label]) => (
                  <div
                    key={label}
                    className="rounded-md bg-slate-50 p-3 text-center dark:bg-slate-800/70"
                  >
                    <Icon className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                    <p className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {fmtNum(value)}
                    </p>
                    <p className={`text-[11px] ${MUTED}`}>{label}</p>
                  </div>
                ))}
              </div>

              <h3
                className={`mb-2 text-xs font-medium uppercase tracking-wide ${MUTED}`}
              >
                Breakdown by variant
              </h3>

              {details.length === 0 ? (
                <p className="rounded-md border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400 dark:border-slate-700">
                  No variant breakdown recorded for this job.
                </p>
              ) : (
                <DataTable stickyHeader maxHeight="max-h-[45dvh]">
                  <TableHeader>
                    <TableRow noHover>
                      <TableHead>Variant</TableHead>
                      <TableHead align="right">Bottles</TableHead>
                      <TableHead align="right">Total volume</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {details.map((d) => (
                      <TableRow key={d.variantId}>
                        <TableCell>
                          {d.quantity} {d.unit}
                        </TableCell>
                        <TableCell
                          align="right"
                          numeric
                          muted
                          className="font-mono"
                        >
                          {fmtNum(d.bottleCount)}
                        </TableCell>
                        <TableCell
                          align="right"
                          numeric
                          className="font-mono font-medium text-slate-900 dark:text-slate-100"
                        >
                          {fmtNum(d.quantity * d.bottleCount)} {d.unit}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </DataTable>
              )}

              <p className="mt-4 text-xs text-slate-400">
                Generated {fmtDateTime(job.createdAt)}
                {job.updatedAt !== job.createdAt &&
                  ` · Updated ${fmtDateTime(job.updatedAt)}`}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PackagingJob() {
  // Individual selectors throughout. Never select an object literal here.
  const filters = usePackagingJobStore((s) => s.filters);
  const jobs = usePackagingJobStore((s) => s.jobs);
  const pagination = usePackagingJobStore((s) => s.pagination);
  const summary = usePackagingJobStore((s) => s.summary);
  const loading = usePackagingJobStore((s) => s.loading);
  const refreshing = usePackagingJobStore((s) => s.refreshing);
  const selectedJobId = usePackagingJobStore((s) => s.selectedJobId);

  const fetchPackagingJobs = usePackagingJobStore((s) => s.fetchPackagingJobs);
  const getPackagingDetailsById = usePackagingJobStore(
    (s) => s.getPackagingDetailsById,
  );
  const setFilters = usePackagingJobStore((s) => s.setFilters);
  const setPage = usePackagingJobStore((s) => s.setPage);
  const resetFilters = usePackagingJobStore((s) => s.resetFilters);
  const clearSelectedJob = usePackagingJobStore((s) => s.clearSelectedJob);
  const generatePackagingJob = usePackagingJobStore(
    (s) => s.generatePackagingJob,
  );

  useEffect(() => {
    if (Boolean(filters.startDate) !== Boolean(filters.endDate)) return;
    fetchPackagingJobs();
  }, [filters]);

  const rangeLabel = useMemo(() => {
    if (!filters.startDate && !filters.endDate) return "All time";
    if (filters.startDate && filters.endDate) {
      return `${fmtDate(filters.startDate)} – ${fmtDate(filters.endDate)}`;
    }
    return "Select both dates to apply filter";
  }, [filters.startDate, filters.endDate]);

  if (loading) {
    return <Loader text="Loading Packaging Jobs..." />;
  }

  return (
    <div className="cms-page-locked">
      <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
        {/* Single header row: title, summary, refresh */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div>
            <h1 className="cms-page-title">Packaging jobs</h1>
            <p className={`text-[11px] ${MUTED}`}>{rangeLabel}</p>
          </div>

          <SummaryStrip summary={summary} loading={loading && !summary} />

          <div className="ml-auto [&_button]:h-8">
            <SplitButton
              variant="outline"
              disabled={refreshing}
              onClick={() => fetchPackagingJobs(true)}
              className="!bg-slate-100 !text-gray-700 hover:!bg-slate-200 dark:!bg-slate-800 dark:!text-slate-200 dark:hover:!bg-slate-700"
              menuContent={
                <SplitButtonItem
                  onClick={() => generatePackagingJob()}
                  disabled={refreshing}
                >
                  <div className="flex w-full items-center gap-2">
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Regenerate</span>
                  </div>
                </SplitButtonItem>
              }
            >
              <div className="flex items-center gap-2">
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </div>
            </SplitButton>
          </div>
        </div>

        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
        />

        <JobsTable
          jobs={jobs}
          filters={filters}
          onChange={setFilters}
          onSelect={getPackagingDetailsById}
          footer={
            pagination ? (
              <TablePagination
                page={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalRecords}
                pageSize={pagination.limit}
                hasPrevPage={pagination.hasPrevPage}
                hasNextPage={pagination.hasNextPage}
                loading={loading}
                onPageChange={(nextPage) => setPage(nextPage)}
              />
            ) : null
          }
        />
      </div>

      {selectedJobId && <JobDetailPanel onClose={clearSelectedJob} />}
    </div>
  );
}
