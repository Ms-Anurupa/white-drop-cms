import {
  Search,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ListFilter,
  Tag,
} from "lucide-react";

import { STATUS_TABS } from "../utils/offerUtils";

const OfferFilters = ({
  search,
  setSearch,
  activeTab,
  setActiveTab,
  offerType,
  setOfferType,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  onReset,
}) => {
  const handleSearch = (e) => setSearch(e.target.value);
  const handleStatusChange = (status) => setActiveTab(status);

  const handleFromDateChange = (e) => {
    const value = e.target.value;
    if (!value) return setFromDate("");
    setFromDate(value);
  };

  const handleToDateChange = (e) => {
    const value = e.target.value;
    if (!value) return setToDate("");
    setToDate(value);
  };

  const getStatusIcon = (key) => {
    switch (key) {
      case "ACTIVE":
        return <CheckCircle2 size={12} />;
      case "INACTIVE":
        return <XCircle size={12} />;
      default:
        return <ListFilter size={12} />;
    }
  };

  const hasActiveFilters = Boolean(
    search || offerType || fromDate || toDate || activeTab !== "ALL",
  );

  return (
    <div className="shrink-0 border-b border-[#E5E7F0] bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative w-full sm:w-52 lg:w-56">
          <Search
            size={14}
            strokeWidth={2}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA1B8] dark:text-slate-500"
          />
          <input
            type="text"
            value={search}
            onChange={handleSearch}
            placeholder="Search offers..."
            className="h-8 w-full rounded-lg border border-[#E5E7F0] bg-[#F7F8FC] pl-8 pr-2.5 text-xs font-medium text-[#12151F] outline-none transition-all placeholder:font-normal placeholder:text-[#9AA1B8] hover:border-[#D0D4E4] focus:border-[#6655DF] focus:bg-white focus:ring-2 focus:ring-[#6655DF]/12 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-[#8475F5] dark:focus:bg-slate-800 dark:focus:ring-[#6655DF]/25"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex h-8 shrink-0 items-center gap-0.5 overflow-x-auto rounded-lg border border-[#E5E7F0] bg-[#F7F8FC] p-0.5 dark:border-slate-800 dark:bg-slate-800/70">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleStatusChange(tab.key)}
                className={`flex h-6.5 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-all ${
                  isActive
                    ? "bg-white text-[#6655DF] shadow-sm ring-1 ring-[#E5E7F0] dark:bg-slate-900 dark:text-[#9B8FF7] dark:ring-slate-700"
                    : "text-[#5C6480] hover:bg-white/70 hover:text-[#12151F] dark:text-slate-400 dark:hover:bg-slate-700/70 dark:hover:text-slate-100"
                }`}
              >
                {getStatusIcon(tab.key)}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Offer Type */}
        <div className="relative w-full sm:w-40">
          <Tag
            size={12}
            strokeWidth={2}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA1B8] dark:text-slate-500"
          />
          <input
            type="text"
            value={offerType}
            onChange={(e) => setOfferType(e.target.value)}
            placeholder="Offer type..."
            aria-label="Offer type"
            className="h-8 w-full rounded-lg border border-[#E5E7F0] bg-[#F7F8FC] pl-7 pr-2.5 text-xs font-medium text-[#12151F] outline-none transition-all placeholder:font-normal placeholder:text-[#9AA1B8] hover:border-[#D0D4E4] focus:border-[#6655DF] focus:bg-white focus:ring-2 focus:ring-[#6655DF]/12 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-[#8475F5] dark:focus:bg-slate-800 dark:focus:ring-[#6655DF]/25"
          />
        </div>

        {/* Inline Date Range */}
        <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:flex-nowrap">
          <div className="flex h-8 flex-1 items-center gap-1 rounded-lg border border-[#E5E7F0] bg-[#F7F8FC] px-2 transition-colors focus-within:border-[#6655DF] focus-within:bg-white sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-[#8475F5]">
            <span className="shrink-0 text-[10px] font-medium text-[#9AA1B8] dark:text-slate-400">
              From
            </span>
            <input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={handleFromDateChange}
              onClick={(e) => {
                const input = e.currentTarget;
                try {
                  input?.showPicker();
                } catch {
                  input?.focus();
                }
              }}
              max={toDate || undefined}
              className="h-full w-full cursor-pointer bg-transparent text-[11px] font-medium text-[#5C6480] outline-none sm:w-auto dark:text-slate-200 dark:[color-scheme:dark]"
            />
          </div>

          <span className="hidden text-xs text-[#CBD1E0] sm:inline dark:text-slate-600">
            –
          </span>

          <div className="flex h-8 flex-1 items-center gap-1 rounded-lg border border-[#E5E7F0] bg-[#F7F8FC] px-2 transition-colors focus-within:border-[#6655DF] focus-within:bg-white sm:flex-initial dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-[#8475F5]">
            <span className="shrink-0 text-[10px] font-medium text-[#9AA1B8] dark:text-slate-400">
              To
            </span>
            <input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={handleToDateChange}
              onClick={(e) => {
                const input = e.currentTarget;
                try {
                  input?.showPicker();
                } catch {
                  input?.focus();
                }
              }}
              min={fromDate || undefined}
              className="h-full w-full cursor-pointer bg-transparent text-[11px] font-medium text-[#5C6480] outline-none sm:w-auto dark:text-slate-200 dark:[color-scheme:dark]"
            />
          </div>
        </div>

        {/* Reset */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#E5E7F0] bg-white px-2.5 text-[11px] font-semibold text-[#5C6480] transition-all hover:border-[#6655DF]/30 hover:bg-[#6655DF]/5 hover:text-[#6655DF] active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-[#8475F5]/40 dark:hover:bg-[#6655DF]/15 dark:hover:text-[#A59BF9]"
          >
            <RotateCcw size={12} strokeWidth={2} />
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

export default OfferFilters;
