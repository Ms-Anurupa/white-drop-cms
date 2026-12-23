import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  RotateCcw,
  AlertCircle,
  Inbox,
  RefreshCw,
} from "lucide-react";
import expenseStore, { PAGE_LIMIT } from "../zustand/Store/expenseStore";
import CategorySelect from "../components/CategorySelect";
import excelStore from "@/zustand/Store/excelStore";
import { toast } from "react-toastify";
import ExportModal from "./ExportExcelButton";
import ExportExcelButton from "./ExportExcelButton";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";
import TablePagination from "@/components/ui/TablePagination";

const DATE_PILLS = [
  { label: "All Time", value: "" },
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "This Week", value: "this_week" },
  { label: "This Month", value: "this_month" },
  { label: "Custom Range", value: "custom" },
];

const inr = (n) =>
  n !== null && n !== undefined
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(Number(n))
    : "—";

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const StatusBadge = ({ status }) => {
  if (!status)
    return <span className="text-slate-400 dark:text-slate-500">—</span>;
  const isFiled =
    status.toLowerCase() === "filed" || status.toLowerCase() === "yes";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
        isFiled
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60"
          : "bg-amber-50 text-amber-700 border border-amber-200/60 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60"
      }`}
    >
      {status}
    </span>
  );
};

const MetricCard = ({ label, amount, highlight = false }) => (
  <div
    title={`${label}: ${inr(amount)}`}
    className={`min-w-0 rounded-lg border px-2.5 py-1.5 ${
      highlight
        ? "border-blue-200 bg-blue-50/60 dark:border-blue-800/70 dark:bg-blue-950/40"
        : "border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900"
    }`}
  >
    <p className="truncate text-[10px] font-medium leading-3 text-slate-500 dark:text-slate-400">
      {label}
    </p>
    <p
      className={`mt-0.5 truncate text-[13px] font-bold leading-4 tabular-nums ${
        highlight
          ? "text-blue-600 dark:text-blue-400"
          : "text-slate-900 dark:text-slate-100"
      }`}
    >
      {inr(amount)}
    </p>
  </div>
);

const ExpenseListing = () => {
  const navigate = useNavigate();

  const expenses = expenseStore((s) => s.expenses);
  const pagination = expenseStore((s) => s.pagination);
  const meta = expenseStore((s) => s.meta);
  const loading = expenseStore((s) => s.loading);
  const error = expenseStore((s) => s.error);
  const filters = expenseStore((s) => s.filters);
  const getExpenseListing = expenseStore((s) => s.getExpenseListing);
  const setFilter = expenseStore((s) => s.setFilter);
  const setDateFilter = expenseStore((s) => s.setDateFilter);
  const setPage = expenseStore((s) => s.setPage);
  const resetFilters = expenseStore((s) => s.resetFilters);
  const categories = expenseStore((s) => s.categories);

  const { downloadExcel, isDownloading } = excelStore();

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const hasStartedLoading = useRef(false);

  const handleRefresh = () => {
    getExpenseListing();
  };

  useEffect(() => {
    if (loading) {
      hasStartedLoading.current = true;
    } else if (hasStartedLoading.current) {
      setInitialLoadDone(true);
    }
  }, [loading]);

  useEffect(() => {
    if (
      filters.dateFilter === "custom" &&
      (!filters.dateFrom || !filters.dateTo)
    )
      return;

    const t = setTimeout(getExpenseListing, filters.search ? 400 : 0);
    return () => clearTimeout(t);
  }, [
    filters.page,
    filters.limit,
    filters.category,
    filters.dateFilter,
    filters.dateFrom,
    filters.dateTo,
    filters.search,
    getExpenseListing,
  ]);

  const serial = (idx) => (pagination.page - 1) * PAGE_LIMIT + idx + 1;

  // True while the store is fetching, and also for the brief window before
  // the very first fetch has kicked in (so we never flash an empty state).
  const showSkeleton = loading || !initialLoadDone;
  const selectedCategory = categories.find(
    (category) => category.id === filters.category,
  );
  const exportType =
    selectedCategory?.name?.toLowerCase() === "salary" ? "salary" : "expense";
  console.log(exportType);
  console.log(selectedCategory);

  const paginationFooter =
    pagination.totalPages > 1 ? (
      <TablePagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.total}
        pageSize={filters.limit || PAGE_LIMIT}
        hasPrevPage={pagination.hasPrevPage}
        hasNextPage={pagination.hasNextPage}
        loading={showSkeleton}
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    ) : null;

  return (
    <div className="cms-page-locked gap-2 sm:gap-2.5">
      {/* Single header row: title, totals, actions */}
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div
          className="flex items-center gap-2"
          title="Comprehensive ledger showing purchase, GST, and filing breakdown."
        >
          <h1 className="cms-page-title">Expenses</h1>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {pagination.total || 0}
          </span>
        </div>

        <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:grid-cols-5 xl:order-none xl:w-auto xl:min-w-0 xl:flex-1">
          <MetricCard label="Today" amount={meta.today} />
          <MetricCard label="Yesterday" amount={meta.yesterday} />
          <MetricCard label="This Week" amount={meta.this_week} />
          <MetricCard label="This Month" amount={meta.this_month} />
          <MetricCard
            label={filters.dateFilter ? "Filtered Total" : "All Time Total"}
            amount={meta.totalAmount}
            highlight
          />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            title="Refresh"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {(!selectedCategory || exportType === "salary") && (
            <ExportExcelButton type={exportType} />
          )}

          <button
            type="button"
            onClick={() => navigate("/dashboard/create-expense")}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3 text-xs font-medium text-white shadow-sm hover:bg-blue-700 active:scale-[0.98]"
          >
            <Plus size={15} />
            Create Expense
          </button>
        </div>
      </div>

      {/* Single filter row */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex max-w-full items-center gap-1 overflow-x-auto">
          {DATE_PILLS.map((pill) => {
            const active = filters.dateFilter === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => setDateFilter(pill.value)}
                className={`h-8 cursor-pointer whitespace-nowrap rounded-lg px-2 text-xs font-medium ${
                  active
                    ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {filters.dateFilter === "custom" &&
          ["dateFrom", "dateTo"].map((key) => (
            <input
              key={key}
              type="date"
              aria-label={key === "dateFrom" ? "From date" : "To date"}
              value={filters[key]}
              min={key === "dateTo" ? filters.dateFrom || undefined : undefined}
              max={key === "dateFrom" ? filters.dateTo || undefined : undefined}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  e.currentTarget.focus();
                }
              }}
              onChange={(e) => setFilter(key, e.target.value)}
              className="h-8 w-36 cursor-pointer rounded-lg border border-slate-200 bg-slate-50/50 px-2 text-xs text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark]"
            />
          ))}

        <div className="relative min-w-[180px] flex-1">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={filters.search}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search vendor / supplier..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-8 pr-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-500/20"
          />
        </div>

        <div className="w-44">
          <CategorySelect
            value={filters.category}
            onChange={(id) => setFilter("category", id)}
            placeholder="All Categories"
            allowClear
          />
        </div>

        <button
          type="button"
          onClick={resetFilters}
          title="Reset Filters"
          aria-label="Reset Filters"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Comprehensive Table */}
      <DataTable
        fillHeight
        stickyHeader
        nowrap
        footer={paginationFooter}
        scrollClassName={expenses.length >= 5 ? "lg:min-h-[220px]" : ""}
        className="expense-table-card [&_th]:!h-auto [&_th]:!py-1.5 [&_td]:!py-1.5"
      >
        <TableHeader>
          {/* Categorized Column Headers */}
          <TableRow noHover className="bg-slate-100/80 dark:bg-slate-800">
            <TableHead
              colSpan={6}
              className="text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700"
            >
              Basic Expense Details
            </TableHead>
            <TableHead
              colSpan={7}
              className="text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700"
            >
              Invoice & Supplier Details
            </TableHead>
            <TableHead
              colSpan={6}
              className="text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700"
            >
              Tax Breakdown
            </TableHead>
            <TableHead
              colSpan={4}
              className="text-slate-600 dark:text-slate-300"
            >
              Filing Compliance
            </TableHead>
          </TableRow>
          <TableRow noHover>
            <TableHead className="px-3 border-r border-slate-100 dark:border-slate-800">
              #
            </TableHead>
            <TableHead>Expense Details</TableHead>
            <TableHead>Expense Head</TableHead>
            <TableHead className="px-3">Qty</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="border-r border-slate-200 dark:border-slate-700">
              Expense Date
            </TableHead>

            <TableHead>Supplier Name</TableHead>
            <TableHead>GSTIN</TableHead>
            <TableHead>Invoice #</TableHead>
            <TableHead>Invoice Type</TableHead>
            <TableHead>Invoice Date</TableHead>
            <TableHead>Invoice Value</TableHead>
            <TableHead className="border-r border-slate-200 dark:border-slate-700">
              Place of Supply
            </TableHead>

            <TableHead>Taxable Value</TableHead>
            <TableHead>IGST</TableHead>
            <TableHead>CGST</TableHead>
            <TableHead>SGST / UTGST</TableHead>
            <TableHead>Cess</TableHead>
            <TableHead className="border-r border-slate-200 dark:border-slate-700">
              Reverse Tax (Rate)
            </TableHead>

            <TableHead>GSTR-1 Status</TableHead>
            <TableHead>GSTR-1 Period</TableHead>
            <TableHead>GSTR-1 Date</TableHead>
            <TableHead>GSTR-3B Status</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {showSkeleton &&
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i} noHover>
                <TableCell colSpan={23}>
                  <div className="h-5 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
                </TableCell>
              </TableRow>
            ))}

          {!showSkeleton &&
            expenses.map((expense, idx) => (
              <TableRow key={expense.id}>
                {/* Basic Purchase Details */}
                <TableCell
                  numeric
                  muted
                  className="px-3 font-mono border-r border-slate-100 dark:border-slate-800"
                >
                  {serial(idx)}
                </TableCell>
                <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                  <div>{expense.itemName}</div>
                  {expense.notes && (
                    <div
                      title={expense.notes}
                      className="max-w-[180px] truncate text-[11px] font-normal leading-3 text-slate-400 dark:text-slate-500"
                    >
                      {expense.notes}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {expense.category?.name || expense.category || "—"}
                  </span>
                </TableCell>
                <TableCell className="px-3">
                  {expense.quantity
                    ? `${expense.quantity} ${expense.unit || ""}`.trim()
                    : "—"}
                </TableCell>
                <TableCell
                  numeric
                  className="font-bold text-slate-900 dark:text-slate-100"
                >
                  {inr(
                    expense.category?.name === "SALARY" ||
                      expense.category?.name === "SALARY_ADVANCE"
                      ? expense.price
                      : expense.price * expense.quantity,
                  )}
                </TableCell>
                <TableCell
                  muted
                  className="border-r border-slate-200 dark:border-slate-800"
                >
                  {formatDate(expense.purchaseDate)}
                </TableCell>

                {/* Invoice & Supplier Details */}
                <TableCell className="font-medium text-slate-800 dark:text-slate-200">
                  {expense.supplierName || "—"}
                </TableCell>
                <TableCell className="font-mono">
                  {expense.gstin || "—"}
                </TableCell>
                <TableCell className="font-mono">
                  {expense.invoiceNumber || "—"}
                </TableCell>
                <TableCell>{expense.invoiceType || "—"}</TableCell>
                <TableCell muted>{formatDate(expense.invoiceDate)}</TableCell>
                <TableCell numeric className="font-medium">
                  {inr(expense.invoiceValue)}
                </TableCell>
                <TableCell className="border-r border-slate-200 dark:border-slate-800">
                  {expense.placeOfSupply || "—"}
                </TableCell>

                {/* Tax Breakdown */}
                <TableCell numeric className="font-medium">
                  {inr(expense.taxableValue)}
                </TableCell>
                <TableCell numeric>{inr(expense.integratedTax)}</TableCell>
                <TableCell numeric>{inr(expense.centralTax)}</TableCell>
                <TableCell numeric>{inr(expense.stateUtTax)}</TableCell>
                <TableCell numeric>{inr(expense.cess)}</TableCell>
                <TableCell className="border-r border-slate-200 dark:border-slate-800">
                  {expense.supplyAttractReverseTax ? (
                    <span>
                      {expense.supplyAttractReverseTax}{" "}
                      {expense.reverseTaxRate
                        ? `(${expense.reverseTaxRate}%)`
                        : ""}
                    </span>
                  ) : (
                    "—"
                  )}
                </TableCell>

                {/* Filing Compliance */}
                <TableCell>
                  <StatusBadge status={expense.gstr1IffGstr1A5FilingStatus} />
                </TableCell>
                <TableCell>
                  {expense.gstr1IffGstr1A5FilingPeriod || "—"}
                </TableCell>
                <TableCell muted>
                  {formatDate(expense.gstr1IffGstr1A5FilingDate)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={expense.gstr3bFilingStatus} />
                </TableCell>
              </TableRow>
            ))}

          {!showSkeleton && expenses.length === 0 && !error && (
            <TableRow noHover>
              <TableCell colSpan={23} className="px-4 text-center">
                <div className="mx-auto mt-10 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  <Inbox size={24} />
                </div>
                <p className="mb-10 mt-3 text-base font-semibold text-slate-800 dark:text-slate-200">
                  No expense entries found
                </p>
              </TableCell>
            </TableRow>
          )}

          {!showSkeleton && error && (
            <TableRow noHover>
              <TableCell colSpan={23} className="px-4 text-center">
                <div className="mx-auto mt-8 flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                  <AlertCircle size={20} />
                </div>
                <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={getExpenseListing}
                  className="mb-8 mt-3 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Try Again
                </button>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </DataTable>
    </div>
  );
};

export default ExpenseListing;
