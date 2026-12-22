import * as React from "react";
import { Loader2, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

const DataTableContext = React.createContext({
  density: "comfortable",
  stickyHeader: false,
});

const BREAKPOINT_VISIBILITY = {
  always: { mobile: "hidden", desktop: "block" },
  sm: { mobile: "block sm:hidden", desktop: "hidden sm:block" },
  md: { mobile: "block md:hidden", desktop: "hidden md:block" },
  lg: { mobile: "block lg:hidden", desktop: "hidden lg:block" },
  xl: { mobile: "block xl:hidden", desktop: "hidden xl:block" },
};

const ALIGN_CLASS = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Global uniform data-table wrapper.
 * Supports both composable children (`TableHeader`, `TableBody`, etc.)
 * and declarative `columns` + `data` rendering while preserving scroll,
 * sticky headers, loading overlays, mobile cards, and footers.
 */
function DataTable({
  children,
  columns,
  data,
  rowKey,
  onRowClick,
  loading = false,
  loadingOverlay = false,
  loadingText = "Loading...",
  skeletonRows = 6,
  emptyState,
  density = "comfortable",
  stickyHeader = false,
  headerZIndex = 10,
  fillHeight = false,
  maxHeight,
  fixed = false,
  nowrap = false,
  minWidth,
  bordered = true,
  overflowVisible = false,
  dimmed = false,
  mobileView,
  mobileBreakpoint = "sm",
  footer,
  className,
  scrollClassName,
  tableClassName,
  "aria-busy": ariaBusy,
  ...props
}) {
  const ctxValue = React.useMemo(
    () => ({ density, stickyHeader, headerZIndex }),
    [density, stickyHeader, headerZIndex],
  );

  const bp = mobileView
    ? BREAKPOINT_VISIBILITY[mobileBreakpoint] || BREAKPOINT_VISIBILITY.sm
    : BREAKPOINT_VISIBILITY.always;

  const isOverlayActive = Boolean(loadingOverlay);

  const scrollAreaClasses = cn(
    "cms-table-scroll w-full",
    fillHeight
      ? "min-h-0 shrink overflow-auto max-h-[62dvh] lg:max-h-none"
      : "overflow-x-auto",
    maxHeight && "overflow-y-auto",
    maxHeight,
    !mobileView ? "" : bp.desktop,
    scrollClassName,
  );

  const renderDeclarativeBody = () => {
    const colCount = columns?.length || 1;
    if (loading) {
      return <TableSkeletonRows cols={colCount} rows={skeletonRows} />;
    }
    if (!data || data.length === 0) {
      if (emptyState) {
        return (
          <TableEmptyRow
            colSpan={colCount}
            icon={emptyState.icon}
            title={emptyState.title}
            description={emptyState.description}
            action={emptyState.action}
          >
            {emptyState.content}
          </TableEmptyRow>
        );
      }
      return <TableEmptyRow colSpan={colCount} title="No records found" />;
    }

    return data.map((row, rowIndex) => {
      const key =
        typeof rowKey === "function"
          ? rowKey(row, rowIndex)
          : row?.[rowKey] ?? row?.id ?? rowIndex;

      return (
        <TableRow
          key={key}
          clickable={Boolean(onRowClick)}
          onClick={onRowClick ? () => onRowClick(row, rowIndex) : undefined}
        >
          {columns.map((col, colIndex) => {
            const cellKey = col.key || col.header || colIndex;
            const value = col.render
              ? col.render(row, rowIndex)
              : col.accessor
                ? row?.[col.accessor]
                : null;
            return (
              <TableCell
                key={cellKey}
                align={col.align}
                numeric={col.numeric}
                className={col.cellClassName}
              >
                {value}
              </TableCell>
            );
          })}
        </TableRow>
      );
    });
  };

  return (
    <DataTableContext.Provider value={ctxValue}>
      <div
        data-slot="data-table-card"
        aria-busy={ariaBusy ?? (loading || isOverlayActive || undefined)}
        className={cn(
          "relative rounded-xl bg-white dark:bg-slate-900",
          bordered
            ? "border border-slate-200 shadow-sm dark:border-slate-800"
            : "border border-slate-200 dark:border-slate-800",
          overflowVisible ? "overflow-visible" : "overflow-hidden",
          fillHeight && "flex min-h-0 flex-initial flex-col",
          dimmed && "pointer-events-none opacity-60 transition-opacity duration-150",
          className,
        )}
        {...props}
      >
        {isOverlayActive && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px] dark:bg-slate-900/60">
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Loader2
                size={14}
                className="animate-spin text-blue-600 dark:text-blue-400"
              />
              <span>{loadingText}</span>
            </div>
          </div>
        )}

        {mobileView && (
          <div
            className={cn(
              bp.mobile,
              "divide-y divide-slate-100 dark:divide-slate-800",
              fillHeight &&
                "cms-table-scroll min-h-0 shrink overflow-y-auto max-h-[62dvh] lg:max-h-none",
            )}
          >
            {mobileView}
          </div>
        )}

        <div className={scrollAreaClasses}>
          <table
            data-slot="table"
            className={cn(
              "w-full caption-bottom border-collapse text-left text-[13px] font-normal",
              fixed && "table-fixed",
              nowrap && "whitespace-nowrap",
              minWidth,
              tableClassName,
            )}
          >
            {columns ? (
              <>
                <TableHeader>
                  <TableRow noHover>
                    {columns.map((col, idx) => (
                      <TableHead
                        key={col.key || col.header || idx}
                        align={col.align}
                        className={col.headerClassName}
                      >
                        {col.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>{renderDeclarativeBody()}</TableBody>
              </>
            ) : (
              children
            )}
          </table>
        </div>

        {footer && (
          <div className="shrink-0 border-t border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/60">
            {footer}
          </div>
        )}
      </div>
    </DataTableContext.Provider>
  );
}

function Table({ className, wrap = false, ...props }) {
  const tableEl = (
    <table
      data-slot="table"
      className={cn(
        "w-full caption-bottom border-collapse text-left text-[13px] font-normal",
        className,
      )}
      {...props}
    />
  );

  if (!wrap) return tableEl;

  return (
    <div
      data-slot="table-container"
      className="cms-table-scroll relative w-full overflow-x-auto"
    >
      {tableEl}
    </div>
  );
}

function TableHeader({ className, sticky, style, ...props }) {
  const ctx = React.useContext(DataTableContext);
  const isSticky = sticky ?? ctx.stickyHeader;

  return (
    <thead
      data-slot="table-header"
      style={
        isSticky && ctx.headerZIndex != null && !style?.zIndex
          ? { zIndex: ctx.headerZIndex, ...style }
          : style
      }
      className={cn(
        "bg-slate-50 dark:bg-slate-800 [&_tr]:border-b [&_tr]:border-slate-200 dark:[&_tr]:border-slate-700/80 [&_tr:hover]:bg-transparent dark:[&_tr:hover]:bg-transparent",
        isSticky &&
          "sticky top-0 z-10 shadow-[inset_0_-1px_0_0_rgb(226,232,240)] dark:shadow-[inset_0_-1px_0_0_rgb(51,65,85)]",
        className,
      )}
      {...props}
    />
  );
}

function TableBody({ className, ...props }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900 [&_tr:last-child]:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t border-slate-200 bg-slate-50/70 text-[13px] font-medium dark:border-slate-800 dark:bg-slate-800/50 [&>tr]:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}

function TableRow({
  className,
  clickable = false,
  selected = false,
  noHover = false,
  accentColor,
  style,
  ...props
}) {
  return (
    <tr
      data-slot="table-row"
      data-state={selected ? "selected" : undefined}
      style={
        accentColor
          ? { borderLeft: `3px solid ${accentColor}`, ...style }
          : style
      }
      className={cn(
        "transition-colors",
        !noHover && "hover:bg-slate-50/80 dark:hover:bg-slate-800/55",
        clickable && "cursor-pointer",
        selected &&
          "bg-blue-50/60 hover:bg-blue-50/90 dark:bg-blue-950/35 dark:hover:bg-blue-950/50",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({ className, align = "left", scope = "col", ...props }) {
  const { density } = React.useContext(DataTableContext);
  const padding =
    density === "compact" ? "h-9 px-3 py-2" : "h-10 px-4 py-2.5";

  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        padding,
        ALIGN_CLASS[align] || ALIGN_CLASS.left,
        "align-middle text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap text-slate-500 dark:text-slate-400 [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  align = "left",
  numeric = false,
  muted = false,
  truncate = false,
  ...props
}) {
  const { density } = React.useContext(DataTableContext);
  const padding = density === "compact" ? "px-3 py-2" : "px-4 py-3";

  return (
    <td
      data-slot="table-cell"
      className={cn(
        padding,
        ALIGN_CLASS[align] || ALIGN_CLASS.left,
        "align-middle text-[13px] font-normal text-slate-700 dark:text-slate-300 [&:has([role=checkbox])]:pr-0",
        numeric && "tabular-nums",
        muted && "text-slate-500 dark:text-slate-400",
        truncate && "truncate",
        className,
      )}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }) {
  return (
    <caption
      data-slot="table-caption"
      className={cn(
        "mt-4 text-sm text-slate-500 dark:text-slate-400",
        className,
      )}
      {...props}
    />
  );
}

function TableSkeletonRows({ rows = 6, cols = 6, className }) {
  const { density } = React.useContext(DataTableContext);
  const cellPadding = density === "compact" ? "px-3 py-2.5" : "px-4 py-3.5";

  return Array.from({ length: rows }).map((_, rowIdx) => (
    <tr
      key={`skeleton-row-${rowIdx}`}
      className={cn("border-b border-slate-100 dark:border-slate-800", className)}
    >
      {Array.from({ length: cols }).map((__, colIdx) => {
        const widthClass =
          colIdx === 0
            ? "w-8"
            : colIdx === 1
              ? "w-32"
              : colIdx === cols - 1
                ? "w-16"
                : "w-24";
        return (
          <td key={`skeleton-cell-${colIdx}`} className={cellPadding}>
            <div
              className={cn(
                "h-3.5 animate-pulse rounded bg-slate-200/75 dark:bg-slate-800",
                widthClass,
              )}
            />
          </td>
        );
      })}
    </tr>
  ));
}

function TableEmptyRow({
  colSpan = 1,
  icon: Icon = Inbox,
  title = "No records found",
  description,
  action,
  children,
  className,
}) {
  return (
    <tr className="hover:bg-transparent dark:hover:bg-transparent">
      <td colSpan={colSpan} className={cn("px-6 py-14 text-center", className)}>
        {children ?? (
          <div className="mx-auto flex max-w-sm flex-col items-center justify-center gap-2">
            {Icon && (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Icon size={20} />
              </div>
            )}
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {title}
            </p>
            {description && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {description}
              </p>
            )}
            {action && <div className="mt-2">{action}</div>}
          </div>
        )}
      </td>
    </tr>
  );
}

export {
  DataTable,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableSkeletonRows,
  TableEmptyRow,
};
