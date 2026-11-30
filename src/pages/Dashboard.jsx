import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Layers,
  Package,
  PanelRightClose,
  PanelRightOpen,
  PieChart as PieChartIcon,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import productSaleStore, {
  expenseAnalyticsStore,
  orderAnalyticsStore,
} from "@/zustand/Store/analyticsStore";
import useThemeStore from "@/zustand/Store/themeStore";

/* ============================================================
   1. CONFIG & HELPERS
   ============================================================ */

const CATEGORY_COLORS = [
  "#2563EB",
  "#0D9488",
  "#EA580C",
  "#9333EA",
  "#DB2777",
  "#0891B2",
  "#65A30D",
  "#D97706",
  "#4F46E5",
  "#E11D48",
  "#0284C7",
  "#7C3AED",
  "#059669",
  "#C026D3",
  "#CA8A04",
  "#475569",
];
const CATEGORY_COLORS_DARK = [
  "#60A5FA",
  "#2DD4BF",
  "#FB923C",
  "#C084FC",
  "#F472B6",
  "#22D3EE",
  "#A3E635",
  "#FBBF24",
  "#818CF8",
  "#FB7185",
  "#38BDF8",
  "#A78BFA",
  "#34D399",
  "#E879F9",
  "#FACC15",
  "#94A3B8",
];
const getCategoryColor = (i, isDark = false) =>
  (isDark ? CATEGORY_COLORS_DARK : CATEGORY_COLORS)[i % CATEGORY_COLORS.length];

const YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => YEAR - i);
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const weeksIn = (y, m) => Math.ceil(daysIn(y, m) / 7);
const weekRange = (y, m, w) => [w * 7 + 1, Math.min(w * 7 + 7, daysIn(y, m))];

const TABS = [
  {
    id: "product",
    label: "Product",
    title: "Product sales",
    blurb: "Units sold across product categories.",
    metric: "Units sold",
    prefix: "",
    hue: "#2563EB",
    darkHue: "#60A5FA",
    managePath: "/dashboard/product",
    icon: Package,
    isDynamic: true,
    fetcher: "getProductAnalytics",
    categoryLabel: "Product",
    inverse: false,
  },
  {
    id: "expenses",
    label: "Expenses",
    title: "Expense analytics",
    blurb: "Where the money goes, by expense type.",
    metric: "Spend",
    prefix: "₹",
    hue: "#0D9488",
    darkHue: "#2DD4BF",
    managePath: "/dashboard/expense",
    icon: Wallet,
    isDynamic: true,
    fetcher: "getExpenseAnalytics",
    categoryLabel: "Expense",
    inverse: true, // rising spend is "bad"
  },
  {
    id: "orders",
    label: "Orders",
    title: "Order analytics",
    blurb:
      "Order revenue across Mini, Subscription, Corporate, Adhoc, and Special orders.",
    metric: "Order value",
    prefix: "₹",
    hue: "#EA580C",
    darkHue: "#FB923C",
    managePath: "/dashboard/orders",
    icon: ShoppingBag,
    isDynamic: true,
    fetcher: "getOrderAnalytics",
    categoryLabel: "Order type",
    inverse: false,
    categories: [
      "Mini Order",
      "Subscription Order",
      "Corporate Order",
      "Adhoc Sale",
      "Special Order",
    ],
  },
  {
    id: "customers",
    label: "Customers",
    title: "Customer analytics",
    blurb: "New customer acquisitions, by source.",
    metric: "New customers",
    prefix: "",
    hue: "#7C3AED",
    darkHue: "#A78BFA",
    managePath: "/dashboard/customer",
    icon: Users,
    isDynamic: false,
    categoryLabel: "Source",
    inverse: false,
    dailyBase: 32,
    categories: ["App", "Website", "Referral", "Corporate"],
  },
];

// Only the active tab's store is subscribed to (the old code subscribed to all three).
const STORES = {
  product: productSaleStore,
  expenses: expenseAnalyticsStore,
  orders: orderAnalyticsStore,
};

const sum = (arr = []) => arr.reduce((t, v) => t + (Number(v) || 0), 0);

const fmt = (v, pre = "") =>
  pre + Math.round(Number(v) || 0).toLocaleString("en-IN");

const compactFmt = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const fmtAxis = (v, pre = "") => pre + compactFmt.format(Number(v) || 0);

const pct = (part, whole, digits = 0) =>
  whole ? ((part / whole) * 100).toFixed(digits) : "0";

const truncateLabel = (str = "", max = 12) =>
  str.length > max ? `${str.slice(0, max - 1)}…` : str;

const tint = (hex, isDark, light, dark) => `${hex}${isDark ? dark : light}`;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-slate-300";

/* Deterministic mock data for tabs that have no API yet. */
const getStaticSeries = (tab, filters) => {
  let labels, mults, per;

  if (filters.year == null) {
    labels = YEARS.slice().reverse().map(String);
    mults = labels.map(() => 365);
    per = "year";
  } else if (filters.month == null) {
    labels = SHORT_MONTHS;
    mults = MONTHS.map((_, m) => daysIn(filters.year, m));
    per = "month";
  } else if (filters.week == null) {
    const n = weeksIn(filters.year, filters.month);
    labels = Array.from({ length: n }, (_, w) => `Week ${w + 1}`);
    mults = labels.map((_, w) => {
      const [a, b] = weekRange(filters.year, filters.month, w);
      return b - a + 1;
    });
    per = "week";
  } else {
    const [a, b] = weekRange(filters.year, filters.month, filters.week);
    labels = Array.from(
      { length: b - a + 1 },
      (_, i) => `${a + i} ${SHORT_MONTHS[filters.month]}`,
    );
    mults = labels.map(() => 1);
    per = "day";
  }

  let seed = 11;
  for (const ch of tab.id + JSON.stringify(filters)) {
    seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  }
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const cats = tab.categories || [];
  const weights = [5, 3.5, 2.5, 1.8, 1.2].slice(0, cats.length);
  const totalWeight = sum(weights) || 1;

  const rows = cats.map((name, idx) => {
    const cur = labels.map((_, j) =>
      Math.round(
        (tab.dailyBase || 100) *
          mults[j] *
          (weights[idx] / totalWeight) *
          (1 + j * 0.02) *
          (0.85 + rand() * 0.3),
      ),
    );
    const prev = cur.map((v) => Math.round(v * (0.78 + rand() * 0.2)));
    return { name, cur, prev };
  });

  return { labels, per, rows };
};

/* ---------- Small hooks ---------- */

const usePersistedBool = (key, initial) => {
  const [value, setValue] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s == null ? initial : s === "1";
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next) => {
      setValue(next);
      try {
        localStorage.setItem(key, next ? "1" : "0");
      } catch {
        /* storage unavailable */
      }
    },
    [key],
  );
  return [value, set];
};

/** Measures the sticky header so the sidebar can stick right under it. */
const useElementHeight = () => {
  const ref = useRef(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setHeight(Math.round(el.getBoundingClientRect().height));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, height];
};

/* ============================================================
   2. DATA HOOK
   ============================================================ */

const useAnalyticsData = (activeTab) => {
  const tab = useMemo(
    () => TABS.find((t) => t.id === activeTab) || TABS[0],
    [activeTab],
  );
  const useStore = STORES[activeTab] || productSaleStore;
  const store = useStore();
  const isDark = useThemeStore((s) => s.resolvedTheme) === "dark";
  const tabHue = isDark ? tab.darkHue || tab.hue : tab.hue;
  const fetchData = store[tab.fetcher || "getProductAnalytics"];

  const {
    filters,
    selectedCategory,
    compare,
    status,
    setFilters,
    setSelectedCategory,
    setCompare,
    resetFilters,
  } = store;

  useEffect(() => {
    if (tab.isDynamic) fetchData?.().catch(() => {});
  }, [tab.id, tab.isDynamic, fetchData]);

  const source = useMemo(() => {
    if (tab.isDynamic) {
      return {
        labels: store.labels || [],
        per: store.per || "month",
        rows: store.rows || [],
        loading: Boolean(store.loading),
      };
    }
    return { ...getStaticSeries(tab, filters), loading: false };
  }, [tab, filters, store.labels, store.per, store.rows, store.loading]);

  const { labels, per, loading } = source;

  // Colour is assigned once from API order so every widget agrees on it.
  const rows = useMemo(
    () =>
      source.rows.map((r, i) => ({
        ...r,
        name: r.name || r.key || "Unknown",
        color: getCategoryColor(i, isDark),
      })),
    [source.rows, isDark],
  );

  const table = useMemo(
    () =>
      rows
        .map((r) => {
          const total = sum(r.cur);
          const prevTotal = sum(r.prev);
          return {
            ...r,
            total,
            prevTotal,
            // null = no previous data, so we show "–" instead of a fake 0%
            g: prevTotal ? (total / prevTotal - 1) * 100 : null,
          };
        })
        .sort((a, b) => b.total - a.total),
    [rows],
  );

  const chartTheme = useMemo(
    () =>
      isDark
        ? {
            grid: "#1E293B",
            tick: "#94A3B8",
            prev: "#475569",
            surfaceBorder: "#0F172A",
            barCursor: "#1E293B",
            refLine: "#334155",
            calloutText: "#E2E8F0",
            cursorLine: "#64748B",
          }
        : {
            grid: "#EEF0F3",
            tick: "#64748B",
            prev: "#CBD5E1",
            surfaceBorder: "#FFFFFF",
            barCursor: "#F1F5F9",
            refLine: "#CBD5E1",
            calloutText: "#334155",
            cursorLine: "#94A3B8",
          },
    [isDark],
  );

  const derived = useMemo(() => {
    const selectedRows = selectedCategory
      ? rows.filter((r) => r.name === selectedCategory)
      : rows;
    const pick = (key) =>
      labels.map((_, i) => sum(selectedRows.map((r) => r[key]?.[i] ?? 0)));

    const cur = pick("cur");
    const prev = pick("prev");
    const total = sum(cur);
    const previousTotal = sum(prev);
    const max = cur.length ? Math.max(...cur) : 0;
    const grand = sum(rows.map((r) => sum(r.cur)));

    return {
      cur,
      prev,
      total,
      previousTotal,
      grand,
      peak: max > 0 ? cur.indexOf(max) : -1,
      growth: previousTotal ? (total / previousTotal - 1) * 100 : null,
      selectedColor:
        rows.find((r) => r.name === selectedCategory)?.color ?? tabHue,
      trend: labels.map((l, i) => ({
        l,
        cur: cur[i] ?? 0,
        prev: prev[i] ?? 0,
      })),
      stack: labels.map((l, i) => ({
        l,
        ...Object.fromEntries(rows.map((r) => [r.name, r.cur?.[i] ?? 0])),
      })),
      pieData: table
        .filter((r) => r.total > 0)
        .map((r) => ({
          name: r.name,
          value: r.total,
          color: r.color,
          share: Number(pct(r.total, grand, 1)),
        })),
    };
  }, [rows, table, labels, selectedCategory, tabHue]);

  return {
    tab,
    tabHue,
    isDark,
    chartTheme,
    labels,
    per,
    rows,
    table,
    loading,
    status,
    fetchData,
    filters,
    selectedCategory,
    compare,
    setFilters,
    setSelectedCategory,
    setCompare,
    resetFilters,
    ...derived,
  };
};

/* ============================================================
   3. SMALL UI PIECES
   ============================================================ */

const getAxisProps = (tickColor) => ({
  tick: { fill: tickColor, fontSize: 10.5 },
  axisLine: false,
  tickLine: false,
});

const tooltipShell =
  "rounded-xl border border-slate-700/70 bg-[#0F172A]/95 px-3 py-2 text-[11px] text-white shadow-xl backdrop-blur-sm";

const ChartTooltip = ({ active, payload, label, pre = "" }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={tooltipShell}>
      {label && (
        <p className="mb-1.5 border-b border-white/10 pb-1 font-semibold text-slate-300">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((p) => (
          <div
            key={`${p.dataKey}-${p.name}`}
            className="flex items-center justify-between gap-5"
          >
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <i
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: p.stroke || p.color || p.fill }}
              />
              <span className="max-w-[140px] truncate">{p.name}</span>
            </span>
            <span className="font-bold tabular-nums text-white">
              {fmt(p.value, pre)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const PieTooltip = ({ active, payload, pre = "" }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className={tooltipShell}>
      <div className="flex items-center gap-2 font-semibold">
        <i
          className="h-2.5 w-2.5 shrink-0 rounded-sm"
          style={{ background: item.color }}
        />
        {item.name}
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-4 tabular-nums">
        <span className="text-[13px] font-extrabold">
          {fmt(item.value, pre)}
        </span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-200">
          {item.share}% share
        </span>
      </div>
    </div>
  );
};

/** `inverse` flips colours for metrics where "up" is bad (e.g. expenses). */
const Delta = ({ v, inverse = false }) => {
  if (v == null || !Number.isFinite(v)) {
    return (
      <span
        title="No previous period to compare"
        className="inline-flex shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-400 dark:bg-slate-800 dark:text-slate-500"
      >
        –
      </span>
    );
  }
  const up = v >= 0;
  const good = inverse ? !up : up;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
        good
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
      }`}
    >
      {up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
      {Math.abs(v).toFixed(1)}%
    </span>
  );
};

const Panel = ({
  title,
  sub,
  icon: Icon,
  accent,
  right,
  className = "",
  children,
}) => (
  <section
    className={`flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] ${className}`}
  >
    <header className="mb-2.5 flex shrink-0 flex-wrap items-start justify-between gap-2">
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && (
          <span
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
            style={{
              backgroundColor: `${accent || "#2563EB"}18`,
              color: accent || "#2563EB",
            }}
          >
            <Icon size={14} strokeWidth={2.2} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-[13.5px] font-bold tracking-tight text-[#101828] dark:text-slate-100">
            {title}
          </h3>
          {sub && (
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {sub}
            </p>
          )}
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
    {children}
  </section>
);

const controlBase =
  "flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#E6E8EC] bg-[#F8FAFC] px-2.5 text-[12px] transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-600";

const Select = ({ label, value, onChange, disabled, children }) => (
  <label
    className={`${controlBase} cursor-pointer focus-within:border-slate-900 dark:focus-within:border-slate-400 ${
      disabled ? "pointer-events-none opacity-45" : ""
    }`}
  >
    <span className="font-medium text-slate-500 dark:text-slate-400">
      {label}
    </span>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="cursor-pointer bg-transparent font-bold text-[#101828] outline-none dark:text-slate-100 dark:[color-scheme:dark]"
    >
      {children}
    </select>
  </label>
);

const Skeleton = ({ className = "" }) => (
  <div
    className={`animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800 ${className}`}
  />
);

const EmptyChart = ({ message = "No data for this period." }) => (
  <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center dark:border-slate-800 dark:bg-slate-800/40">
    <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-300">
      {message}
    </p>
    <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
      Try a wider year or month range.
    </p>
  </div>
);

const scrollClasses =
  "[scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.4)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700/80 [&::-webkit-scrollbar-track]:bg-transparent";

/* ============================================================
   4. CATEGORY DROPDOWN (filter bar)
   ============================================================ */

const MENU_WIDTH = 288;

const CategoryDropdown = ({
  label,
  items,
  grand,
  prefix = "",
  hue,
  isDark = false,
  value,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const updatePosition = useCallback(() => {
    const el = btnRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const maxLeft =
      window.innerWidth - Math.min(MENU_WIDTH, window.innerWidth - 32) - 16;
    // Flip above the button when there isn't room below.
    const menuH = menuRef.current?.offsetHeight ?? 280;
    const flip = r.bottom + 6 + menuH > window.innerHeight && r.top > menuH;
    setPos({
      top: flip ? r.top - menuH - 6 : r.bottom + 6,
      left: Math.max(16, Math.min(r.left, maxLeft)),
    });
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (btnRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, updatePosition]);

  const active = items.find((i) => i.name === value);
  const activeColor = active?.color ?? hue;

  const choose = (name) => {
    onChange(name);
    setOpen(false);
    btnRef.current?.focus();
  };

  const rowBase =
    "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors";

  return (
    <div className="relative shrink-0">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-[12px] font-bold text-[#101828] transition-colors dark:text-slate-100 ${focusRing}`}
        style={{
          background: value
            ? tint(activeColor, isDark, "12", "22")
            : isDark
              ? "#1E293B"
              : "#F8FAFC",
          borderColor: value
            ? tint(activeColor, isDark, "70", "80")
            : isDark
              ? "#334155"
              : "#E6E8EC",
        }}
      >
        <Layers size={13} style={{ color: activeColor }} />
        <span className="font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className="flex max-w-[120px] items-center gap-1.5 truncate">
          {value && (
            <i
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: activeColor }}
            />
          )}
          <span className="truncate">{value ?? "All"}</span>
        </span>
        <ChevronDown
          size={13}
          className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", top: pos.top, left: pos.left }}
            className="z-[100] w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E6E8EC] bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              type="button"
              aria-pressed={value === null}
              onClick={() => choose(null)}
              className={`${rowBase} font-bold ${
                value === null
                  ? "bg-slate-100 text-[#101828] dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70"
              }`}
            >
              <span>All ({items.length})</span>
              <span className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                {fmt(grand, prefix)}
                {value === null && <Check size={14} style={{ color: hue }} />}
              </span>
            </button>

            <div
              className="my-1 border-t border-slate-100 dark:border-slate-800"
              aria-hidden
            />

            <ul
              aria-label={`Filter by ${label}`}
              className={`max-h-[188px] overflow-y-auto overscroll-contain pr-0.5 ${scrollClasses}`}
            >
              {items.map((item) => {
                const selected = value === item.name;
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => choose(item.name)}
                      className={`${rowBase} ${
                        selected
                          ? "font-bold text-[#101828] dark:text-slate-100"
                          : "font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70"
                      }`}
                      style={
                        selected
                          ? { background: tint(item.color, isDark, "12", "22") }
                          : undefined
                      }
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <i
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ background: item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="ml-2 flex shrink-0 items-center gap-2 text-[11px] tabular-nums">
                        <span className="font-bold text-[#101828] dark:text-slate-100">
                          {fmt(item.total, prefix)}
                        </span>
                        <span className="w-9 text-right text-slate-400 dark:text-slate-500">
                          {pct(item.total, grand)}%
                        </span>
                        <span className="w-3.5">
                          {selected && (
                            <Check size={14} style={{ color: item.color }} />
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
};

/* ============================================================
   5. FILTER BAR + KPIs
   ============================================================ */

const FilterBar = ({ d }) => {
  const navigate = useNavigate();
  const {
    tab,
    tabHue,
    isDark,
    filters,
    setFilters,
    compare,
    setCompare,
    selectedCategory,
    setSelectedCategory,
    resetFilters,
    loading,
  } = d;

  const previousPeriod =
    filters.year == null ? "prev yr" : `${filters.year - 1}`;
  const num = (v) => (v === "all" ? null : Number(v));

  const when = [
    filters.year ?? "All years",
    filters.month != null && MONTHS[filters.month],
    filters.week != null && `W${filters.week + 1}`,
  ]
    .filter(Boolean)
    .join(" › ");

  const hasActiveFilters =
    selectedCategory !== null ||
    filters.year !== YEAR ||
    filters.month !== null ||
    filters.week !== null;

  const optionCls = "dark:bg-slate-900 dark:text-slate-100";

  return (
    <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-slate-800 dark:bg-slate-900">
      {/* Title + status chips */}
      <div className="flex min-w-0 items-center gap-2">
        <h1
          title={tab.blurb}
          className="whitespace-nowrap text-[14px] font-extrabold tracking-tight text-[#101828] dark:text-slate-100"
        >
          {tab.title}
        </h1>
        <span className="whitespace-nowrap rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {when}
        </span>
        {loading && (
          <span
            role="status"
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
            style={{
              background: tint(tabHue, isDark, "15", "24"),
              color: tabHue,
            }}
          >
            <RefreshCw size={10} className="animate-spin" /> Syncing
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="ml-auto flex min-w-0 flex-wrap items-center gap-1.5">
        <CategoryDropdown
          label={tab.categoryLabel}
          items={d.table}
          grand={d.grand}
          prefix={tab.prefix}
          hue={tabHue}
          isDark={isDark}
          value={selectedCategory}
          onChange={setSelectedCategory}
        />

        <span
          className="mx-0.5 hidden h-4 w-px bg-[#E6E8EC] dark:bg-slate-800 sm:block"
          aria-hidden
        />

        <Select
          label="Year"
          value={filters.year ?? "all"}
          onChange={(e) => {
            const year = num(e.target.value);
            setFilters({
              year,
              month: year == null ? null : filters.month,
              week: null,
            });
          }}
        >
          <option value="all" className={optionCls}>
            All years
          </option>
          {YEARS.map((y) => (
            <option key={y} value={y} className={optionCls}>
              {y}
            </option>
          ))}
        </Select>

        <Select
          label="Month"
          value={filters.month ?? "all"}
          disabled={filters.year == null}
          onChange={(e) =>
            setFilters({ ...filters, month: num(e.target.value), week: null })
          }
        >
          <option value="all" className={optionCls}>
            All months
          </option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i} className={optionCls}>
              {m}
            </option>
          ))}
        </Select>

        <Select
          label="Week"
          value={filters.week ?? "all"}
          disabled={filters.month == null}
          onChange={(e) =>
            setFilters({ ...filters, week: num(e.target.value) })
          }
        >
          <option value="all" className={optionCls}>
            All weeks
          </option>
          {filters.month != null &&
            Array.from(
              { length: weeksIn(filters.year, filters.month) },
              (_, w) => {
                const [s, e] = weekRange(filters.year, filters.month, w);
                return (
                  <option key={w} value={w} className={optionCls}>
                    W{w + 1} ({s}–{e})
                  </option>
                );
              },
            )}
        </Select>

        <button
          type="button"
          role="switch"
          aria-checked={compare}
          onClick={() => setCompare(!compare)}
          className={`${controlBase} cursor-pointer whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200 ${focusRing}`}
        >
          <span
            className="relative h-3.5 w-6 shrink-0 rounded-full transition-colors"
            style={{
              background: compare
                ? d.selectedColor
                : isDark
                  ? "#475569"
                  : "#CBD5E1",
            }}
          >
            <i
              className={`absolute top-0.5 h-2.5 w-2.5 rounded-full bg-white transition-all ${
                compare ? "left-3" : "left-0.5"
              }`}
            />
          </span>
          vs {previousPeriod}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className={`flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#101828] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${focusRing}`}
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate(tab.managePath)}
          className={`flex h-8 shrink-0 cursor-pointer items-center gap-0.5 rounded-lg border border-[#E6E8EC] bg-white px-2.5 text-[12px] font-bold text-[#101828] transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700/80 ${focusRing}`}
        >
          Manage <ChevronRight size={13} />
        </button>
      </div>
    </div>
  );
};

const KpiCards = ({ d }) => {
  const {
    tab,
    tabHue,
    isDark,
    selectedCategory,
    total,
    growth,
    labels,
    per,
    cur,
    peak,
    grand,
    table,
    filters,
    selectedColor,
    loading,
  } = d;
  const metricLower = tab.metric.toLowerCase();
  const previousPeriod =
    filters.year == null ? "previous year" : `${filters.year - 1}`;

  const kpis = [
    {
      key: selectedCategory
        ? `${selectedCategory} ${metricLower}`
        : `Total ${metricLower}`,
      value: fmt(total, tab.prefix),
      delta: <Delta v={growth} inverse={tab.inverse} />,
      note: `vs ${previousPeriod}`,
      icon: TrendingUp,
      accent: selectedColor,
    },
    {
      key: `Average per ${per}`,
      value: fmt(labels.length ? total / labels.length : 0, tab.prefix),
      note: `Across ${labels.length} ${per}${labels.length === 1 ? "" : "s"}`,
      icon: Calendar,
      accent: isDark ? "#94A3B8" : "#475569",
    },
    {
      key: "Peak",
      value: peak >= 0 ? fmt(cur[peak], tab.prefix) : "–",
      note: peak >= 0 ? `Best in ${labels[peak]}` : "No activity yet",
      icon: Award,
      accent: isDark ? "#FBBF24" : "#D97706",
    },
    selectedCategory
      ? {
          key: "Share of total",
          value: `${pct(total, grand, 1)}%`,
          note: `of all ${tab.label.toLowerCase()}`,
          shareBar: Number(pct(total, grand, 1)),
          icon: PieChartIcon,
          accent: selectedColor,
        }
      : {
          key: `Top ${tab.categoryLabel.toLowerCase()}`,
          value: table[0]?.name || "–",
          note: `${table[0] ? pct(table[0].total, grand) : 0}% of total`,
          shareBar: table[0] ? Number(pct(table[0].total, grand, 1)) : 0,
          icon: Layers,
          accent: table[0]?.color || tabHue,
        },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {kpis.map((k, i) => {
        const Icon = k.icon;
        return (
          <div
            key={k.key}
            aria-busy={loading}
            className="relative flex min-w-0 flex-col justify-between gap-1.5 overflow-hidden rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-slate-800 dark:bg-slate-900"
            style={
              i === 0
                ? {
                    backgroundImage: `radial-gradient(200px 70px at 0% 0%, ${tint(selectedColor, isDark, "18", "28")}, transparent)`,
                    borderColor: tint(selectedColor, isDark, "38", "55"),
                  }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {k.key}
              </p>
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
                style={{ backgroundColor: `${k.accent}18`, color: k.accent }}
              >
                <Icon size={11} strokeWidth={2.25} />
              </span>
            </div>

            {loading && k.value === "–" ? (
              <Skeleton className="h-5 w-24" />
            ) : (
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <p
                  title={String(k.value)}
                  className="truncate text-[18px] font-bold leading-tight tracking-tight text-[#101828] tabular-nums dark:text-slate-100"
                >
                  {k.value}
                </p>
                {k.delta}
              </div>
            )}

            <div>
              {k.shareBar != null && (
                <div className="mb-1 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/90">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, k.shareBar))}%`,
                      backgroundColor: k.accent,
                    }}
                  />
                </div>
              )}
              <p className="truncate text-[10.5px] leading-tight text-slate-400 dark:text-slate-500">
                {k.note}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================
   6. CHART PANELS
   ============================================================ */

const TrendPanel = memo(({ d }) => {
  const {
    tab,
    chartTheme,
    selectedCategory,
    selectedColor,
    compare,
    filters,
    per,
    trend,
    loading,
  } = d;
  const previousPeriod =
    filters.year == null ? "previous year" : `${filters.year - 1}`;
  const prefixName = selectedCategory ? `${selectedCategory} ` : "";
  const axisProps = getAxisProps(chartTheme.tick);

  return (
    <Panel
      className="lg:col-span-8"
      icon={TrendingUp}
      accent={selectedColor}
      title={
        compare
          ? `${prefixName}${tab.metric}: ${filters.year ?? "all years"} vs ${previousPeriod}`
          : `${prefixName}${tab.metric} over time`
      }
      sub={`One point per ${per}`}
      right={
        compare && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <i
                className="h-2 w-2 rounded-full"
                style={{ background: selectedColor }}
              />
              {filters.year ?? "Current"}
            </span>
            <span className="flex items-center gap-1.5">
              <i
                className="h-2 w-2 rounded-full"
                style={{ background: chartTheme.prev }}
              />
              {previousPeriod}
            </span>
          </div>
        )
      }
    >
      <div className="h-[240px] w-full min-w-0">
        {loading && trend.length === 0 ? (
          <Skeleton className="h-full w-full" />
        ) : trend.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={trend}
              margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
            >
              <defs>
                <linearGradient id={`g-${tab.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={selectedColor}
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="100%"
                    stopColor={selectedColor}
                    stopOpacity={0.01}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke={chartTheme.grid}
                strokeDasharray="3 3"
              />
              <XAxis dataKey="l" {...axisProps} minTickGap={18} />
              <YAxis
                {...axisProps}
                width={44}
                tickFormatter={(v) => fmtAxis(v, tab.prefix)}
              />
              <Tooltip
                wrapperStyle={{ zIndex: 20 }}
                content={<ChartTooltip pre={tab.prefix} />}
                cursor={{ stroke: selectedColor, strokeDasharray: 4 }}
              />
              {compare && (
                <Area
                  name={previousPeriod}
                  type="monotone"
                  dataKey="prev"
                  stroke={chartTheme.prev}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  fill="none"
                />
              )}
              <Area
                name={selectedCategory ?? tab.metric}
                type="monotone"
                dataKey="cur"
                stroke={selectedColor}
                strokeWidth={2.5}
                fill={`url(#g-${tab.id})`}
                activeDot={{
                  r: 5,
                  stroke: chartTheme.surfaceBorder,
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Panel>
  );
});

const CategoryPiePanel = memo(({ d }) => {
  const {
    tab,
    tabHue,
    chartTheme,
    pieData,
    grand,
    selectedCategory,
    setSelectedCategory,
    loading,
  } = d;

  const activeSlice = useMemo(
    () => pieData.find((p) => p.name === selectedCategory) ?? null,
    [pieData, selectedCategory],
  );

  const toggle = (entry) => {
    const name = entry?.name ?? entry?.payload?.name;
    if (name) setSelectedCategory(selectedCategory === name ? null : name);
  };

  return (
    <Panel
      className="lg:col-span-4"
      icon={PieChartIcon}
      accent={activeSlice?.color ?? tabHue}
      title={`${tab.categoryLabel} share`}
      sub={
        selectedCategory
          ? "Click the slice again to clear"
          : "Click a slice to focus"
      }
    >
      <div className="relative h-[240px] w-full min-w-0">
        {loading && pieData.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <Skeleton className="h-44 w-44 rounded-full" />
          </div>
        ) : pieData.length === 0 ? (
          <EmptyChart message={`No ${tab.categoryLabel.toLowerCase()} data.`} />
        ) : (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  wrapperStyle={{ zIndex: 20 }}
                  content={<PieTooltip pre={tab.prefix} />}
                />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="64%"
                  outerRadius="92%"
                  paddingAngle={pieData.length > 1 ? 2.5 : 0}
                  cornerRadius={5}
                  stroke={chartTheme.surfaceBorder}
                  strokeWidth={2}
                  onClick={toggle}
                  className="outline-none"
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      fillOpacity={
                        selectedCategory && selectedCategory !== entry.name
                          ? 0.22
                          : 1
                      }
                      className="cursor-pointer transition-opacity duration-200"
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-14 text-center">
              <span className="max-w-[110px] truncate text-[11px] font-semibold text-slate-400">
                {activeSlice ? activeSlice.name : "Total"}
              </span>
              <span className="max-w-[110px] truncate text-[17px] font-extrabold leading-tight tracking-tight text-[#101828] tabular-nums dark:text-slate-100">
                {activeSlice
                  ? `${activeSlice.share}%`
                  : fmtAxis(grand, tab.prefix)}
              </span>
              <span className="max-w-[110px] truncate text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                {activeSlice
                  ? fmt(activeSlice.value, tab.prefix)
                  : `${pieData.length} ${pieData.length === 1 ? "item" : "items"}`}
              </span>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
});

const segBtn = (active) =>
  `cursor-pointer rounded-md px-2.5 py-1 transition-colors ${focusRing} ${
    active
      ? "bg-white font-bold text-[#101828] shadow-2xs dark:bg-slate-900 dark:text-slate-100"
      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
  }`;

const CategoryBarPanel = memo(({ d }) => {
  const {
    tab,
    chartTheme,
    table,
    trend,
    compare,
    filters,
    per,
    selectedCategory,
    setSelectedCategory,
    selectedColor,
    loading,
  } = d;

  const [mode, setMode] = useState("category");
  const previousPeriod =
    filters.year == null ? "previous year" : `${filters.year - 1}`;
  const axisProps = getAxisProps(chartTheme.tick);
  const isCategoryMode = mode === "category";

  const categoryBars = useMemo(
    () =>
      table.slice(0, 8).map((r) => ({
        name: r.name,
        shortName: truncateLabel(r.name, 11),
        cur: r.total,
        prev: r.prevTotal,
        color: r.color,
      })),
    [table],
  );
  const barData = isCategoryMode ? categoryBars : trend;

  const handleBarClick = (entry) => {
    if (!isCategoryMode) return;
    const name = entry?.name ?? entry?.payload?.name;
    if (name) setSelectedCategory(selectedCategory === name ? null : name);
  };

  return (
    <Panel
      className="lg:col-span-6"
      icon={BarChart3}
      accent={selectedColor}
      title={
        isCategoryMode
          ? `${tab.metric} by ${tab.categoryLabel.toLowerCase()}`
          : `${selectedCategory ? `${selectedCategory} ` : ""}${tab.metric} by ${per}`
      }
      sub={
        isCategoryMode
          ? `${table.length > 8 ? "Top 8 · " : ""}Click a bar to focus`
          : `One bar per ${per}`
      }
      right={
        <div
          role="group"
          aria-label="Bar chart mode"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            aria-pressed={isCategoryMode}
            onClick={() => setMode("category")}
            className={segBtn(isCategoryMode)}
          >
            By {tab.categoryLabel.toLowerCase()}
          </button>
          <button
            type="button"
            aria-pressed={!isCategoryMode}
            onClick={() => setMode("period")}
            className={segBtn(!isCategoryMode)}
          >
            By {per}
          </button>
        </div>
      }
    >
      <div className="h-[240px] w-full min-w-0">
        {loading && barData.length === 0 ? (
          <Skeleton className="h-full w-full" />
        ) : barData.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ left: 0, right: 8, top: 8, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                vertical={false}
                stroke={chartTheme.grid}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey={isCategoryMode ? "shortName" : "l"}
                {...axisProps}
                interval={isCategoryMode ? 0 : "preserveStartEnd"}
                minTickGap={12}
              />
              <YAxis
                {...axisProps}
                width={44}
                tickFormatter={(v) => fmtAxis(v, tab.prefix)}
              />
              <Tooltip
                wrapperStyle={{ zIndex: 20 }}
                cursor={{ fill: chartTheme.barCursor, radius: 6 }}
                content={<ChartTooltip pre={tab.prefix} />}
                labelFormatter={(_, items) =>
                  items?.[0]?.payload?.name || items?.[0]?.payload?.l || ""
                }
              />
              {compare && (
                <Bar
                  name={previousPeriod}
                  dataKey="prev"
                  fill={chartTheme.prev}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                />
              )}
              <Bar
                name={
                  isCategoryMode
                    ? filters.year != null
                      ? String(filters.year)
                      : "Current"
                    : (selectedCategory ?? tab.metric)
                }
                dataKey="cur"
                fill={selectedColor}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
                onClick={handleBarClick}
                className={isCategoryMode ? "cursor-pointer" : undefined}
              >
                {isCategoryMode &&
                  barData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      fillOpacity={
                        selectedCategory && selectedCategory !== entry.name
                          ? 0.22
                          : 1
                      }
                      className="cursor-pointer"
                    />
                  ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Panel>
  );
});

const CategoryLinesPanel = memo(({ d }) => {
  const {
    tab,
    tabHue,
    chartTheme,
    rows,
    table,
    labels,
    stack,
    filters,
    selectedCategory,
    setSelectedCategory,
    loading,
  } = d;
  const axisProps = getAxisProps(chartTheme.tick);

  const when = [
    filters.year ?? "All years",
    filters.month != null && MONTHS[filters.month],
    filters.week != null && `Week ${filters.week + 1}`,
  ]
    .filter(Boolean)
    .join(" › ");

  // Which point gets a peak label on which line.
  const callouts = useMemo(() => {
    const names = selectedCategory
      ? [selectedCategory]
      : table.slice(0, 2).map((r) => r.name);
    return Object.fromEntries(
      names.map((name) => {
        const values = rows.find((r) => r.name === name)?.cur ?? [];
        return [name, values.length ? values.indexOf(Math.max(...values)) : -1];
      }),
    );
  }, [rows, table, selectedCategory]);

  const renderCallout =
    (name, color) =>
    ({ x, y, index, value }) => {
      if (callouts[name] !== index || !value) return null;
      const nearEnd = index >= labels.length - 2;
      const text = `${labels[index]}${
        filters.year != null && filters.month == null ? ` ${filters.year}` : ""
      }, ${fmt(value, tab.prefix)}`;
      return (
        <g key={`${name}-${index}`}>
          <circle
            cx={x}
            cy={y}
            r={5}
            fill={color}
            stroke={chartTheme.surfaceBorder}
            strokeWidth={2}
          />
          <text
            x={nearEnd ? x - 10 : x + 10}
            y={nearEnd ? y - 10 : y + 4}
            textAnchor={nearEnd ? "end" : "start"}
            fill={chartTheme.calloutText}
            fontSize={10.5}
            fontWeight={700}
          >
            {text}
          </text>
        </g>
      );
    };

  return (
    <Panel
      className="lg:col-span-6"
      icon={Activity}
      accent={tabHue}
      title={`${tab.metric} by ${tab.categoryLabel.toLowerCase()} over time`}
      sub={when}
    >
      {rows.length > 0 && (
        <ul
          className={`mb-1.5 flex max-h-[52px] flex-wrap items-center gap-x-1 gap-y-0.5 overflow-y-auto ${scrollClasses}`}
        >
          {rows.map((row) => {
            const selected = selectedCategory === row.name;
            const dim = selectedCategory && !selected;
            return (
              <li key={row.name}>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCategory(selected ? null : row.name)
                  }
                  aria-pressed={selected}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] transition-opacity hover:bg-slate-100 dark:hover:bg-slate-800 ${focusRing} ${
                    dim ? "opacity-40" : ""
                  }`}
                >
                  <i
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: row.color }}
                  />
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {row.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="h-[212px] w-full min-w-0 flex-1">
        {loading && stack.length === 0 ? (
          <Skeleton className="h-full w-full" />
        ) : stack.length === 0 || rows.length === 0 ? (
          <EmptyChart />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={stack}
              margin={{ left: 0, right: 16, top: 20, bottom: 0 }}
            >
              <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
              <XAxis dataKey="l" {...axisProps} minTickGap={18} />
              <YAxis
                {...axisProps}
                width={44}
                tickFormatter={(v) => fmtAxis(v, tab.prefix)}
              />
              <ReferenceLine y={0} stroke={chartTheme.refLine} />
              <Tooltip
                wrapperStyle={{ zIndex: 20 }}
                content={<ChartTooltip pre={tab.prefix} />}
                cursor={{ stroke: chartTheme.cursorLine, strokeDasharray: 4 }}
              />
              {rows.map((row) => {
                const dim = selectedCategory && selectedCategory !== row.name;
                return (
                  <Line
                    key={row.name}
                    type="monotone"
                    dataKey={row.name}
                    name={row.name}
                    stroke={row.color}
                    strokeWidth={selectedCategory === row.name ? 3 : 2.25}
                    strokeOpacity={dim ? 0.18 : 1}
                    dot={{
                      r: 2.5,
                      fill: row.color,
                      stroke: row.color,
                      fillOpacity: dim ? 0.18 : 1,
                    }}
                    activeDot={{
                      r: 5,
                      stroke: chartTheme.surfaceBorder,
                      strokeWidth: 2,
                    }}
                    label={renderCallout(row.name, row.color)}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Panel>
  );
});

/* ============================================================
   7. RIGHT SIDEBAR  (category focus)
   ============================================================ */

const SORTS = [
  { id: "total", label: "Value" },
  { id: "growth", label: "Growth" },
  { id: "name", label: "A–Z" },
];

const CategorySidebar = ({ d, open, onToggle, top }) => {
  const {
    tab,
    tabHue,
    isDark,
    table,
    grand,
    loading,
    selectedCategory,
    setSelectedCategory,
  } = d;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("total");

  // Reset local view state when switching tabs.
  useEffect(() => {
    setQuery("");
    setSort("total");
  }, [tab.id]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? table.filter((r) => r.name.toLowerCase().includes(q))
      : table.slice();
    if (sort === "growth")
      list.sort((a, b) => (b.g ?? -Infinity) - (a.g ?? -Infinity));
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [table, query, sort]);

  const maxTotal = table[0]?.total || 1;
  const showTools = table.length > 6;

  // Sticks right under the measured sticky header on desktop; flows normally below xl.
  const stickyStyle = { "--sb-top": `${top + 8}px` };

  /* ----- Collapsed rail ----- */
  if (!open) {
    return (
      <aside
        aria-label={`${tab.categoryLabel} focus sidebar (collapsed)`}
        style={stickyStyle}
        className={`flex items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-slate-800 dark:bg-slate-900 xl:w-12 xl:flex-col xl:overflow-y-auto`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded="false"
          aria-label={`Open ${tab.categoryLabel.toLowerCase()} sidebar`}
          title={`Open ${tab.categoryLabel.toLowerCase()} sidebar`}
          className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#101828] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${focusRing}`}
        >
          <PanelRightOpen size={16} />
        </button>
        <span
          className="h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-800 xl:h-px xl:w-5"
          aria-hidden
        />
        <ul className="flex min-w-0 items-center gap-1.5 overflow-x-auto xl:flex-col xl:overflow-visible">
          {table.slice(0, 10).map((row) => {
            const selected = selectedCategory === row.name;
            const dim = selectedCategory && !selected;
            return (
              <li key={row.name} className="shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedCategory(selected ? null : row.name)
                  }
                  aria-pressed={selected}
                  aria-label={row.name}
                  title={`${row.name} · ${fmt(row.total, tab.prefix)}`}
                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:bg-slate-100 dark:hover:bg-slate-800 ${focusRing} ${
                    dim ? "opacity-35" : ""
                  }`}
                  style={
                    selected
                      ? { boxShadow: `inset 0 0 0 1.5px ${row.color}` }
                      : undefined
                  }
                >
                  <i
                    className="h-3 w-3 rounded-sm"
                    style={{ background: row.color }}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    );
  }

  /* ----- Expanded ----- */
  return (
    <aside
      aria-label={`${tab.categoryLabel} focus sidebar`}
      style={stickyStyle}
      className={`flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-slate-800 dark:bg-slate-900 xl:w-[300px]`}
    >
      <header className="flex shrink-0 items-start justify-between gap-2 border-b border-slate-100 p-3 dark:border-slate-800">
        <div className="min-w-0">
          <h2 className="truncate text-[13.5px] font-bold tracking-tight text-[#101828] dark:text-slate-100">
            {tab.categoryLabel}-wise {tab.metric.toLowerCase()}
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {table.length} {table.length === 1 ? "item" : "items"} ·{" "}
            {fmt(grand, tab.prefix)} total
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-bold text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#101828] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white ${focusRing}`}
            >
              <X size={11} /> Clear
            </button>
          )}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded="true"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#101828] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white ${focusRing}`}
          >
            <PanelRightClose size={15} />
          </button>
        </div>
      </header>

      {showTools && (
        <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">
              Search {tab.categoryLabel.toLowerCase()}
            </span>
            <Search
              size={12}
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="h-7 w-full rounded-lg border border-[#E6E8EC] bg-[#F8FAFC] pl-7 pr-2 text-[12px] text-[#101828] outline-none transition-colors placeholder:text-slate-400 focus:border-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:border-slate-400"
            />
          </label>
          <div
            role="group"
            aria-label="Sort"
            className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={sort === s.id}
                onClick={() => setSort(s.id)}
                className={`${segBtn(sort === s.id)} px-2 py-0.5`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 max-xl:max-h-[360px] ${scrollClasses}`}
      >
        {loading && table.length === 0 ? (
          <div className="space-y-1.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-[52px] w-full" />
            ))}
          </div>
        ) : table.length === 0 ? (
          <p className="px-3 py-8 text-center text-[12px] text-slate-400 dark:text-slate-500">
            Nothing recorded for this period. Try a wider date range.
          </p>
        ) : visible.length === 0 ? (
          <p className="px-3 py-8 text-center text-[12px] text-slate-400 dark:text-slate-500">
            No {tab.categoryLabel.toLowerCase()} matches “{query}”.
          </p>
        ) : (
          <ul className="space-y-1">
            {visible.map((row) => {
              const selected = selectedCategory === row.name;
              const dim = selectedCategory && !selected;
              return (
                <li key={row.name}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategory(selected ? null : row.name)
                    }
                    aria-pressed={selected}
                    className={`w-full cursor-pointer rounded-xl border px-2.5 py-2 text-left transition-colors ${focusRing} ${
                      selected
                        ? "border-transparent"
                        : dim
                          ? "border-transparent opacity-60 hover:bg-slate-50 hover:opacity-100 dark:hover:bg-slate-800/60"
                          : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                    style={
                      selected
                        ? {
                            background: tint(row.color, isDark, "10", "20"),
                            boxShadow: `inset 0 0 0 1.5px ${row.color}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <i
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ background: row.color }}
                        />
                        <span className="truncate text-[12.5px] font-bold text-[#101828] dark:text-slate-100">
                          {row.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-extrabold tabular-nums text-[#101828] dark:text-slate-100">
                        {fmt(row.total, tab.prefix)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${(row.total / maxTotal) * 100}%`,
                            background: row.color,
                          }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-[10.5px] font-semibold tabular-nums text-slate-400 dark:text-slate-500">
                        {pct(row.total, grand, 1)}%
                      </span>
                      <Delta v={row.g} inverse={tab.inverse} />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};

/* ============================================================
   8. ANALYTICS VIEW
   ============================================================ */

export const AnalyticsView = ({ activeTab, topNav = null }) => {
  const d = useAnalyticsData(activeTab);
  const [sidebarOpen, setSidebarOpen] = usePersistedBool(
    "analytics:sidebar",
    true,
  );
  const [headerRef, headerH] = useElementHeight();

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div
        ref={headerRef}
        className="sticky top-0 z-40 -mx-4 bg-[#F4F5F7] px-4 pb-2 pt-2 dark:bg-slate-950 md:-mx-6 md:px-6"
      >
        <div className="flex flex-col gap-2">
          {topNav}
          <FilterBar d={d} />
        </div>
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="flex min-w-0 flex-1 flex-col gap-3 pb-5 xl:flex-row xl:items-start"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {d.tab.isDynamic && d.status?.type === "error" && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-[12px] font-semibold text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <span>{d.status.message}</span>
              <button
                type="button"
                onClick={() => d.fetchData?.().catch(() => {})}
                className={`cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 ${focusRing}`}
              >
                Retry
              </button>
            </div>
          )}

          <KpiCards d={d} />

          <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-12">
            <TrendPanel d={d} />
            <CategoryPiePanel d={d} />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-12">
            <CategoryBarPanel d={d} />
            <CategoryLinesPanel d={d} />
          </div>
        </div>

        <div
          className={`relative min-w-0 overflow-hidden transition-[width,max-height] duration-300 ease-in-out xl:shrink-0 ${
            sidebarOpen
              ? "max-h-[760px] xl:w-[300px]"
              : "max-h-12 xl:max-h-[420px] xl:w-12"
          }`}
        >
          <CategorySidebar
            d={d}
            open={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
            top={headerH}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   9. DASHBOARD PAGE
   ============================================================ */

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("product");
  const isDark = useThemeStore((s) => s.resolvedTheme) === "dark";

  const resetProductCategory = productSaleStore((s) => s.setSelectedCategory);
  const resetExpenseCategory = expenseAnalyticsStore(
    (s) => s.setSelectedCategory,
  );
  const resetOrderCategory = orderAnalyticsStore((s) => s.setSelectedCategory);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    resetProductCategory(null);
    resetExpenseCategory(null);
    resetOrderCategory(null);
  };

  const categoryNav = (
    <nav
      role="tablist"
      aria-label="Dashboard categories"
      className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] [scrollbar-width:none] dark:border-slate-800 dark:bg-slate-900 [&::-webkit-scrollbar]:hidden"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        const hue = isDark ? tab.darkHue || tab.hue : tab.hue;
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            onClick={() => handleTabChange(tab.id)}
            className={`group inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] transition-colors active:scale-[0.98] ${focusRing} ${
              active
                ? "font-semibold"
                : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"
            }`}
            style={
              active
                ? {
                    backgroundColor: tint(hue, isDark, "12", "22"),
                    color: hue,
                    boxShadow: `inset 0 0 0 1px ${tint(hue, isDark, "30", "50")}`,
                  }
                : undefined
            }
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-md transition-colors ${
                active
                  ? "text-white dark:text-slate-950"
                  : "bg-slate-100 text-slate-500 group-hover:bg-white dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700"
              }`}
              style={active ? { backgroundColor: hue } : undefined}
            >
              <Icon size={12} strokeWidth={2.25} />
            </span>
            {tab.label}
            {tab.id === "orders" && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                  active
                    ? "bg-white/90 dark:bg-slate-800/90"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"
                }`}
                style={active ? { color: hue } : undefined}
              >
                {tab.categories.length} types
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div
      className="flex min-h-full min-w-0 flex-col overflow-x-clip bg-[#F4F5F7] text-[12px] text-[#101828] dark:bg-slate-950 dark:text-slate-100"
      style={{ fontFamily: "'Bricolage Grotesque', system-ui, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,700;12..96,800&display=swap');
        @media (prefers-reduced-motion: reduce) {
          * { transition: none !important; animation: none !important; }
        }
      `}</style>

      <div className="mx-auto flex w-full min-w-0 max-w-[1680px] flex-1 flex-col px-4 md:px-6">
        <AnalyticsView activeTab={activeTab} topNav={categoryNav} />
      </div>
    </div>
  );
};

export default Dashboard;
