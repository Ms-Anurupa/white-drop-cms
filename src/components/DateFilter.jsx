import { useRef } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";

const DateFilter = ({
  filters = [],
  activeFilter,
  onFilterChange,
  showRange = true,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onClear,
  rangeLabel,
  bare = false,
  className = "",
  dateFilterType,
  onDateTypeChange,
  dateTypeOptions = [],
}) => {
  const hasPills = filters.length > 0;

  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);

  const openDatePicker = (ref) => {
    const input = ref.current;
    if (!input) return;

    try {
      if (typeof input.showPicker === "function") {
        input.showPicker();
      } else {
        input.focus();
        input.click();
      }
    } catch {
      input.focus();
    }
  };

  const dateInputClass =
    "h-8 w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-2 text-xs font-normal text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:[color-scheme:dark]";

  return (
    <div
      className={`${className} ${
        !bare ? "rounded-2xl border border-gray-100 bg-white p-2.5 sm:p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900" : ""
      } flex flex-wrap items-end gap-2`}
    >
      {/* FILTER PILLS */}
      {hasPills && (
        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => onFilterChange?.(filter.key)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-normal transition whitespace-nowrap ${
                activeFilter === filter.key
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {filter.label}

              {filter.count !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-normal ${
                    activeFilter === filter.key
                      ? "bg-white/20 text-white"
                      : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {filter.count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* RANGE LABEL */}
      {!hasPills && rangeLabel && (
        <div className="flex items-center gap-1.5 pb-1.5 text-xs text-gray-500 dark:text-slate-400">
          <CalendarRange size={14} />
          <span className="font-normal">{rangeLabel}</span>
        </div>
      )}

      {/* DATE RANGE */}
      {showRange && (
        <div className="flex flex-wrap items-end gap-1.5">
          {/* DATE TYPE */}
          {dateTypeOptions.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-normal text-gray-500 dark:text-slate-400">
                Filter date by
              </label>

              <div className="relative">
                <select
                  value={dateFilterType || dateTypeOptions[0]?.value || ""}
                  onChange={(e) => onDateTypeChange?.(e.target.value)}
                  className="h-8 min-w-[120px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-2.5 pr-7 text-xs font-normal text-gray-700 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {dateTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
                />
              </div>
            </div>
          )}

          {/* FROM DATE */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-normal text-gray-500 dark:text-slate-400">
              From
            </label>

            <div
              onClick={() => openDatePicker(fromDateRef)}
              className="date-click-area flex h-8 w-[116px] cursor-pointer items-center rounded-lg"
            >
              <input
                ref={fromDateRef}
                type="date"
                value={fromDate || ""}
                max={toDate || undefined}
                onChange={(e) => onFromDateChange?.(e.target.value)}
                onClick={() => openDatePicker(fromDateRef)}
                className={dateInputClass}
              />
            </div>
          </div>

          <span className="pb-1.5 text-xs text-gray-300 dark:text-slate-600">→</span>

          {/* TO DATE */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-normal text-gray-500 dark:text-slate-400">To</label>

            <div
              onClick={() => openDatePicker(toDateRef)}
              className="date-click-area flex h-8 w-[116px] cursor-pointer items-center rounded-lg"
            >
              <input
                ref={toDateRef}
                type="date"
                value={toDate || ""}
                min={fromDate || undefined}
                onChange={(e) => onToDateChange?.(e.target.value)}
                onClick={() => openDatePicker(toDateRef)}
                className={dateInputClass}
              />
            </div>
          </div>

          {/* CLEAR */}
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={onClear}
              className="h-8 shrink-0 cursor-pointer rounded-lg border border-red-200 px-2.5 text-xs font-normal text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default DateFilter;
