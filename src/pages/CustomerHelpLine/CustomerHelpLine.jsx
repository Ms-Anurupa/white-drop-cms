import { useEffect, useState } from "react";
import {
  Mail,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Inbox,
  X,
} from "lucide-react";
import contactUsStore from "@/zustand/Store/contactusStore";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";

const DATE_FILTERS = [
  { label: "All", value: "" },
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This Week", value: "this_week" },
  { label: "This Month", value: "this_month" },
];

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const CustomerHelpLine = () => {
  // Individual primitive/function selectors — an object-literal selector here
  // creates a new reference every render and caused the Inventory.jsx crash.
  const contacts = contactUsStore((s) => s.contacts);
  const pagination = contactUsStore((s) => s.pagination);
  const filter = contactUsStore((s) => s.filter);
  const fromDate = contactUsStore((s) => s.fromDate);
  const toDate = contactUsStore((s) => s.toDate);
  const loading = contactUsStore((s) => s.loading);
  const error = contactUsStore((s) => s.error);
  const fetchContactUsReqs = contactUsStore((s) => s.fetchContactUsReqs);
  const setFilter = contactUsStore((s) => s.setFilter);
  const setDateRange = contactUsStore((s) => s.setDateRange);
  const setPage = contactUsStore((s) => s.setPage);

  // Local draft inputs so the API isn't called on every keystroke — synced
  // from the store so an external reset (e.g. `reset()`) clears them too.
  const [draftFrom, setDraftFrom] = useState(fromDate);
  const [draftTo, setDraftTo] = useState(toDate);

  useEffect(() => {
    setDraftFrom(fromDate);
    setDraftTo(toDate);
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchContactUsReqs();
  }, [fetchContactUsReqs]);

  const isPartialDraft = Boolean(draftFrom) !== Boolean(draftTo);
  const isDirty = draftFrom !== fromDate || draftTo !== toDate;

  const handleApplyRange = () => {
    if (isPartialDraft) return;
    setDateRange(draftFrom, draftTo);
  };

  const handleClearRange = () => {
    setDraftFrom("");
    setDraftTo("");
    setDateRange("", "");
  };

  const { page, totalPages, total } = pagination;

  return (
    <div className="cms-page">
      {/* HEADER */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h1 className="cms-page-title">
            Customer Help Line
          </h1>

          {/* PRESET DATE FILTER */}
          <div className="flex flex-wrap gap-2">
            {DATE_FILTERS.map((f) => (
              <button
                key={f.value || "all"}
                onClick={() => setFilter(f.value)}
                className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  filter === f.value && !fromDate && !toDate
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-white dark:bg-slate-900 text-gray-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-sm border border-transparent dark:border-slate-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* CUSTOM DATE RANGE */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-gray-500 dark:text-slate-400">
            From
            <input
              type="date"
              value={draftFrom}
              max={draftTo || undefined}
              onChange={(e) => setDraftFrom(e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  e.currentTarget.focus();
                }
              }}
              className="ml-2 cursor-pointer rounded-lg bg-white dark:bg-slate-900 dark:border dark:border-slate-700 dark:text-slate-100 dark:[color-scheme:dark] px-2 py-1.5 text-xs shadow-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/50 sm:text-sm"
            />
          </label>

          <label className="text-xs text-gray-500 dark:text-slate-400">
            To
            <input
              type="date"
              value={draftTo}
              min={draftFrom || undefined}
              onChange={(e) => setDraftTo(e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  e.currentTarget.focus();
                }
              }}
              className="ml-2 cursor-pointer rounded-lg bg-white dark:bg-slate-900 dark:border dark:border-slate-700 dark:text-slate-100 dark:[color-scheme:dark] px-2 py-1.5 text-xs shadow-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/50 sm:text-sm"
            />
          </label>

          <button
            type="button"
            onClick={handleApplyRange}
            disabled={isPartialDraft || !isDirty}
            className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            Apply
          </button>

          {(fromDate || toDate || draftFrom || draftTo) && (
            <button
              type="button"
              onClick={handleClearRange}
              className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-gray-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600 dark:hover:text-red-400 sm:text-sm"
            >
              <X size={14} />
              Clear
            </button>
          )}

          {isPartialDraft && (
            <span className="text-xs text-amber-600 dark:text-amber-400">
              Pick both a from and a to date.
            </span>
          )}
        </div>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-gray-400 dark:text-slate-500 gap-2">
          <Loader2 className="animate-spin" size={18} />
          <span className="text-sm">Loading requests...</span>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="flex flex-col items-center justify-center py-16 text-red-500 dark:text-red-400 gap-2">
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* EMPTY */}
      {!loading && !error && contacts.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400 dark:text-slate-500 gap-2">
          <Inbox size={28} />
          <span className="text-sm">No contact requests found.</span>
        </div>
      )}

      {!loading && !error && contacts.length > 0 && (
        <DataTable
          mobileBreakpoint="md"
          mobileView={contacts.map((c) => (
            <div key={c.id} className="p-4 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {c.name}
                </p>
                <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  {formatDate(c.createdAt)}
                </span>
              </div>

              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {c.subject}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {c.message}
              </p>

              <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 pt-1">
                <Mail size={12} /> {c.email}
              </p>
            </div>
          ))}
        >
          <TableHeader>
            <TableRow noHover>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {contacts.map((c) => (
              <TableRow key={c.id} className="align-top">
                <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                  {c.name}
                </TableCell>
                <TableCell>
                  <span className="flex items-center gap-1">
                    <Mail size={14} className="text-slate-400 shrink-0" />{" "}
                    {c.email}
                  </span>
                </TableCell>
                <TableCell className="text-slate-700 dark:text-slate-200">
                  {c.subject}
                </TableCell>
                <TableCell className="text-slate-600 dark:text-slate-400 max-w-xs">
                  <p className="line-clamp-2" title={c.message}>
                    {c.message}
                  </p>
                </TableCell>
                <TableCell muted className="whitespace-nowrap">
                  {formatDate(c.createdAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>
      )}

      {/* PAGINATION */}
      <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-900 dark:border dark:border-slate-800 rounded-lg">
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400">
          Page {page} of {totalPages || 1} · {total} total
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => setPage(Math.max(page - 1, 1))}
            disabled={page === 1 || loading}
            className="cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-800 dark:text-slate-200 dark:border dark:border-slate-700 dark:hover:bg-slate-700 shadow disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>

          <button
            onClick={() => setPage(Math.min(page + 1, totalPages))}
            disabled={page === totalPages || loading}
            className="cursor-pointer p-2 rounded-lg bg-white dark:bg-slate-800 dark:text-slate-200 dark:border dark:border-slate-700 dark:hover:bg-slate-700 shadow disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerHelpLine;
