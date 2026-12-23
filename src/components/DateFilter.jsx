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
  children,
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
    "h-full w-full min-w-0 sm:w-[104px] cursor-pointer border-0 bg-transparent p-0 text-[11px] sm:text-xs font-normal text-gray-700 outline-none dark:text-slate-200 dark:[color-scheme:dark]";

  const dateCapsuleClass =
    "date-click-area flex h-7 sm:h-8 min-w-0 flex-1 sm:flex-initial cursor-pointer items-center gap-1 sm:gap-1.5 rounded-lg border border-gray-200 bg-white px-1.5 sm:px-2 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900";

  return (
    <div
      className={`${className} ${
        !bare
          ? "rounded-xl border border-gray-100 bg-white p-2 sm:px-3 sm:py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          : "w-full"
      } flex flex-wrap items-center gap-1.5 sm:gap-2`}
    >
      {/* FILTER PILLS */}
      {hasPills && (
        <div className="flex w-full sm:w-auto flex-nowrap sm:flex-wrap items-center gap-1 sm:gap-1.5 overflow-x-auto">
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => onFilterChange?.(filter.key)}
              className={`inline-flex h-7 sm:h-8 shrink-0 cursor-pointer items-center gap-1 sm:gap-1.5 rounded-full border px-2 sm:px-2.5 text-[11px] sm:text-xs font-normal transition whitespace-nowrap ${
                activeFilter === filter.key
                  ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              {filter.label}

              {filter.count !== undefined && (
                <span
                  className={`rounded-full px-1 sm:px-1.5 py-0.5 text-[10px] sm:text-[11px] leading-none font-normal ${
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
        <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
          <CalendarRange size={14} />
          <span className="font-normal">{rangeLabel}</span>
        </div>
      )}

      {/* DATE RANGE + OPTIONAL RIGHT CONTROLS */}
      {showRange && (
        <div
          className={`flex w-full sm:w-auto flex-1 flex-wrap items-center gap-1.5 ${
            !bare ? "xl:ml-auto xl:flex-initial" : ""
          }`}
        >
          {/* DATE TYPE */}
          {dateTypeOptions.length > 0 && (
            <div className="relative order-1 min-w-0 flex-1 sm:order-none sm:flex-initial">
              <select
                aria-label="Filter date by"
                value={dateFilterType || dateTypeOptions[0]?.value || ""}
                onChange={(e) => onDateTypeChange?.(e.target.value)}
                className="h-7 sm:h-8 w-full sm:w-auto sm:min-w-[120px] cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-2 sm:pl-2.5 pr-6 sm:pr-7 text-[11px] sm:text-xs font-normal text-gray-700 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {dateTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={13}
                className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
              />
            </div>
          )}

          {/* FROM + TO CAPSULES */}
          <div className="order-3 flex w-full items-center gap-1 sm:order-none sm:w-auto sm:gap-1.5">
            <div
              onClick={() => openDatePicker(fromDateRef)}
              className={dateCapsuleClass}
            >
              <span className="shrink-0 text-[10px] sm:text-[11px] text-gray-400 dark:text-slate-500">
                From
              </span>
              <input
                ref={fromDateRef}
                type="date"
                aria-label="From date"
                value={fromDate || ""}
                max={toDate || undefined}
                onChange={(e) => onFromDateChange?.(e.target.value)}
                onClick={() => openDatePicker(fromDateRef)}
                className={dateInputClass}
              />
            </div>

            <span className="shrink-0 text-[11px] sm:text-xs text-gray-300 dark:text-slate-600">
              →
            </span>

            <div
              onClick={() => openDatePicker(toDateRef)}
              className={dateCapsuleClass}
            >
              <span className="shrink-0 text-[10px] sm:text-[11px] text-gray-400 dark:text-slate-500">
                To
              </span>
              <input
                ref={toDateRef}
                type="date"
                aria-label="To date"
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
              className="order-4 h-7 sm:order-none sm:h-8 shrink-0 cursor-pointer rounded-lg border border-red-200 px-2 sm:px-2.5 text-[11px] sm:text-xs font-normal text-red-600 transition hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Clear
            </button>
          )}

          {children}
        </div>
      )}
    </div>
  );
};

export default DateFilter;
