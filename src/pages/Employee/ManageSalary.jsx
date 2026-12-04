import employeeStore from "@/zustand/Store/employeeStore";
import deliveryPartnerStore from "@/zustand/Store/deliveryPartnerStore";
import {
    MONTH_OPTIONS,
    MONTH_MAP,
    getMonthName,
    getCurrentMonthNumber,
    apiMessage,
    fmtDate,
    fyOptions,
    getCurrentFY,

    initials,
    money,
    moneyOrDash,
    num,
    todayISO,
} from "../../utils/salaryHelper";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
    RefreshCw,
    FileText,
    Eye,
    X,
    Upload,
    CalendarClock,
    Wallet,
    Plus,
    History,
    ArrowDownCircle,
} from "lucide-react";

const LIST_ROUTE = "/dashboard/employee-list";

const EXPENSE_ROUTE = "/dashboard/expense";
const EMPLOYEE_DOCS_FOLDER = "employeeDocs";
const PAGE_SIZE = 10;
const FY_OPTIONS = fyOptions(5);

const DOCUMENT_TYPES = [
    { value: "ADHAR", label: "Aadhaar Card" },
    { value: "PAN", label: "PAN Card" },
    { value: "EPIC", label: "EPIC / Voter Card" },
    { value: "DRIVING_LICENCE", label: "Driving Licence" },
    { value: "CHEQUE_BOOK", label: "Cheque Book" },
    { value: "BANK_DETAILS", label: "Bank Details" },
    { value: "PASSPORT", label: "Passport" },
    { value: "PHOTO", label: "Photo" },
    { value: "OTHER", label: "Other" },
];

const ALLOWED_DOC_EXTENSIONS = new Set(["jpg", "jpeg", "png", "pdf"]);
const ALLOWED_DOC_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "application/pdf",
]);

const TABS = [
    { id: "payment", label: "Pay salary" },
    { id: "loans", label: "Loans & advances" },
    { id: "package", label: "Salary package" },
    { id: "profile", label: "Employee info" },
    { id: "documents", label: "Documents" },
];

/* ---------- form defaults ---------- */

const blankPay = () => ({
    bonus: "",
    overtime: "",
    lop: "",
    loanDeduction: "",
    loanId: "",
    month: getCurrentMonthNumber(),
    fy: getCurrentFY(),
    note: "",
});

// Base amount, pTax and ESI start from the employee's saved package
const payDefaults = (base, pTax, esiNo, employeeEsi, employerEsi) =>
  base > 0
    ? { paidAmount: String(base), pTax: String(pTax), esiNo: String(esiNo), employeeEsi: String(employeeEsi), employerEsi: String(employerEsi) }
    : { paidAmount: "", pTax: "", esiNo:"", employeeEsi: "", employerEsi: "" };

const blankRevision = () => ({
    amount: "",
    date: todayISO(),
    pTax: "",
    employeeEsi: "",
    employerEsi: "",
    note: "",
});

const blankSetup = () => ({ basePay: "", pTax: "", employeeEsi: "", employerEsi: "" });

/* ---------- UI pieces ---------- */

const Icon = ({ d, className = "h-4 w-4" }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <path d={d} />
    </svg>
);

const ICONS = {
    back: "M15 18l-6-6 6-6",
    check: "M5 13l4 4L19 7",
    alert:
        "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
};

const inputBase =
    "w-full rounded-lg border bg-white py-2 pr-3 text-sm tabular-nums text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-stone-100 disabled:text-stone-400 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-500 dark:[color-scheme:dark]";

function Field({
    label,
    hint,
    error,
    prefix,
    optional,
    className = "",
    onClick,
    ...props
}) {
    const id = useId();
    const descId = `${id}-desc`;
    const isDateInput = props.type === "date";

    const handleClick = (e) => {
        if (isDateInput && typeof e.currentTarget.showPicker === "function") {
            try {
                e.currentTarget.showPicker();
            } catch {
                // Ignore if browser blocks showPicker
            }
        }
        onClick?.(e);
    };

    return (
        <div className={className}>
            <label
                htmlFor={id}
                className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
            >
                {label}
                {optional && (
                    <span className="text-xs font-normal text-stone-400 dark:text-slate-500">Optional</span>
                )}
            </label>
            <div className="relative">
                {prefix && (
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400 dark:text-slate-500">
                        {prefix}
                    </span>
                )}
                <input
                    id={id}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error || hint ? descId : undefined}
                    className={`${inputBase} ${prefix ? "pl-7" : "pl-3"} ${isDateInput ? "cursor-pointer" : ""} ${error ? "border-rose-400 dark:border-rose-500" : "border-stone-300 dark:border-slate-700"
                        }`}
                    {...props}
                    onClick={handleClick}
                />
            </div>
            {error ? (
                <p id={descId} className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                    {error}
                </p>
            ) : hint ? (
                <p id={descId} className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}

function SelectField({ label, error, options, className = "", ...props }) {
    const id = useId();
    return (
        <div className={className}>
            <label
                htmlFor={id}
                className="mb-1 block text-sm font-medium text-stone-800 dark:text-slate-200"
            >
                {label}
            </label>
            <select
                id={id}
                aria-invalid={Boolean(error)}
                className={`${inputBase} cursor-pointer pl-3 ${error ? "border-rose-400 dark:border-rose-500" : "border-stone-300 dark:border-slate-700"
                    }`}
                {...props}
            >
                {options.map((o) => (
                    <option
                        key={typeof o === "object" && o !== null ? o.value : o}
                        value={typeof o === "object" && o !== null ? o.value : o}
                    >
                        {typeof o === "object" && o !== null ? o.label : o}
                    </option>
                ))}
            </select>
            {error && <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{error}</p>}
        </div>
    );
}

function Notice({ notice, onDismiss, children }) {
    if (!notice) return null;
    const ok = notice.type === "success";
    return (
        <div
            role={ok ? "status" : "alert"}
            className={`mb-5 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                }`}
        >
            <Icon
                d={ok ? ICONS.check : ICONS.alert}
                className="mt-0.5 h-4 w-4 shrink-0"
            />
            <div className="flex-1">
                <p>{notice.text}</p>
                {ok && children}
            </div>
            <button
                type="button"
                onClick={onDismiss}
                className="cursor-pointer text-xs font-medium underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600"
            >
                Dismiss
            </button>
        </div>
    );
}

function StatusBadge({ status }) {
    if (!status) return null;
    const active = status === "ACTIVE";
    return (
        <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${active
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
        >
            {active ? "Active" : "Deactivated"}
        </span>
    );
}

function SummaryRow({ label, value, sign, strong }) {
    return (
        <div
            className={`flex items-baseline justify-between py-2 ${strong ? "border-t border-stone-200 pt-3 dark:border-slate-800" : ""
                }`}
        >
            <dt className={strong ? "font-medium text-stone-900 dark:text-slate-100" : "text-stone-500 dark:text-slate-400"}>
                {label}
            </dt>
            <dd
                className={`tabular-nums ${strong ? "text-lg font-semibold text-stone-900 dark:text-slate-100" : "text-stone-700 dark:text-slate-300"
                    }`}
            >
                {sign}
                {money(value)}
            </dd>
        </div>
    );
}

function CompareRow({ label, from, to, strong }) {
    const changed = from !== to;
    return (
        <div
            className={`grid grid-cols-[1fr_auto_auto] items-baseline gap-x-4 py-2 tabular-nums ${strong ? "border-t border-stone-200 pt-3 dark:border-slate-800" : ""
                }`}
        >
            <dt className={strong ? "font-medium text-stone-900 dark:text-slate-100" : "text-stone-500 dark:text-slate-400"}>
                {label}
            </dt>
            <dd className="text-right text-stone-500 dark:text-slate-400">{money(from)}</dd>
            <dd
                className={`min-w-[5.5rem] text-right ${strong ? "text-lg font-semibold text-stone-900 dark:text-slate-100" : "text-stone-800 dark:text-slate-200"
                    } ${changed && !strong ? "font-medium" : ""}`}
            >
                {money(to)}
            </dd>
        </div>
    );
}

function PrimaryButton({ busy, children, ...props }) {
    return (
        <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            {...props}
        >
            {children}
        </button>
    );
}

const ghostBtn =
    "cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-300 dark:hover:bg-slate-800";

function ReadOnlyEsiCard({ esiNo, onEditInfo }) {
    return (
        <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
                    ESI NO
                </p>
                {onEditInfo && (
                    <button
                        type="button"
                        onClick={onEditInfo}
                        className="cursor-pointer text-[11px] font-medium text-teal-700 hover:underline dark:text-teal-400"
                    >
                        Edit in Employee info
                    </button>
                )}
            </div>
            <p className="mt-1 text-sm font-semibold tabular-nums text-stone-900 dark:text-slate-100">
                {esiNo || "—"}
            </p>
        </div>
    );
}

/* ---------- page ---------- */

const ManageSalary = () => {
    const params = useParams();
    const location = useLocation();
    const targetId = params.employeeId || location.state?.employeeId;

    const employees = employeeStore((s) => s.employees);
    const employeeDetails = employeeStore((s) => s.employeeDetails);
    const incrementLogs = employeeStore((s) => s.incrementLogs);
    const incrementPagination = employeeStore((s) => s.incrementPagination);
    const currentPackage = employeeStore((s) => s.currentPackage);
    const currentBasePay = employeeStore((s) => s.currentBasePay);
    const addEmployeeSalary = employeeStore((s) => s.addEmployeeSalary);
    const addOrUpdateEmployeeSalaryInfo = employeeStore((s) => s.addOrUpdateEmployeeSalaryInfo);
    const addSalaryIncrementLog = employeeStore((s) => s.addSalaryIncrementLog);
    const getEmployeeDetailsById = employeeStore((s) => s.getEmployeeDetailsById);
    const updateEmployeeInfo = employeeStore((s) => s.updateEmployeeInfo);
    const uploadEmployeeDocs = employeeStore((s) => s.uploadEmployeeDocs);
    const getIncrementLogs = employeeStore((s) => s.getSalaryIncrementLogsById);
    const clearIncrementLogs = employeeStore((s) => s.clearIncrementLogs);
    const salaryEditEligibility = employeeStore((s) => s.salaryEditEligibility);
    const employeeLoans = employeeStore((s) => s.employeeLoans);
    const loanSummary = employeeStore((s) => s.loanSummary);
    const loanLoading = employeeStore((s) => s.loanLoading);
    const activeLoanDetails = employeeStore((s) => s.activeLoanDetails);
    const getEmployeeLoans = employeeStore((s) => s.getEmployeeLoans);
    const getEmployeeLoanById = employeeStore((s) => s.getEmployeeLoanById);
    const issueEmployeeLoan = employeeStore((s) => s.issueEmployeeLoan);
    const recordLoanRepayment = employeeStore((s) => s.recordLoanRepayment);
    const clearEmployeeLoans = employeeStore((s) => s.clearEmployeeLoans);
    const getSignedUrl = deliveryPartnerStore((s) => s.getSignedUrl);

    const canEditPackage = salaryEditEligibility?.canEditPackage === true;

    const [tab, setTab] = useState("payment");
    const [status, setStatus] = useState("loading"); // loading | ready | error
    const [loadingMore, setLoadingMore] = useState(false);
    const [historyError, setHistoryError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [toast, setToast] = useState(null);
    const [editingPackage, setEditingPackage] = useState(false);

    const [packageEdit, setPackageEdit] = useState({
      basePay: "",
      pTax: "",
      employeeEsi: "",
      employerEsi: ""
    });

    const [packageEditErrors, setPackageEditErrors] = useState({});

    const showToast = (type, message) => {
        setToast({ type, message });

        setTimeout(() => {
            setToast(null);
        }, 3000);
    };

    const [pay, setPay] = useState(() => ({
        paidAmount: "",
        pTax: "",
        esiNo:"",
        employeeEsi: "",
        employerEsi: "",
        ...blankPay(),
    }));
    const [grossBaseAmount, setGrossBaseAmount] = useState(0);
    const [payDirty, setPayDirty] = useState(false);
    const [payErrors, setPayErrors] = useState({});
    const [confirming, setConfirming] = useState(false);

    // Loan management modal & filter state
    const [loanStatusFilter, setLoanStatusFilter] = useState("ALL");
    const [issueLoanOpen, setIssueLoanOpen] = useState(false);
    const [issueLoanForm, setIssueLoanForm] = useState({
        amount: "",
        issuedDate: todayISO(),
        reason: "",
    });
    const [issueLoanErrors, setIssueLoanErrors] = useState({});
    const [repayModalLoan, setRepayModalLoan] = useState(null);
    const [repayForm, setRepayForm] = useState({
        amount: "",
        type: "MANUAL_REPAYMENT",
        note: "",
    });
    const [repayErrors, setRepayErrors] = useState({});
    const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
    const [ledgerLoading, setLedgerLoading] = useState(false);
    const [ledgerError, setLedgerError] = useState("");

    const [rev, setRev] = useState(blankRevision);
    const [revErrors, setRevErrors] = useState({});
    const [setup, setSetup] = useState(blankSetup);
    const [setupErrors, setSetupErrors] = useState({});
    const [showIncrementHistory, setShowIncrementHistory] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [docSignedUrls, setDocSignedUrls] = useState({});
    const [docErrors, setDocErrors] = useState({});
    const [docsLoading, setDocsLoading] = useState(false);
    const [previewDoc, setPreviewDoc] = useState(null);
    const [uploadModalOpen, setUploadModalOpen] = useState(false);
    const [uploadDocType, setUploadDocType] = useState("ADHAR");
    const [uploadCustomType, setUploadCustomType] = useState("");
    const [uploadFile, setUploadFile] = useState(null);
    const [uploadError, setUploadError] = useState("");
    const [uploadingDoc, setUploadingDoc] = useState(false);
    const docFileInputRef = useRef(null);
    const [infoForm, setInfoForm] = useState({
        empName: "",
        empPhone: "",
        empEmail: "",
        empAddress: "",
        esiNo: "",
    });
    const [infoDirty, setInfoDirty] = useState(false);
    const [infoErrors, setInfoErrors] = useState({});

    const employee = useMemo(
        () =>
            (employeeDetails?.id === targetId ? employeeDetails : null) ||
            employees.find((e) => e.id === targetId) ||
            location.state?.employee ||
            null,
        [employeeDetails, employees, targetId, location.state],
    );

    const employeeDocs = useMemo(
        () => (Array.isArray(employee?.employeeDocs) ? employee.employeeDocs : []),
        [employee?.employeeDocs],
    );

    const activeLoans = useMemo(
        () =>
            Array.isArray(employeeLoans)
                ? employeeLoans.filter(
                      (l) => l?.status === "ACTIVE" && num(l.remainingAmount) > 0,
                  )
                : [],
        [employeeLoans],
    );

    const totalLoanRemaining = useMemo(
        () => activeLoans.reduce((sum, l) => sum + num(l.remainingAmount), 0),
        [activeLoans],
    );

    const totalLoanPrincipal = useMemo(
        () => activeLoans.reduce((sum, l) => sum + num(l.principalAmount), 0),
        [activeLoans],
    );

    const hasActiveLoan = activeLoans.length > 0 && totalLoanRemaining > 0;

    /* ----- current salary package (empDetails.salary) ----- */

    const salaryInfo = employeeDetails?.id === targetId
        ? (employeeDetails?.salary ?? currentPackage)
        : currentPackage;
    const pkgBase = num(salaryInfo?.basePay ?? currentBasePay);
    const pkgPTax = num(salaryInfo?.pTax);
    const pkgEsiNo = salaryInfo?.esiNo ?? employee?.esiNo ?? "";
    const pkgEmployeeEsi = num(salaryInfo?.employeeEsi);
    const pkgEmployerEsi = num(salaryInfo?.employerEsi);
    const pkgNet = num(salaryInfo?.finalPay ?? pkgBase - pkgPTax - pkgEmployeeEsi - pkgEmployerEsi);
    const hasSalary = status === "ready" && pkgBase > 0;
    const loading = status === "loading";

    const pendingIncrements = useMemo(() => {
        const list = Array.isArray(salaryInfo?.increments)
            ? salaryInfo.increments
            : [];
        return list
            .filter((inc) => inc && inc.isApplied === false)
            .sort(
                (a, b) =>
                    new Date(a.effectiveFrom || a.date || 0) -
                    new Date(b.effectiveFrom || b.date || 0),
            );
    }, [salaryInfo?.increments]);

    const hasMore = Boolean(incrementPagination?.hasNextPage);

    /* ----- loading ----- */

    const loadHistory = useCallback(
        async () => {
            if (!targetId) return false;
            setHistoryError(null);
            try {
                await Promise.all([
                    getEmployeeDetailsById(targetId),
                    getIncrementLogs(targetId, { limit: PAGE_SIZE }).catch(
                        (err) => {
                            setHistoryError(
                                apiMessage(
                                    err,
                                    "Couldn't load increment history.",
                                ),
                            );
                        },
                    ),
                    getEmployeeLoans({ employeeId: targetId, limit: 100 }).catch(
                        () => {},
                    ),
                ]);
                return true;
            } catch (err) {
                setHistoryError(apiMessage(err, "Couldn't load employee details."));
                return false;
            }
        },
        [targetId, getEmployeeDetailsById, getIncrementLogs, getEmployeeLoans],
    );

    useEffect(() => {
        if (!employeeDocs.length) {
            setDocSignedUrls({});
            setDocErrors({});
            setDocsLoading(false);
            return;
        }

        let cancelled = false;
        setDocsLoading(true);
        setDocErrors({});

        const fetchSignedUrls = async () => {
            const urls = {};
            const errs = {};

            await Promise.all(
                employeeDocs.map(async (doc) => {
                    const rawUrl = doc?.docUrl;
                    if (!rawUrl) return;

                    if (
                        typeof rawUrl === "string" &&
                        (rawUrl.startsWith("http://") ||
                            rawUrl.startsWith("https://") ||
                            rawUrl.startsWith("blob:"))
                    ) {
                        urls[doc.id] = rawUrl;
                        return;
                    }

                    try {
                        const signed = await getSignedUrl(rawUrl, EMPLOYEE_DOCS_FOLDER);
                        if (signed) {
                            urls[doc.id] = signed;
                        } else {
                            errs[doc.id] = "Signed URL was empty.";
                        }
                    } catch (err) {
                        errs[doc.id] = apiMessage(err, "Couldn't load document URL.");
                    }
                }),
            );

            if (!cancelled) {
                setDocSignedUrls(urls);
                setDocErrors(errs);
                setDocsLoading(false);
            }
        };

        fetchSignedUrls();

        return () => {
            cancelled = true;
        };
    }, [employeeDocs, getSignedUrl]);

    useEffect(() => {
        if (!targetId) return undefined;
        let cancelled = false;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setStatus("loading");
        clearIncrementLogs();
        clearEmployeeLoans();
        setNotice(null);
        setPay({ paidAmount: "", pTax: "", esiNo: "", employeeEsi: "", employerEsi: "", ...blankPay() });
        setGrossBaseAmount(0);
        setPayDirty(false);
        setConfirming(false);
        setRev(blankRevision());
        setSetup(blankSetup());
        setInfoDirty(false);
        setInfoErrors({});
        setLoanStatusFilter("ALL");
        setIssueLoanOpen(false);
        setRepayModalLoan(null);
        setLedgerModalOpen(false);

        loadHistory().then((ok) => {
            if (cancelled) return;
            setStatus(ok ? "ready" : "error");
            if (ok) {
                const s = employeeStore.getState();
                const base = num(s.currentPackage?.basePay ?? s.currentBasePay);
                setTab(base > 0 ? "payment" : "package");
            }
        });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [targetId]);

    // Fill base / pTax / ESI from the package until the user edits the form
    useEffect(() => {
        if (status === "ready" && !payDirty) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setPay((p) => ({ ...p, ...payDefaults(pkgBase, pkgPTax, pkgEsiNo, pkgEmployeeEsi, pkgEmployerEsi) }));
            setGrossBaseAmount(pkgBase);
        }
    }, [status, pkgBase, pkgPTax, pkgEsiNo, pkgEmployeeEsi, pkgEmployerEsi, payDirty]);

    // Pre-fill employee profile form when details load
    useEffect(() => {
        if (status === "ready" && !infoDirty && employee) {
            setInfoForm({
                empName: employee.empName || "",
                empPhone: employee.empPhone || "",
                empEmail: employee.empEmail || "",
                empAddress: employee.empAddress || "",
                esiNo: pkgEsiNo ? String(pkgEsiNo) : "",
            });
        }
    }, [status, infoDirty, employee, pkgEsiNo]);

    const loadMore = async () => {
        if (!targetId || !incrementPagination?.nextCursor) return;
        setLoadingMore(true);
        setHistoryError(null);
        try {
            await getIncrementLogs(
                targetId,
                { limit: PAGE_SIZE, cursor: incrementPagination.nextCursor },
                true,
            );
        } catch (err) {
            setHistoryError(apiMessage(err, "Couldn't load older entries."));
        } finally {
            setLoadingMore(false);
        }
    };

    const retrySingleDocUrl = async (doc) => {
        if (!doc?.docUrl) return;
        setDocErrors((prev) => ({ ...prev, [doc.id]: undefined }));
        try {
            const signed = await getSignedUrl(doc.docUrl, EMPLOYEE_DOCS_FOLDER);
            if (signed) {
                setDocSignedUrls((prev) => ({ ...prev, [doc.id]: signed }));
            } else {
                setDocErrors((prev) => ({ ...prev, [doc.id]: "Signed URL was empty." }));
            }
        } catch (err) {
            setDocErrors((prev) => ({
                ...prev,
                [doc.id]: apiMessage(err, "Couldn't load document URL."),
            }));
        }
    };

    const openUploadModal = () => {
        setUploadDocType("ADHAR");
        setUploadCustomType("");
        setUploadFile(null);
        setUploadError("");
        if (docFileInputRef.current) {
            docFileInputRef.current.value = "";
        }
        setUploadModalOpen(true);
    };

    const closeUploadModal = () => {
        if (uploadingDoc) return;
        setUploadModalOpen(false);
        setUploadError("");
    };

    const handleDocFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            setUploadFile(null);
            return;
        }

        const ext = file.name?.split(".").pop()?.toLowerCase() || "";
        const isValidType =
            ALLOWED_DOC_EXTENSIONS.has(ext) ||
            ALLOWED_DOC_MIME_TYPES.has(file.type);

        if (!isValidType) {
            setUploadFile(null);
            setUploadError("Please select a JPG, JPEG, PNG, or PDF file.");
            e.target.value = "";
            return;
        }

        setUploadError("");
        setUploadFile(file);
    };

    const handleUploadDocument = async (e) => {
        e.preventDefault();
        if (uploadingDoc) return;

        const docKey =
            uploadDocType === "OTHER"
                ? uploadCustomType.trim()
                : uploadDocType;

        if (!docKey) {
            setUploadError("Please enter a document type name.");
            return;
        }

        if (!uploadFile) {
            setUploadError("Please select a file (JPG, JPEG, PNG, or PDF).");
            return;
        }

        const formData = new FormData();
        formData.append("employeeId", targetId);
        formData.append(docKey, uploadFile);

        setUploadingDoc(true);
        setUploadError("");
        try {
            await uploadEmployeeDocs(formData);
            setUploadModalOpen(false);
            setUploadFile(null);
            setUploadCustomType("");
            if (docFileInputRef.current) {
                docFileInputRef.current.value = "";
            }
            await loadHistory();
            showToast("success", "Document uploaded successfully.");
        } catch (err) {
            setUploadError(
                apiMessage(err, "Couldn't upload document. Try again."),
            );
        } finally {
            setUploadingDoc(false);
        }
    };

    /* ----- employee info update ----- */

    const setInfoField = (key) => (e) => {
        const raw = e.target.value;
        const value =
            key === "empPhone" || key === "esiNo"
                ? raw.replace(/\D/g, "").slice(0, 10)
                : raw;
        setInfoForm((prev) => ({ ...prev, [key]: value }));
        setInfoDirty(true);
        setInfoErrors((prev) => ({ ...prev, [key]: undefined }));
    };

    const resetEmployeeInfo = () => {
        setInfoForm({
            empName: employee?.empName || "",
            empPhone: employee?.empPhone || "",
            empEmail: employee?.empEmail || "",
            empAddress: employee?.empAddress || "",
            esiNo: pkgEsiNo ? String(pkgEsiNo) : "",
        });
        setInfoDirty(false);
        setInfoErrors({});
    };

    const validateEmployeeInfo = () => {
        const errs = {};
        const name = infoForm.empName.trim();
        if (!name) {
            errs.empName = "Full name is required.";
        } else if (name.length < 2 || name.length > 60) {
            errs.empName = "Name must be between 2 and 60 characters.";
        } else if (!/^[a-zA-Z\s.'-]+$/.test(name)) {
            errs.empName = "Please enter a valid name.";
        }

        const phoneDigits = infoForm.empPhone.replace(/\D/g, "");
        if (!phoneDigits) {
            errs.empPhone = "Phone number is required.";
        } else if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
            errs.empPhone = "Enter a valid 10-digit Indian mobile number.";
        }

        const email = infoForm.empEmail.trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            errs.empEmail = "Enter a valid email address.";
        }

        if (infoForm.empAddress.trim().length > 250) {
            errs.empAddress = "Address cannot exceed 250 characters.";
        }

        return errs;
    };

    const submitEmployeeInfo = async (e) => {
        e.preventDefault();
        if (submitting) return;

        const errs = validateEmployeeInfo();
        setInfoErrors(errs);
        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);
        setNotice(null);
        try {
            await updateEmployeeInfo({
                employeeId: targetId,
                empName: infoForm.empName.trim(),
                empPhone: infoForm.empPhone.trim(),
                empEmail: infoForm.empEmail.trim() || null,
                empAddress: infoForm.empAddress.trim() || null,
                esiNo: infoForm.esiNo.trim() || null,
            });
            setInfoDirty(false);
            await loadHistory();
            showToast("success", "Employee details updated successfully.");
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't update employee details. Try again."),
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ----- payment form ----- */

    const selectedActiveLoan = useMemo(
        () => activeLoans.find((l) => l.id === pay.loanId) || activeLoans[0] || null,
        [activeLoans, pay.loanId],
    );

    const loanDeductionAmt = hasActiveLoan ? num(pay.loanDeduction) : 0;
    const paidBase = num(pay.paidAmount);
    const baseBeforeLoan =
        grossBaseAmount > 0 ? grossBaseAmount : paidBase + loanDeductionAmt;
    // Same formula the backend uses for the mirrored expense
    const payTotal = paidBase + num(pay.bonus) + num(pay.overtime) - num(pay.lop);
    const withheld = num(pay.pTax) + num(pay.employeeEsi) + num(pay.employerEsi);
    const inHand = payTotal - withheld;

    const setPayField = (key) => (e) => {
        const value = e.target.value;
        if (key === "paidAmount") {
            setGrossBaseAmount(num(value) + loanDeductionAmt);
        }
        setPay((f) => ({ ...f, [key]: value }));
        setPayDirty(true);
        setConfirming(false);
        setPayErrors((errs) => ({ ...errs, [key]: undefined }));
    };

    const setLoanDeductionField = (e) => {
        const raw = e.target.value;
        const nextDeduction = Math.max(0, num(raw));
        const baseRef = grossBaseAmount > 0 ? grossBaseAmount : pkgBase;
        const nextPaidAmount = Math.max(
            0,
            Number((baseRef - nextDeduction).toFixed(2)),
        );
        setPay((f) => ({
            ...f,
            loanDeduction: raw,
            paidAmount:
                baseRef > 0 || f.paidAmount !== ""
                    ? String(nextPaidAmount)
                    : f.paidAmount,
        }));
        setPayDirty(true);
        setConfirming(false);
        setPayErrors((errs) => ({
            ...errs,
            loanDeduction: undefined,
            paidAmount: undefined,
        }));
    };

    const setSelectedLoanId = (e) => {
        const nextLoanId = e.target.value;
        setPay((f) => ({ ...f, loanId: nextLoanId }));
        setPayDirty(true);
        setConfirming(false);
        setPayErrors((errs) => ({ ...errs, loanDeduction: undefined }));
    };

    const resetPay = () => {
        setPay({
            ...payDefaults(pkgBase, pkgPTax, pkgEsiNo, pkgEmployeeEsi, pkgEmployerEsi),
            ...blankPay(),
        });
        setGrossBaseAmount(pkgBase);
        setPayDirty(false);
        setPayErrors({});
        setConfirming(false);
    };

    const validatePayment = () => {
        const errs = {};
        if (paidBase < 0 || (paidBase === 0 && loanDeductionAmt <= 0)) {
            errs.paidAmount = "Enter an amount above ₹0.";
        }
        ["bonus", "overtime", "lop", "pTax", "employeeEsi", "employerEsi"].forEach((k) => {
            if (num(pay[k]) < 0) errs[k] = "Can't be negative.";
        });
        if (hasActiveLoan) {
            if (loanDeductionAmt < 0) {
                errs.loanDeduction = "Can't be negative.";
            } else if (
                selectedActiveLoan &&
                loanDeductionAmt > num(selectedActiveLoan.remainingAmount)
            ) {
                errs.loanDeduction = `Deduction can't exceed remaining balance (${money(selectedActiveLoan.remainingAmount)}).`;
            } else if (loanDeductionAmt > baseBeforeLoan) {
                errs.loanDeduction = "Deduction can't exceed current base pay.";
            }
        }
        if (!pay.month) errs.month = "Pick a month.";
        if (!pay.fy) errs.fy = "Pick a financial year.";
        if (!errs.paidAmount && !errs.lop && payTotal < 0) {
            errs.lop = "LOP can't be more than the total pay.";
        }
        if (!errs.pTax && !errs.employeeEsi && !errs.employerEsi && payTotal >= 0 && inHand < 0) {
            errs.pTax = "P.Tax and ESI add up to more than the payout.";
        }
        return errs;
    };

    const requestPayment = (e) => {
        e.preventDefault();
        const errs = validatePayment();
        setPayErrors(errs);
        if (Object.values(errs).some(Boolean)) return;
        setConfirming(true);
    };

    const handleRefresh = async () => {
        if (refreshing) return;

        setRefreshing(true);

        try {
            await loadHistory();
        } finally {
            setRefreshing(false);
        }
    };

    const navigate = useNavigate()

    const confirmPayment = async () => {
        if (submitting) return;
        setSubmitting(true);
        setNotice(null);
        try {
            await addEmployeeSalary({
                employeeId: targetId,
                paidAmount: paidBase,
                pTax: pay.pTax === "" ? undefined : num(pay.pTax),
                esiNo: pkgEsiNo || null,
                employeeEsi: pay.employeeEsi === "" ? undefined : num(pay.employeeEsi),
                employerEsi: pay.employerEsi === "" ? undefined : num(pay.employerEsi),
                bonus: num(pay.bonus),
                overtime: num(pay.overtime),
                lop: num(pay.lop),
                ...(hasActiveLoan && loanDeductionAmt > 0
                    ? {
                          loanDeduction: loanDeductionAmt,
                          ...(selectedActiveLoan?.id
                              ? { loanId: selectedActiveLoan.id }
                              : {}),
                      }
                    : {}),
                month: Number(pay.month),
                fy: pay.fy,
                note: pay.note.trim() || undefined,
            });
            resetPay();
            showToast(
                "success",
                `${money(payTotal)} salary payment recorded successfully for ${getMonthName(pay.month)} ${pay.fy}.`,
            );
            navigate("/dashboard/salary-list");
        } catch (err) {
            setConfirming(false);
            showToast(
                "error",
                apiMessage(err, "Couldn't record the payment. Try again."),
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ----- loans & advances handlers ----- */

    const filteredLoans = useMemo(() => {
        if (!Array.isArray(employeeLoans)) return [];
        if (loanStatusFilter === "ALL") return employeeLoans;
        return employeeLoans.filter((l) => l.status === loanStatusFilter);
    }, [employeeLoans, loanStatusFilter]);

    const openIssueLoanModal = () => {
        setIssueLoanForm({
            amount: "",
            issuedDate: todayISO(),
            reason: "",
        });
        setIssueLoanErrors({});
        setIssueLoanOpen(true);
    };

    const submitIssueLoan = async (e) => {
        e.preventDefault();
        if (submitting) return;

        const errs = {};
        const amt = num(issueLoanForm.amount);
        if (!(amt > 0)) errs.amount = "Enter a positive loan/advance amount.";
        if (!issueLoanForm.issuedDate) errs.issuedDate = "Select an issue date.";
        setIssueLoanErrors(errs);
        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);
        try {
            await issueEmployeeLoan({
                employeeId: targetId,
                amount: amt,
                issuedDate: issueLoanForm.issuedDate,
                reason: issueLoanForm.reason.trim() || undefined,
            });
            setIssueLoanOpen(false);
            await getEmployeeLoans({ employeeId: targetId, limit: 100 });
            showToast("success", `Loan/advance of ${money(amt)} issued successfully.`);
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't issue loan/advance. Try again."),
            );
        } finally {
            setSubmitting(false);
        }
    };

    const openRepayModal = (loan) => {
        setRepayModalLoan(loan);
        setRepayForm({
            amount: "",
            type: "MANUAL_REPAYMENT",
            note: "",
        });
        setRepayErrors({});
    };

    const submitRepayment = async (e) => {
        e.preventDefault();
        if (submitting || !repayModalLoan) return;

        const errs = {};
        const amt = num(repayForm.amount);
        const remaining = num(repayModalLoan.remainingAmount);
        if (!(amt > 0)) {
            errs.amount = "Enter a positive repayment amount.";
        } else if (amt > remaining) {
            errs.amount = `Cannot exceed remaining balance (${money(remaining)}).`;
        }
        setRepayErrors(errs);
        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);
        try {
            await recordLoanRepayment({
                loanId: repayModalLoan.id,
                amount: amt,
                type: repayForm.type,
                note: repayForm.note.trim() || undefined,
            });
            setRepayModalLoan(null);
            await getEmployeeLoans({ employeeId: targetId, limit: 100 });
            showToast("success", `Repayment of ${money(amt)} recorded successfully.`);
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't record repayment. Try again."),
            );
        } finally {
            setSubmitting(false);
        }
    };

    const openLoanLedger = async (loan) => {
        setLedgerModalOpen(true);
        setLedgerLoading(true);
        setLedgerError("");
        try {
            await getEmployeeLoanById(loan.id);
        } catch (err) {
            setLedgerError(apiMessage(err, "Couldn't load loan transactions."));
        } finally {
            setLedgerLoading(false);
        }
    };

    /* ----- package: first-time setup ----- */

    const setupNet = num(setup.basePay) - num(setup.pTax) - num(setup.employeeEsi) - num(setup.employerEsi);

    const setSetupField = (key) => (e) => {
        const value = e.target.value;
        setSetup((f) => ({ ...f, [key]: value }));
        setSetupErrors((errs) => ({ ...errs, [key]: undefined }));
    };

    const submitSetup = async (e) => {
        e.preventDefault();
        const errs = {};
        if (!(num(setup.basePay) > 0)) errs.basePay = "Enter a base pay above ₹0.";
        if (num(setup.pTax) < 0) errs.pTax = "Can't be negative.";
        if (num(setup.employeeEsi) < 0) errs.employeeEsi = "Can't be negative.";
        if (num(setup.employerEsi) < 0) errs.employerEsi = "Can't be negative.";
        if (!errs.basePay && !errs.pTax && !errs.employeeEsi && !errs.employeeEsi && setupNet < 0) {
            errs.pTax = "P.Tax and ESI add up to more than the base pay.";
        }
        setSetupErrors(errs);
        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);
        setNotice(null);
        try {
            await addOrUpdateEmployeeSalaryInfo({
                employeeId: targetId,
                basePay: num(setup.basePay),
                pTax: num(setup.pTax),
                esiNo: pkgEsiNo ? String(pkgEsiNo).trim() : undefined,
                employeeEsi: num(setup.employeeEsi),
                employerEsi: num(setup.employerEsi),
            });
            showToast(
                "success",
                `Salary package saved successfully. Base pay: ${money(setup.basePay)}.`,
            );
            setSetup(blankSetup());
            await loadHistory();
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't save the salary package. Try again.")
            );
        } finally {
            setSubmitting(false);
        }
    };

    const startEditPackage = () => {
    setPackageEdit({
        basePay: String(pkgBase),
        pTax: String(pkgPTax),
        employeeEsi: String(pkgEmployeeEsi),
        employerEsi: String(pkgEmployerEsi),
    });

    setPackageEditErrors({});
    setEditingPackage(true);
};

const setPackageEditField = (key) => (e) => {
    const value = e.target.value;

    setPackageEdit((prev) => ({
        ...prev,
        [key]: value,
    }));

    setPackageEditErrors((prev) => ({
        ...prev,
        [key]: undefined,
    }));
};

    const submitPackageEdit = async (e) => {
        e.preventDefault();

        const errs = {};

        const basePay = num(packageEdit.basePay);
        const pTax = num(packageEdit.pTax);
        const employeeEsi = num(packageEdit.employeeEsi);
        const employerEsi = num(packageEdit.employerEsi);

        if (!(basePay > 0)) {
            errs.basePay = "Enter a base pay above ₹0.";
        }

        if (pTax < 0) {
            errs.pTax = "Can't be negative.";
        }

        if (employeeEsi < 0) {
            errs.employeeEsi = "Can't be negative.";
        }
        if (employerEsi < 0) {
            errs.employerEsi = "Can't be negative.";
        }

        if (
          !errs.basePay &&
          !errs.pTax &&
          !errs.employeeEsi &&
          basePay - pTax - employeeEsi - employerEsi < 0
        ) {
          errs.pTax = "Deductions cannot exceed base pay.";
        }

        setPackageEditErrors(errs);

        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);

        try {
            await addOrUpdateEmployeeSalaryInfo({
                employeeId: targetId,
                basePay,
                pTax,
                esiNo: pkgEsiNo ? String(pkgEsiNo).trim() : undefined,
                employeeEsi,
                employerEsi,
            });

            setEditingPackage(false);
            setPayDirty(false);

            await loadHistory();

            showToast(
                "success",
                `Salary package updated successfully. New base pay: ${money(basePay)}.`
            );
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't update the salary package.")
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ----- package: revision (increment) ----- */

    const revAmount = num(rev.amount);
    const revPTax = rev.pTax === "" ? pkgPTax : num(rev.pTax);
    const revEmployeeEsi = rev.employeeEsi === "" ? pkgEmployeeEsi : num(rev.employeeEsi);
    const revEmployerEsi = rev.employerEsi === "" ? pkgEmployerEsi : num(rev.employerEsi);
    const revBase = pkgBase + revAmount;
    const revNet = revBase - revPTax - revEmployeeEsi - revEmployerEsi;
    const revPercent = pkgBase > 0 ? (revAmount / pkgBase) * 100 : 0;

    const setRevField = (key) => (e) => {
        const value = e.target.value;
        setRev((f) => ({ ...f, [key]: value }));
        setRevErrors((errs) => ({ ...errs, [key]: undefined }));
    };

    const submitRevision = async (e) => {
        e.preventDefault();
        const errs = {};
        if (!(revAmount > 0)) errs.amount = "Enter an increment above ₹0.";
        if (!rev.date) {
            errs.date = "Pick the date this takes effect.";
        } else if (rev.date < todayISO()) {
            errs.date = "Effective date cannot be in the past.";
        }
        if (num(rev.pTax) < 0) errs.pTax = "Can't be negative.";
        if (num(rev.employeeEsi) < 0) errs.employeeEsi = "Can't be negative.";
        if (num(rev.employerEsi) < 0) errs.employerEsi = "Can't be negative.";
        if (!errs.pTax && !errs.employeeEsi && !errs.employerEsi && revNet < 0) {
          errs.pTax = "P.Tax and ESI add up to more than the new base pay.";
        }
        setRevErrors(errs);
        if (Object.values(errs).some(Boolean)) return;

        setSubmitting(true);
        setNotice(null);
        try {
            await addSalaryIncrementLog({
                employeeId: targetId,
                incAmount: revAmount,
                effectiveFrom: rev.date,
                employeeEsi: revEmployeeEsi,
                employerEsi: revEmployerEsi,
                basePay: revBase,
                newBasePay: revBase,
                pTax: revPTax,
                finalPay: revNet,
                note: rev.note.trim() || null,
            });
            await loadHistory();
            setRev(blankRevision());
            setTab("payment");
            showToast(
                "success",
                `Salary increment saved successfully. New base pay: ${money(revBase)}.`
            );
        } catch (err) {
            showToast(
                "error",
                apiMessage(err, "Couldn't save the increment. Try again.")
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* ----- render ----- */

    if (!targetId) {
        return (
            <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">
                <div className="rounded-xl border border-stone-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm font-medium text-stone-800 dark:text-slate-100">
                        No employee selected
                    </p>
                    <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
                        Open this page from the employee list to manage this employee.
                    </p>
                    <Link
                        to={LIST_ROUTE}
                        className="mt-4 inline-flex items-center gap-1 text-sm text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                        <Icon d={ICONS.back} />
                        Back to Employees
                    </Link>
                </div>
            </div>
        );
    }

    const getViewRoute = (empId) => `/dashboard/employee-salary/${empId}`;

    const historyLink = (
        <Link
            to={getViewRoute(targetId)}
            state={{ employeeId: targetId, employee }}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
            View payment history
        </Link>
    );

    return (
      <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">
        <Link
          to={LIST_ROUTE}
          className="mb-4 inline-flex items-center gap-1 rounded-md text-sm text-stone-600 hover:text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <Icon d={ICONS.back} />
          Employees
        </Link>

        {/* Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
              {initials(employee?.empName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-slate-100">
                  {employee?.empName || "Employee"}
                </h1>
                <StatusBadge status={employee?.status} />
              </div>
              <p className="text-sm text-stone-500 dark:text-slate-400">
                {employee?.empPhone ? `${employee.empPhone} · ` : ""}
                {employee?.empEmail ? `${employee.empEmail} · ` : ""}Manage employee
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {historyLink}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {status === "error" && (
          <div className="rounded-xl border border-stone-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm text-stone-700 dark:text-slate-300">{historyError}</p>
            <button
              type="button"
              onClick={async () => {
                setStatus("loading");
                setStatus((await loadHistory()) ? "ready" : "error");
              }}
              className="mt-3 cursor-pointer rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Try again
            </button>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Employee actions"
          className="mb-5 inline-flex flex-wrap rounded-lg border border-stone-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={() => {
                setTab(t.id);
                setNotice(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 ${
                tab === t.id
                  ? "bg-teal-700 text-white"
                  : "text-stone-600 hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <span>{t.label}</span>
              {t.id === "loans" && activeLoans.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    tab === t.id
                      ? "bg-white/20 text-white"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                  }`}
                >
                  {activeLoans.length}
                </span>
              )}
              {t.id === "documents" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    tab === t.id
                      ? "bg-white/20 text-white"
                      : "bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {employeeDocs.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <Notice notice={notice} onDismiss={() => setNotice(null)}>
          {notice?.links && (
            <div className="mt-1.5 flex gap-4 text-xs font-medium">
              <Link
                to={getViewRoute(targetId)}
                state={{ employeeId: targetId, employee }}
                className="underline underline-offset-2"
              >
                Payment history
              </Link>
              <Link to={EXPENSE_ROUTE} className="underline underline-offset-2">
                Expenses
              </Link>
            </div>
          )}
        </Notice>

        {/* ---------- Pay salary ---------- */}
        {tab === "payment" && (
          <div
            role="tabpanel"
            id="panel-payment"
            aria-labelledby="tab-payment"
            className="space-y-5"
          >
            {status === "ready" && pendingIncrements.length > 0 && (
              <div
                role="status"
                className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-sky-950 dark:border-sky-900/70 dark:bg-sky-950/35 dark:text-sky-100 sm:px-5"
              >
                <div className="flex items-start gap-3">
                  <CalendarClock
                    size={18}
                    className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-400"
                  />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-sky-950 dark:text-sky-100">
                        {pendingIncrements.length === 1
                          ? "Scheduled salary increment pending"
                          : `${pendingIncrements.length} scheduled salary increments pending`}
                      </h3>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        Not yet applied
                      </span>
                    </div>

                    <p className="text-xs text-sky-800 dark:text-sky-300">
                      This increment has not taken effect yet. The form below is
                      pre-filled with the current active salary package.
                    </p>

                    <div className="space-y-2">
                      {pendingIncrements.map((inc, idx) => {
                        const incAmt = num(inc.incAmount ?? inc.amount);
                        const nextBase = num(inc.newBasePay ?? inc.basePay);
                        const prevBase = num(
                          inc.prevSalary?.basePay ?? pkgBase,
                        );
                        const empEsi = num(inc.empeEsi ?? inc.employeeEsi);
                        const erEsi = num(inc.emplEsi ?? inc.employerEsi);
                        const pTaxVal = num(inc.pTax);
                        const effDate = inc.effectiveFrom ?? inc.date;

                        return (
                          <div
                            key={inc.id || idx}
                            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg border border-sky-200/80 bg-white/80 px-3.5 py-2.5 text-xs dark:border-sky-800/60 dark:bg-slate-900/70"
                          >
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                              <div>
                                <span className="text-sky-700 dark:text-sky-400">
                                  Effective from:{" "}
                                </span>
                                <span className="font-semibold text-stone-900 dark:text-slate-100">
                                  {fmtDate(effDate)}
                                </span>
                              </div>
                              <div>
                                <span className="text-sky-700 dark:text-sky-400">
                                  Increase:{" "}
                                </span>
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  +{money(incAmt)}
                                </span>
                              </div>
                              <div>
                                <span className="text-sky-700 dark:text-sky-400">
                                  New base pay:{" "}
                                </span>
                                <span className="font-semibold tabular-nums text-stone-900 dark:text-slate-100">
                                  {money(nextBase)}
                                </span>
                                {prevBase > 0 && (
                                  <span className="ml-1 text-stone-500 dark:text-slate-400">
                                    (from {money(prevBase)})
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-stone-600 dark:text-slate-300">
                              <span>P.Tax: {money(pTaxVal)}</span>
                              <span>Emp. ESI: {money(empEsi)}</span>
                              <span>Er. ESI: {money(erEsi)}</span>
                              {inc.note && (
                                <span className="italic text-stone-500 dark:text-slate-400">
                                  Note: {inc.note}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <form
              onSubmit={requestPayment}
              noValidate
              className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                Record a salary payment
              </h2>
              <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                Saves the payment for the month and adds it to expenses under
                Salary.
              </p>

              {employee?.status === "DEACTIVATED" && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  This employee is deactivated. You can still record a payment,
                  for example a final settlement.
                </p>
              )}

              {status === "ready" && !hasSalary && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                  No salary package is saved yet, so nothing is pre-filled.{" "}
                  <button
                    type="button"
                    onClick={() => setTab("package")}
                    className="cursor-pointer font-medium underline underline-offset-2"
                  >
                    Set up the package
                  </button>
                </p>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Month"
                  options={MONTH_OPTIONS}
                  value={pay.month}
                  onChange={setPayField("month")}
                  error={payErrors.month}
                />
                <SelectField
                  label="Financial year"
                  options={FY_OPTIONS}
                  value={pay.fy}
                  onChange={setPayField("fy")}
                  error={payErrors.fy}
                />
                <Field
                  className={hasActiveLoan ? "" : "sm:col-span-2"}
                  label="Base amount paid"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.paidAmount}
                  onChange={setPayField("paidAmount")}
                  error={payErrors.paidAmount}
                  hint={
                    hasActiveLoan && loanDeductionAmt > 0
                      ? `Base pay ${money(baseBeforeLoan)} − ${money(loanDeductionAmt)} loan deduction = ${money(paidBase)}.`
                      : hasSalary
                        ? `Pre-filled from the saved base pay of ${money(pkgBase)}.`
                        : "Base salary for this payment."
                  }
                />

                {hasActiveLoan && selectedActiveLoan && (
                  <div>
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="loan-deduction-input"
                        className="text-sm font-medium text-stone-800 dark:text-slate-200"
                      >
                        Loan / advance deduction
                      </label>
                      <button
                        type="button"
                        onClick={() => setTab("loans")}
                        className="cursor-pointer text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                      >
                        View loans
                      </button>
                    </div>

                    {activeLoans.length > 1 && (
                      <select
                        aria-label="Select active loan to deduct from"
                        value={selectedActiveLoan.id}
                        onChange={setSelectedLoanId}
                        className={`${inputBase} mb-2 cursor-pointer border-stone-300 pl-3 text-xs dark:border-slate-700`}
                      >
                        {activeLoans.map((loan) => (
                          <option key={loan.id} value={loan.id}>
                            {loan.reason || "Loan / Advance"} — Rem.{" "}
                            {money(loan.remainingAmount)} (Principal{" "}
                            {money(loan.principalAmount)})
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-stone-400 dark:text-slate-500">
                        ₹
                      </span>
                      <input
                        id="loan-deduction-input"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max={num(selectedActiveLoan.remainingAmount)}
                        step="0.01"
                        placeholder="0"
                        value={pay.loanDeduction}
                        onChange={setLoanDeductionField}
                        aria-invalid={Boolean(payErrors.loanDeduction)}
                        className={`${inputBase} pl-7 ${
                          payErrors.loanDeduction
                            ? "border-rose-400 dark:border-rose-500"
                            : "border-stone-300 dark:border-slate-700"
                        }`}
                      />
                    </div>

                    {payErrors.loanDeduction ? (
                      <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                        {payErrors.loanDeduction}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                        Principal:{" "}
                        <span className="font-medium text-stone-700 dark:text-slate-200">
                          {money(selectedActiveLoan.principalAmount)}
                        </span>{" "}
                        · Remaining:{" "}
                        <span className="font-medium text-amber-700 dark:text-amber-300">
                          {money(selectedActiveLoan.remainingAmount)}
                        </span>
                        {loanDeductionAmt > 0 && (
                          <>
                            {" → "}
                            <span className="font-semibold text-teal-700 dark:text-teal-400">
                              {money(
                                Math.max(
                                  0,
                                  num(selectedActiveLoan.remainingAmount) -
                                    loanDeductionAmt,
                                ),
                              )}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                )}

                <Field
                  label="Employer Contribution(ESI)"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.employerEsi}
                  onChange={setPayField("employerEsi")}
                  error={payErrors.employerEsi}
                  hint="Pre-filled from the package."
                />

                <Field
                  label="Employee Contribution(ESI)"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.employeeEsi}
                  onChange={setPayField("employeeEsi")}
                  error={payErrors.employeeEsi}
                  hint="Pre-filled from the package. Change it for this month only."
                />
                <Field
                  label="Professional tax"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.pTax}
                  onChange={setPayField("pTax")}
                  error={payErrors.pTax}
                  hint="Pre-filled from the package. Change it for this month only."
                />
                <Field
                  label="Bonus"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.bonus}
                  onChange={setPayField("bonus")}
                  error={payErrors.bonus}
                />
                <Field
                  label="Overtime"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.overtime}
                  onChange={setPayField("overtime")}
                  error={payErrors.overtime}
                />
                <Field
                  label="Loss of pay (LOP)"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={pay.lop}
                  onChange={setPayField("lop")}
                  error={payErrors.lop}
                  hint="Amount deducted for unpaid leave."
                />

                <div className="sm:col-span-2">
                  <label
                    htmlFor="pay-note"
                    className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Note
                  </label>
                  <textarea
                    id="pay-note"
                    rows={3}
                    value={pay.note}
                    onChange={setPayField("note")}
                    placeholder="e.g. Includes Diwali bonus"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button type="button" onClick={resetPay} className={ghostBtn}>
                  Reset
                </button>
                <PrimaryButton busy={loading || submitting}>
                  Save payment
                </PrimaryButton>
              </div>
            </form>

            <aside
              aria-label="Payment summary"
              className="h-fit rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6"
            >
              <h2 className="text-sm font-medium text-stone-800 dark:text-slate-200">
                Payout for {getMonthName(pay.month)} {pay.fy}
              </h2>
              <dl className="mt-2 text-sm">
                {hasActiveLoan && loanDeductionAmt > 0 ? (
                  <>
                    <SummaryRow
                      label="Base pay (before loan)"
                      value={baseBeforeLoan}
                    />
                    <SummaryRow
                      label="Loan deduction"
                      value={loanDeductionAmt}
                      sign="−"
                    />
                    <SummaryRow label="Base amount paid" value={paidBase} />
                  </>
                ) : (
                  <SummaryRow label="Base amount" value={paidBase} />
                )}
                <SummaryRow label="Bonus" value={num(pay.bonus)} sign="+" />
                <SummaryRow
                  label="Overtime"
                  value={num(pay.overtime)}
                  sign="+"
                />
                <SummaryRow label="LOP" value={num(pay.lop)} sign="−" />
                <SummaryRow
                  label="Total payout"
                  value={Math.max(payTotal, 0)}
                  strong
                />
              </dl>
              <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                This total is what is added to expenses.
              </p>

              <dl className="mt-4 border-t border-stone-200 pt-2 text-sm dark:border-slate-800">
                <SummaryRow
                  label="Professional tax"
                  value={num(pay.pTax)}
                  sign="−"
                />

                <SummaryRow
                  label="Employer Cont.(ESI)"
                  value={num(pay.employerEsi)}
                  sign="−"
                />

                <SummaryRow
                  label="Employee Cont. (ES)I"
                  value={num(pay.employeeEsi)}
                  sign="−"
                />
                <SummaryRow
                  label="In-Hand"
                  value={Math.max(inHand, 0)}
                  strong
                />
              </dl>

              {hasActiveLoan && selectedActiveLoan && (
                <div className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 text-xs dark:border-amber-900/60 dark:bg-amber-950/30">
                  <div className="flex items-center justify-between font-medium text-amber-900 dark:text-amber-200">
                    <span>Active advance / loan</span>
                    <span>{activeLoans.length} active</span>
                  </div>
                  <div className="mt-2 space-y-1 tabular-nums text-stone-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span>Principal amount</span>
                      <span className="font-medium text-stone-900 dark:text-slate-100">
                        {money(selectedActiveLoan.principalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Current remaining</span>
                      <span className="font-medium text-amber-800 dark:text-amber-300">
                        {money(selectedActiveLoan.remainingAmount)}
                      </span>
                    </div>
                    {loanDeductionAmt > 0 && (
                      <div className="flex justify-between border-t border-amber-200/70 pt-1 font-semibold text-teal-800 dark:border-amber-900/50 dark:text-teal-300">
                        <span>After this deduction</span>
                        <span>
                          {money(
                            Math.max(
                              0,
                              num(selectedActiveLoan.remainingAmount) -
                                loanDeductionAmt,
                            ),
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
            </div>
          </div>
        )}

        {/* ---------- Loans & advances ---------- */}
        {tab === "loans" && (
          <div
            role="tabpanel"
            id="panel-loans"
            aria-labelledby="tab-loans"
            className="space-y-5"
          >
            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
                  Active remaining balance
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {money(totalLoanRemaining)}
                </p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                  {activeLoans.length}{" "}
                  {activeLoans.length === 1 ? "active loan" : "active loans"}
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
                  Active principal issued
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-900 dark:text-slate-100">
                  {money(totalLoanPrincipal)}
                </p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                  Deductible during salary payout
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
                  Total principal (all-time)
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                  {money(loanSummary?.totalPrincipal ?? totalLoanPrincipal)}
                </p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                  {Array.isArray(employeeLoans) ? employeeLoans.length : 0}{" "}
                  total records
                </p>
              </div>
            </div>

            {/* Loans List & Actions */}
            <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                    Employee loans &amp; advances
                  </h2>
                  <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                    Issue advances, track repayments, or view transaction history.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openIssueLoanModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Plus size={14} />
                  Issue Loan / Advance
                </button>
              </div>

              {/* Status Filter Pills */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {[
                  { value: "ALL", label: "All" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "SETTLED", label: "Settled" },
                  { value: "CANCELLED", label: "Cancelled" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLoanStatusFilter(opt.value)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      loanStatusFilter === opt.value
                        ? "bg-teal-700 text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {loanLoading && employeeLoans.length === 0 ? (
                <div className="mt-5 space-y-3">
                  {[0, 1].map((i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-xl bg-stone-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : filteredLoans.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-stone-200 px-6 py-12 text-center dark:border-slate-800">
                  <Wallet
                    size={28}
                    className="mx-auto text-stone-400 dark:text-slate-500"
                  />
                  <p className="mt-3 text-sm font-medium text-stone-800 dark:text-slate-200">
                    {loanStatusFilter === "ALL"
                      ? "No loans or advances yet"
                      : `No ${loanStatusFilter.toLowerCase()} loans`}
                  </p>
                  <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                    Issued advances can be deducted from monthly salary or repaid manually.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {filteredLoans.map((loan) => {
                    const principal = num(loan.principalAmount);
                    const remaining = num(loan.remainingAmount);
                    const repaid = Math.max(0, principal - remaining);
                    const repaidPct =
                      principal > 0
                        ? Math.min(100, Math.round((repaid / principal) * 100))
                        : 0;
                    const isActive = loan.status === "ACTIVE";
                    const isSettled = loan.status === "SETTLED";

                    return (
                      <div
                        key={loan.id}
                        className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                                {loan.reason || "Salary Advance / Loan"}
                              </h3>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  isActive
                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                    : isSettled
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                                      : "bg-stone-200 text-stone-700 dark:bg-slate-700 dark:text-slate-300"
                                }`}
                              >
                                {loan.status}
                              </span>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-slate-400">
                              <span>Issued: {fmtDate(loan.issuedDate)}</span>
                              {loan.settledAt && (
                                <span>Settled: {fmtDate(loan.settledAt)}</span>
                              )}
                              <span>
                                {Array.isArray(loan.transactions)
                                  ? `${loan.transactions.length} ${
                                      loan.transactions.length === 1
                                        ? "transaction"
                                        : "transactions"
                                    }`
                                  : "View ledger for transactions"}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openLoanLedger(loan)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              <History size={13} />
                              Ledger
                            </button>

                            {isActive && remaining > 0 && (
                              <button
                                type="button"
                                onClick={() => openRepayModal(loan)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800"
                              >
                                <ArrowDownCircle size={13} />
                                Record Repayment
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className="text-[11px] text-stone-500 dark:text-slate-400">
                              Principal amount
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-stone-900 dark:text-slate-100">
                              {money(principal)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-stone-500 dark:text-slate-400">
                              Repaid
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {money(repaid)} ({repaidPct}%)
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-stone-500 dark:text-slate-400">
                              Remaining balance
                            </p>
                            <p className="text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                              {money(remaining)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                          <div
                            className="h-full rounded-full bg-teal-600 transition-all duration-300"
                            style={{ width: `${repaidPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------- Salary package ---------- */}
        {tab === "package" && (
          <div
            role="tabpanel"
            id="panel-package"
            aria-labelledby="tab-package"
            className="space-y-5"
          >
            {/* Edit existing salary package */}
            {canEditPackage && hasSalary && (
              <div className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                      Current Salary Package
                    </h2>

                    <p className="mt-1 text-sm text-stone-500 dark:text-slate-400">
                      Update the employee's existing salary structure.
                    </p>
                  </div>

                  {!editingPackage && (
                    <button
                      type="button"
                      onClick={startEditPackage}
                      className="cursor-pointer rounded-lg border border-teal-700 px-4 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50 dark:border-teal-500 dark:text-teal-400 dark:hover:bg-teal-950/50"
                    >
                      Edit Package
                    </button>
                  )}
                </div>

                {!editingPackage ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                      <p className="text-xs text-stone-500 dark:text-slate-400">Base Pay</p>
                      <p className="mt-1 text-lg font-semibold text-stone-900 dark:text-slate-100">
                        {money(pkgBase)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                      <p className="text-xs text-stone-500 dark:text-slate-400">Professional Tax</p>
                      <p className="mt-1 text-lg font-semibold text-stone-900 dark:text-slate-100">
                        {money(pkgPTax)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                      <p className="text-xs text-stone-500 dark:text-slate-400">ESI NO</p>
                      <p className="mt-1 text-lg font-semibold text-stone-900 dark:text-slate-100">
                        {pkgEsiNo || "—"}
                      </p>
                    </div>

                    <div className="rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        Employer Cont. (ESI)
                      </p>
                      <p className="mt-1 text-lg font-semibold text-stone-900 dark:text-slate-100">
                        {money(pkgEmployerEsi)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        Employee Cont. (ESI)
                      </p>
                      <p className="mt-1 text-lg font-semibold text-stone-900 dark:text-slate-100">
                        {money(pkgEmployeeEsi)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={submitPackageEdit}
                    noValidate
                    className="mt-5"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        className="sm:col-span-2"
                        label="Base Pay"
                        prefix="₹"
                        type="number"
                        min="0"
                        step="0.01"
                        value={packageEdit.basePay}
                        onChange={setPackageEditField("basePay")}
                        error={packageEditErrors.basePay}
                      />
                      <ReadOnlyEsiCard
                        esiNo={pkgEsiNo}
                        onEditInfo={() => setTab("profile")}
                      />

                      <Field
                        label="Employer Cont.(ESI)"
                        prefix="₹"
                        type="number"
                        min="0"
                        step="0.01"
                        value={packageEdit.employerEsi}
                        onChange={setPackageEditField("employerEsi")}
                        error={packageEditErrors.employerEsi}
                      />

                      <Field
                        label="Employee Cont.(ESI)"
                        prefix="₹"
                        type="number"
                        min="0"
                        step="0.01"
                        value={packageEdit.employeeEsi}
                        onChange={setPackageEditField("employeeEsi")}
                        error={packageEditErrors.employeeEsi}
                      />

                      <Field
                        label="Professional Tax"
                        prefix="₹"
                        type="number"
                        min="0"
                        step="0.01"
                        value={packageEdit.pTax}
                        onChange={setPackageEditField("pTax")}
                        error={packageEditErrors.pTax}
                      />
                    </div>

                    <div className="mt-5 rounded-lg bg-teal-50 p-4 dark:bg-teal-950/50">
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-600 dark:text-slate-300">
                          New monthly net pay
                        </span>

                        <span className="font-semibold text-teal-800 dark:text-teal-300">
                          {money(
                            num(packageEdit.basePay) -
                              num(packageEdit.pTax) -
                              num(packageEdit.employeeEsi) -
                              num(packageEdit.employerEsi),
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex justify-end gap-3">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setEditingPackage(false);
                          setPackageEditErrors({});
                        }}
                        className={ghostBtn}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="cursor-pointer rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        {submitting ? "Updating..." : "Update Package"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
            {/* Increment history toggle */}
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
              <label
                htmlFor="showIncrementHistory"
                className="flex cursor-pointer items-center gap-3"
              >
                <input
                  id="showIncrementHistory"
                  type="checkbox"
                  checked={showIncrementHistory}
                  onChange={(e) => setShowIncrementHistory(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-stone-300 text-teal-700 focus:ring-teal-600 dark:border-slate-600 dark:bg-slate-800"
                />

                <span className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                  Show increment history
                </span>
              </label>

              {showIncrementHistory && (
                <span className="text-xs text-stone-500 dark:text-slate-400">
                  {incrementPagination?.totalCount ?? incrementLogs.length}{" "}
                  entries
                </span>
              )}
            </div>

            {/* Increment history */}
            {showIncrementHistory && (
              <section
                aria-label="Increment history"
                className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-baseline justify-between px-5 py-4 sm:px-6">
                  <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                    Increment history
                  </h2>
                  {!loading && incrementLogs.length > 0 && (
                    <span className="text-xs text-stone-500 dark:text-slate-400">
                      {incrementPagination?.totalCount ?? incrementLogs.length}{" "}
                      {(incrementPagination?.totalCount ??
                        incrementLogs.length) === 1
                        ? "entry"
                        : "entries"}
                    </span>
                  )}
                </div>

                {loading ? (
                  <div
                    className="space-y-2 px-5 pb-5 sm:px-6"
                    aria-hidden="true"
                  >
                    <div className="h-9 animate-pulse rounded bg-stone-100 dark:bg-slate-800" />
                    <div className="h-9 animate-pulse rounded bg-stone-100 dark:bg-slate-800" />
                  </div>
                ) : incrementLogs.length === 0 ? (
                  <p className="border-t border-stone-200 px-6 py-10 text-center text-sm text-stone-500 dark:border-slate-800 dark:text-slate-400">
                    No increments yet. Each raise you save will be listed here.
                  </p>
                ) : (
                  <div className="overflow-x-auto border-t border-stone-200 dark:border-slate-800">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead className="bg-stone-50 text-xs text-stone-500 dark:bg-slate-800/70 dark:text-slate-400">
                        <tr>
                          <th className="py-3 pl-5 pr-3 font-medium sm:pl-6">
                            Effective
                          </th>
                          <th className="px-3 py-3 text-right font-medium">
                            Increase
                          </th>
                          <th className="px-3 py-3 text-right font-medium">
                            Base pay after
                          </th>
                          <th className="py-3 pl-3 pr-5 text-right font-medium sm:pr-6">
                            Net pay after
                          </th>
                        </tr>
                      </thead>
                      <tbody className="tabular-nums">
                        {incrementLogs.map((r, i) => {
                          const rawAmt = r.incAmount ?? r.amount ?? r.incrementAmount;
                          const rawAfterBase = r.newBasePay ?? r.basePay ?? r.currentSalary;
                          const rawBeforeBase = r.previousBasePay ?? r.prevSalary?.basePay;
                          const prevRowBase =
                            incrementLogs[i + 1]?.newBasePay ??
                            incrementLogs[i + 1]?.basePay ??
                            incrementLogs[i + 1]?.currentSalary;

                          const before =
                            rawBeforeBase !== undefined &&
                            rawBeforeBase !== null &&
                            rawBeforeBase !== ""
                              ? num(rawBeforeBase)
                              : rawAfterBase !== undefined &&
                                  rawAfterBase !== null &&
                                  rawAfterBase !== "" &&
                                  rawAmt !== undefined &&
                                  rawAmt !== null &&
                                  rawAmt !== ""
                                ? Math.max(0, num(rawAfterBase) - num(rawAmt))
                                : num(prevRowBase);

                          const amt =
                            rawAmt !== undefined &&
                            rawAmt !== null &&
                            rawAmt !== ""
                              ? num(rawAmt)
                              : rawAfterBase !== undefined &&
                                  rawAfterBase !== null &&
                                  rawAfterBase !== "" &&
                                  before > 0
                                ? Math.max(0, num(rawAfterBase) - before)
                                : 0;

                          const baseAfter =
                            rawAfterBase !== undefined &&
                            rawAfterBase !== null &&
                            rawAfterBase !== "" &&
                            num(rawAfterBase) > 0 &&
                            !(amt > 0 && num(rawAfterBase) === before)
                              ? num(rawAfterBase)
                              : before + amt;

                          const entryDate =
                            r.effectiveFrom ??
                            r.date ??
                            r.incrementDate ??
                            r.createdAt;
                          const pct =
                            amt > 0 && before > 0 ? (amt / before) * 100 : null;
                          const netAfter =
                            r.finalPay !== undefined &&
                            r.finalPay !== null &&
                            r.finalPay !== ""
                              ? r.finalPay
                              : baseAfter > 0
                                ? Math.max(
                                    0,
                                    baseAfter -
                                      num(r.pTax) -
                                      num(r.employeeEsi ?? r.empeEsi) -
                                      num(r.employerEsi ?? r.emplEsi),
                                  )
                                : null;

                          return (
                            <tr
                              key={`${entryDate || "inc"}-${i}`}
                              className={`border-t border-stone-200 dark:border-slate-800 ${
                                i === 0
                                  ? "bg-teal-50/40 dark:bg-teal-950/30"
                                  : "hover:bg-stone-50 dark:hover:bg-slate-800/60"
                              }`}
                            >
                              <td className="py-3 pl-5 pr-3 sm:pl-6">
                                <div className="flex flex-wrap items-center gap-2 font-medium text-stone-900 dark:text-slate-100">
                                  <span>{fmtDate(entryDate)}</span>
                                  {r.isApplied === false && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                      Pending
                                    </span>
                                  )}
                                </div>
                                {r.note && (
                                  <div
                                    className="mt-0.5 max-w-[240px] truncate text-xs text-stone-500 dark:text-slate-400"
                                    title={r.note}
                                  >
                                    {r.note}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-3 text-right">
                                {amt > 0 ? (
                                  <span className="text-emerald-700 dark:text-emerald-400">
                                    +{money(amt)}
                                    {pct !== null && (
                                      <span className="ml-1 text-xs text-stone-500 dark:text-slate-400">
                                        {pct.toFixed(1)}%
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-stone-400 dark:text-slate-500">
                                    Starting pay
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-stone-900 dark:text-slate-100">
                                {money(baseAfter)}
                              </td>
                              <td className="py-3 pl-3 pr-5 text-right text-stone-600 dark:text-slate-300 sm:pr-6">
                                {moneyOrDash(netAfter)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {!loading && incrementLogs.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-stone-50 px-5 py-3 text-sm text-stone-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400 sm:px-6">
                    <span>
                      Showing {incrementLogs.length}
                      {incrementPagination?.totalCount
                        ? ` of ${incrementPagination.totalCount}`
                        : ""}
                    </span>
                    {historyError && (
                      <span className="text-rose-700 dark:text-rose-400">{historyError}</span>
                    )}
                    {hasMore && (
                      <button
                        type="button"
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="cursor-pointer rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                      >
                        {loadingMore ? "Loading…" : "Load older entries"}
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              {hasSalary || loading ? (
                <form
                  onSubmit={submitRevision}
                  noValidate
                  className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
                >
                  <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                    Add a salary increment
                  </h2>
                  <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                    Raises the base pay and keeps a dated record of the change.
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Increment amount"
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={rev.amount}
                      onChange={setRevField("amount")}
                      error={revErrors.amount}
                      disabled={loading}
                    />
                    <Field
                      label="Effective from"
                      type="date"
                      min={todayISO()}
                      value={rev.date}
                      onChange={setRevField("date")}
                      error={revErrors.date}
                      disabled={loading}
                    />

                    <Field
                      label="New Employer Contribution(ESI)"
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder={String(pkgEmployerEsi)}
                      value={rev.employerEsi}
                      onChange={setRevField("employerEsi")}
                      error={revErrors.employerEsi}
                      hint="Leave blank to keep the current amount."
                      disabled={loading}
                    />
                    <Field
                      label="New Employee Contribution(ESI)"
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder={String(pkgEmployeeEsi)}
                      value={rev.employeeEsi}
                      onChange={setRevField("employeeEsi")}
                      error={revErrors.employeeEsi}
                      hint="Leave blank to keep the current amount."
                      disabled={loading}
                    />
                    <Field
                      label="New Professional tax"
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      placeholder={String(pkgPTax)}
                      value={rev.pTax}
                      onChange={setRevField("pTax")}
                      error={revErrors.pTax}
                      hint="Leave blank to keep the current amount."
                      disabled={loading}
                    />

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="rev-note"
                        className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
                      >
                        Note
                      </label>
                      <textarea
                        id="rev-note"
                        rows={2}
                        value={rev.note}
                        onChange={setRevField("note")}
                        placeholder="e.g. Annual appraisal"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setRev(blankRevision());
                        setRevErrors({});
                      }}
                      className={ghostBtn}
                    >
                      Clear
                    </button>
                    <PrimaryButton busy={submitting || loading}>
                      {submitting ? "Saving…" : "Save increment"}
                    </PrimaryButton>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={submitSetup}
                  noValidate
                  className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
                >
                  <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                    Set up the salary package
                  </h2>
                  <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                    No salary is saved for this employee yet. These amounts
                    pre-fill every payment you record.
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Base pay"
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={setup.basePay}
                      onChange={setSetupField("basePay")}
                      error={setupErrors.basePay}
                    />

                    <ReadOnlyEsiCard
                      esiNo={pkgEsiNo}
                      onEditInfo={() => setTab("profile")}
                    />
                    <Field
                      label="Employer Contribution(ESI)"
                      // optional
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={setup.employerEsi}
                      onChange={setSetupField("employerEsi")}
                      error={setupErrors.employerEsi}
                    />

                    <Field
                      label="Employee Contribution(ESI)"
                      // optional
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={setup.employeeEsi}
                      onChange={setSetupField("employeeEsi")}
                      error={setupErrors.employeeEsi}
                    />
                    <Field
                      label="Professional tax"
                      // optional
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={setup.pTax}
                      onChange={setSetupField("pTax")}
                      error={setupErrors.pTax}
                    />
                  </div>

                  <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSetup(blankSetup());
                        setSetupErrors({});
                      }}
                      className={ghostBtn}
                    >
                      Clear
                    </button>
                    <PrimaryButton busy={submitting}>
                      {submitting ? "Saving…" : "Save package"}
                    </PrimaryButton>
                  </div>
                </form>
              )}

              <aside
                aria-label="Package preview"
                className="h-fit rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6"
              >
                <h2 className="text-sm font-medium text-stone-800 dark:text-slate-200">
                  After this change
                </h2>
                {hasSalary ? (
                  <>
                    <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-x-4 text-xs text-stone-400 dark:text-slate-500">
                      <span />
                      <span className="text-right">Now</span>
                      <span className="min-w-[5.5rem] text-right">After</span>
                    </div>
                    <dl className="text-sm">
                      <CompareRow
                        label="Base pay"
                        from={pkgBase}
                        to={revBase}
                      />
                      <CompareRow
                        label="Professional tax"
                        from={pkgPTax}
                        to={revPTax}
                      />
                      <CompareRow
                        label="Employer Cont.(ESI)"
                        from={pkgEmployerEsi}
                        to={revEmployerEsi}
                      />
                      <CompareRow
                        label="Employee Cont.(ESI)"
                        from={pkgEmployeeEsi}
                        to={revEmployeeEsi}
                      />
                      <CompareRow
                        label="Net monthly pay"
                        from={pkgNet}
                        to={revNet}
                        strong
                      />
                    </dl>
                    {revAmount > 0 && (
                      <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                        A {revPercent.toFixed(1)}% raise on base pay.
                      </p>
                    )}
                  </>
                ) : (
                  <dl className="mt-2 text-sm">
                    <SummaryRow label="Base pay" value={num(setup.basePay)} />
                    <SummaryRow
                      label="Prof. Tax"
                      value={num(setup.pTax)}
                      sign="−"
                    />
                    <SummaryRow
                      label="Employer Cont.(ESI)"
                      value={num(setup.employerEsi)}
                      sign="−"
                    />
                    <SummaryRow
                      label="Employee Cont.(ESI)"
                      value={num(setup.employeeEsi)}
                      sign="−"
                    />
                    <SummaryRow
                      label="Net monthly pay"
                      value={Math.max(setupNet, 0)}
                      strong
                    />
                  </dl>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* ---------- Documents ---------- */}
        {tab === "documents" && (
          <div
            role="tabpanel"
            id="panel-documents"
            aria-labelledby="tab-documents"
            className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                  Employee Documents
                </h2>
                <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                  Uploaded identity and verification documents for{" "}
                  {employee?.empName || "this employee"}.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                  {employeeDocs.length}{" "}
                  {employeeDocs.length === 1 ? "document" : "documents"}
                </span>
                <button
                  type="button"
                  onClick={openUploadModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Upload size={14} />
                  Upload Document
                </button>
              </div>
            </div>

            {loading && !employeeDocs.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-64 animate-pulse rounded-xl border border-stone-200 bg-stone-50 dark:border-slate-800 dark:bg-slate-800/70"
                  />
                ))}
              </div>
            ) : employeeDocs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 px-6 py-14 text-center dark:border-slate-800">
                <FileText
                  size={28}
                  className="mx-auto text-stone-400 dark:text-slate-500"
                />
                <p className="mt-3 text-sm font-medium text-stone-800 dark:text-slate-200">
                  No documents uploaded
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                  Documents attached to this employee will appear here.
                </p>
                <button
                  type="button"
                  onClick={openUploadModal}
                  className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-teal-800"
                >
                  <Upload size={14} />
                  Upload Document
                </button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {employeeDocs.map((doc) => {
                  const signedUrl = docSignedUrls[doc.id];
                  const docErr = docErrors[doc.id];
                  const isPdf =
                    doc?.docUrl?.toLowerCase().endsWith(".pdf") ||
                    signedUrl?.toLowerCase().includes(".pdf");

                  return (
                    <div
                      key={doc.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-50/50 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      {/* Preview area */}
                      <div className="relative flex h-48 items-center justify-center overflow-hidden border-b border-stone-200 bg-stone-100 dark:border-slate-800 dark:bg-slate-950">
                        {docsLoading && !signedUrl && !docErr ? (
                          <div className="flex flex-col items-center gap-2 text-xs text-stone-500 dark:text-slate-400">
                            <RefreshCw size={18} className="animate-spin" />
                            <span>Loading preview...</span>
                          </div>
                        ) : docErr ? (
                          <div className="px-4 text-center">
                            <p className="text-xs text-rose-600 dark:text-rose-400">
                              {docErr}
                            </p>
                            <button
                              type="button"
                              onClick={() => retrySingleDocUrl(doc)}
                              className="mt-2 cursor-pointer rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              Retry
                            </button>
                          </div>
                        ) : signedUrl ? (
                          isPdf ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  label: doc.docName || "Document",
                                  url: signedUrl,
                                  isPdf: true,
                                })
                              }
                              className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-stone-600 transition hover:bg-stone-200/60 dark:text-slate-300 dark:hover:bg-slate-900/60"
                            >
                              <FileText size={34} className="text-teal-700 dark:text-teal-400" />
                              <span className="text-xs font-medium">
                                PDF Document
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  label: doc.docName || "Document",
                                  url: signedUrl,
                                  isPdf: false,
                                })
                              }
                              className="group relative h-full w-full cursor-pointer overflow-hidden"
                              title="Click to view full image"
                            >
                              <img
                                src={signedUrl}
                                alt={doc.docName || "Employee document"}
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                              />
                              <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium">
                                  <Eye size={14} /> View
                                </span>
                              </span>
                            </button>
                          )
                        ) : (
                          <span className="text-xs text-stone-400 dark:text-slate-500">
                            No preview available
                          </span>
                        )}
                      </div>

                      {/* Details & View action */}
                      <div className="flex flex-1 flex-col gap-3 p-4">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-stone-900 dark:text-slate-100">
                            {doc.docName || "Document"}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
                            Uploaded {fmtDate(doc.createdAt)}
                          </p>
                        </div>

                        {signedUrl && (
                          <div className="mt-auto pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  label: doc.docName || "Document",
                                  url: signedUrl,
                                  isPdf,
                                })
                              }
                              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-teal-800"
                            >
                              <Eye size={13} />
                              View
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------- Employee info ---------- */}
        {tab === "profile" && (
          <div
            role="tabpanel"
            id="panel-profile"
            aria-labelledby="tab-profile"
            className="grid gap-5 lg:grid-cols-[1fr_320px]"
          >
            <form
              onSubmit={submitEmployeeInfo}
              noValidate
              className="rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
            >
              <h2 className="text-base font-semibold text-stone-900 dark:text-slate-100">
                Edit employee info
              </h2>
              <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
                Update the employee&apos;s contact details and ESIC number.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field
                  className="sm:col-span-2"
                  label="Full name"
                  type="text"
                  placeholder="e.g. Ramesh Das"
                  value={infoForm.empName}
                  onChange={setInfoField("empName")}
                  error={infoErrors.empName}
                  disabled={loading || submitting}
                />

                <Field
                  label="Phone number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={infoForm.empPhone}
                  onChange={setInfoField("empPhone")}
                  error={infoErrors.empPhone}
                  disabled={loading || submitting}
                  hint="10-digit Indian mobile number."
                />

                <Field
                  label="Email"
                  optional
                  type="email"
                  inputMode="email"
                  placeholder="name@example.com"
                  value={infoForm.empEmail}
                  onChange={setInfoField("empEmail")}
                  error={infoErrors.empEmail}
                  disabled={loading || submitting}
                />

                <Field
                  className="sm:col-span-2"
                  label="ESI No"
                  optional
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="Enter 10-digit ESI number"
                  value={infoForm.esiNo}
                  onChange={setInfoField("esiNo")}
                  error={infoErrors.esiNo}
                  disabled={loading || submitting}
                  hint="Employee's 10-digit ESIC insurance number, if applicable."
                />

                <div className="sm:col-span-2">
                  <label
                    htmlFor="emp-info-address"
                    className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Address
                    <span className="text-xs font-normal text-stone-400 dark:text-slate-500">
                      Optional
                    </span>
                  </label>
                  <textarea
                    id="emp-info-address"
                    rows={3}
                    value={infoForm.empAddress}
                    onChange={setInfoField("empAddress")}
                    disabled={loading || submitting}
                    placeholder="House / street, area, city, PIN"
                    className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-stone-100 disabled:text-stone-400 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:disabled:bg-slate-800/50 ${
                      infoErrors.empAddress
                        ? "border-rose-400 dark:border-rose-500"
                        : "border-stone-300 dark:border-slate-700"
                    }`}
                  />
                  {infoErrors.empAddress && (
                    <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                      {infoErrors.empAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetEmployeeInfo}
                  disabled={loading || submitting}
                  className={ghostBtn}
                >
                  Reset
                </button>
                <PrimaryButton busy={loading || submitting}>
                  {submitting ? "Saving..." : "Save changes"}
                </PrimaryButton>
              </div>
            </form>

            <aside
              aria-label="Current employee profile"
              className="h-fit rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6"
            >
              <h2 className="text-sm font-medium text-stone-800 dark:text-slate-200">
                Current details
              </h2>
              <dl className="mt-3 space-y-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-stone-500 dark:text-slate-400">Name</dt>
                  <dd className="text-right font-medium text-stone-900 dark:text-slate-100">
                    {employee?.empName || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-stone-500 dark:text-slate-400">Phone</dt>
                  <dd className="tabular-nums text-stone-800 dark:text-slate-200">
                    {employee?.empPhone || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-stone-500 dark:text-slate-400">Email</dt>
                  <dd className="truncate text-right text-stone-800 dark:text-slate-200">
                    {employee?.empEmail || "—"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-stone-500 dark:text-slate-400">ESI No</dt>
                  <dd className="tabular-nums text-stone-800 dark:text-slate-200">
                    {pkgEsiNo || "—"}
                  </dd>
                </div>
                <div className="border-t border-stone-200 pt-3 dark:border-slate-800">
                  <dt className="text-stone-500 dark:text-slate-400">Address</dt>
                  <dd className="mt-1 whitespace-pre-line text-stone-800 dark:text-slate-200">
                    {employee?.empAddress || "—"}
                  </dd>
                </div>
                {employee?.createdAt && (
                  <div className="flex items-baseline justify-between gap-3 border-t border-stone-200 pt-3 dark:border-slate-800">
                    <dt className="text-stone-500 dark:text-slate-400">Joined</dt>
                    <dd className="text-stone-700 dark:text-slate-300">
                      {fmtDate(employee.createdAt)}
                    </dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>
        )}

        {/* Document upload modal */}
        {uploadModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeUploadModal();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="upload-doc-modal-title"
              className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-800">
                <div>
                  <h3
                    id="upload-doc-modal-title"
                    className="text-base font-semibold text-stone-900 dark:text-slate-100"
                  >
                    Upload Employee Document
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                    Accepted formats: JPG, JPEG, PNG, or PDF
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeUploadModal}
                  disabled={uploadingDoc}
                  className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Close upload modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleUploadDocument} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="emp-doc-type"
                    className="mb-1 block text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Document type
                  </label>
                  <select
                    id="emp-doc-type"
                    value={uploadDocType}
                    onChange={(e) => {
                      setUploadDocType(e.target.value);
                      setUploadError("");
                    }}
                    disabled={uploadingDoc}
                    className={`${inputBase} cursor-pointer border-stone-300 pl-3 dark:border-slate-700`}
                  >
                    {DOCUMENT_TYPES.map((dt) => (
                      <option key={dt.value} value={dt.value}>
                        {dt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {uploadDocType === "OTHER" && (
                  <Field
                    label="Document name"
                    type="text"
                    placeholder="e.g. EXPERIENCE_LETTER"
                    value={uploadCustomType}
                    onChange={(e) => {
                      setUploadCustomType(e.target.value);
                      setUploadError("");
                    }}
                    disabled={uploadingDoc}
                  />
                )}

                <div>
                  <label
                    htmlFor="emp-doc-file"
                    className="mb-1 block text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Document file
                  </label>
                  <input
                    ref={docFileInputRef}
                    id="emp-doc-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={handleDocFileChange}
                    disabled={uploadingDoc}
                    className="block w-full cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-teal-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-teal-700 hover:file:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:file:bg-teal-950/60 dark:file:text-teal-300 dark:hover:file:bg-teal-900/60"
                  />
                  {uploadFile && (
                    <p className="mt-1.5 truncate text-xs text-stone-500 dark:text-slate-400">
                      Selected: <span className="font-medium text-stone-800 dark:text-slate-200">{uploadFile.name}</span>
                    </p>
                  )}
                </div>

                {uploadError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                    {uploadError}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeUploadModal}
                    disabled={uploadingDoc}
                    className={ghostBtn}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingDoc}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {uploadingDoc && <RefreshCw size={14} className="animate-spin" />}
                    {uploadingDoc ? "Uploading..." : "Upload"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Document preview modal */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={previewDoc.label}
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-stone-900 dark:text-slate-100">
                  {previewDoc.label}
                </h3>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Close preview"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex max-h-[78vh] items-center justify-center overflow-auto bg-stone-100 p-4 dark:bg-slate-950">
                {previewDoc.isPdf ? (
                  <iframe
                    src={previewDoc.url}
                    title={previewDoc.label}
                    className="h-[70vh] w-full rounded-lg bg-white"
                  />
                ) : (
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.label}
                    className="max-h-[72vh] w-auto rounded-lg object-contain shadow-md"
                  />
                )}
              </div>
            </div>
          </div>
        )}
        {/* Toast notification */}
        {toast && (
          <div
            role={toast.type === "success" ? "status" : "alert"}
            className={`fixed right-5 top-5 z-[60] flex max-w-sm items-center gap-3 rounded-lg border px-4 py-3 shadow-lg ${
              toast.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-200"
                : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/90 dark:text-rose-200"
            }`}
          >
            <span className="text-sm font-medium">{toast.message}</span>

            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-2 text-sm font-semibold"
            >
              ✕
            </button>
          </div>
        )}
        {/* Payment confirmation modal */}
        {confirming && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 dark:bg-black/70"
            onClick={(e) => {
              if (e.target === e.currentTarget && !submitting) {
                setConfirming(false);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="payment-modal-title"
              className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:border dark:border-slate-800 dark:bg-slate-900"
            >
              <h2
                id="payment-modal-title"
                className="text-lg font-semibold text-stone-900 dark:text-slate-100"
              >
                Confirm Salary Payment
              </h2>

              <p className="mt-2 text-sm text-stone-500 dark:text-slate-400">
                Are you sure you want to save this salary payment?
              </p>

              <div className="mt-5 rounded-lg bg-stone-50 p-4 dark:bg-slate-800">
                <div className="flex justify-between py-2 text-sm">
                  <span className="text-stone-500 dark:text-slate-400">Employee</span>
                  <span className="font-medium text-stone-900 dark:text-slate-100">
                    {employee?.empName}
                  </span>
                </div>

                <div className="flex justify-between py-2 text-sm">
                  <span className="text-stone-500 dark:text-slate-400">Period</span>
                  <span className="font-medium text-stone-900 dark:text-slate-100">
                    {getMonthName(pay.month)} {pay.fy}
                  </span>
                </div>

                <div className="flex justify-between py-2 text-sm">
                  <span className="text-stone-500 dark:text-slate-400">Total payout</span>
                  <span className="font-semibold text-stone-900 dark:text-slate-100">
                    {money(payTotal)}
                  </span>
                </div>

                {hasActiveLoan && loanDeductionAmt > 0 && selectedActiveLoan && (
                  <>
                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-stone-500 dark:text-slate-400">
                        Loan deduction
                      </span>
                      <span className="font-medium text-rose-700 dark:text-rose-400">
                        −{money(loanDeductionAmt)}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 text-sm">
                      <span className="text-stone-500 dark:text-slate-400">
                        Loan remaining after
                      </span>
                      <span className="font-medium text-amber-700 dark:text-amber-300">
                        {money(
                          Math.max(
                            0,
                            num(selectedActiveLoan.remainingAmount) -
                              loanDeductionAmt,
                          ),
                        )}
                      </span>
                    </div>
                  </>
                )}

                <div className="flex justify-between border-t border-stone-200 pt-3 text-sm dark:border-slate-700">
                  <span className="font-medium text-stone-700 dark:text-slate-300">In-hand</span>
                  <span className="font-bold text-teal-700 dark:text-teal-400">
                    {money(inHand)}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirming(false)}
                  className={ghostBtn}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={confirmPayment}
                  className="cursor-pointer rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Confirm & Save"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Issue Loan / Advance modal */}
        {issueLoanOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70"
            onClick={(e) => {
              if (e.target === e.currentTarget && !submitting) {
                setIssueLoanOpen(false);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="issue-loan-title"
              className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-800">
                <div>
                  <h3
                    id="issue-loan-title"
                    className="text-base font-semibold text-stone-900 dark:text-slate-100"
                  >
                    Issue Loan / Advance
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                    Disburses advance to {employee?.empName || "employee"} and logs under Salary Advance expense.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !submitting && setIssueLoanOpen(false)}
                  className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={submitIssueLoan} noValidate className="mt-4 space-y-4">
                <Field
                  label="Loan / advance amount"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 5000"
                  value={issueLoanForm.amount}
                  onChange={(e) => {
                    setIssueLoanForm((f) => ({ ...f, amount: e.target.value }));
                    setIssueLoanErrors((errs) => ({ ...errs, amount: undefined }));
                  }}
                  error={issueLoanErrors.amount}
                  disabled={submitting}
                />

                <Field
                  label="Issued date"
                  type="date"
                  value={issueLoanForm.issuedDate}
                  onChange={(e) => {
                    setIssueLoanForm((f) => ({ ...f, issuedDate: e.target.value }));
                    setIssueLoanErrors((errs) => ({
                      ...errs,
                      issuedDate: undefined,
                    }));
                  }}
                  error={issueLoanErrors.issuedDate}
                  disabled={submitting}
                />

                <div>
                  <label
                    htmlFor="issue-loan-reason"
                    className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Reason
                    <span className="text-xs font-normal text-stone-400 dark:text-slate-500">
                      Optional
                    </span>
                  </label>
                  <textarea
                    id="issue-loan-reason"
                    rows={2}
                    value={issueLoanForm.reason}
                    onChange={(e) =>
                      setIssueLoanForm((f) => ({ ...f, reason: e.target.value }))
                    }
                    placeholder="e.g. Medical emergency / Festival advance"
                    disabled={submitting}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setIssueLoanOpen(false)}
                    className={ghostBtn}
                  >
                    Cancel
                  </button>
                  <PrimaryButton busy={submitting}>
                    {submitting ? "Issuing..." : "Issue Loan"}
                  </PrimaryButton>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Record Loan Repayment modal */}
        {repayModalLoan && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70"
            onClick={(e) => {
              if (e.target === e.currentTarget && !submitting) {
                setRepayModalLoan(null);
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="repay-loan-title"
              className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-slate-800">
                <div>
                  <h3
                    id="repay-loan-title"
                    className="text-base font-semibold text-stone-900 dark:text-slate-100"
                  >
                    Record Loan Repayment
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                    Remaining balance: {money(repayModalLoan.remainingAmount)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !submitting && setRepayModalLoan(null)}
                  className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={submitRepayment} noValidate className="mt-4 space-y-4">
                <Field
                  label="Repayment amount"
                  prefix="₹"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max={num(repayModalLoan.remainingAmount)}
                  step="0.01"
                  placeholder={`Max ${money(repayModalLoan.remainingAmount)}`}
                  value={repayForm.amount}
                  onChange={(e) => {
                    setRepayForm((f) => ({ ...f, amount: e.target.value }));
                    setRepayErrors((errs) => ({ ...errs, amount: undefined }));
                  }}
                  error={repayErrors.amount}
                  disabled={submitting}
                />

                <SelectField
                  label="Transaction type"
                  options={[
                    { value: "MANUAL_REPAYMENT", label: "Manual repayment" },
                    { value: "ADJUSTMENT", label: "Adjustment / write-off" },
                  ]}
                  value={repayForm.type}
                  onChange={(e) =>
                    setRepayForm((f) => ({ ...f, type: e.target.value }))
                  }
                  disabled={submitting}
                />

                <div>
                  <label
                    htmlFor="repay-note"
                    className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
                  >
                    Note
                    <span className="text-xs font-normal text-stone-400 dark:text-slate-500">
                      Optional
                    </span>
                  </label>
                  <textarea
                    id="repay-note"
                    rows={2}
                    value={repayForm.note}
                    onChange={(e) =>
                      setRepayForm((f) => ({ ...f, note: e.target.value }))
                    }
                    placeholder="e.g. Cash repayment received"
                    disabled={submitting}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setRepayModalLoan(null)}
                    className={ghostBtn}
                  >
                    Cancel
                  </button>
                  <PrimaryButton busy={submitting}>
                    {submitting ? "Saving..." : "Record Repayment"}
                  </PrimaryButton>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Loan Transaction Ledger modal */}
        {ledgerModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-black/70"
            onClick={() => setLedgerModalOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="loan-ledger-title"
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-slate-800">
                <div>
                  <h3
                    id="loan-ledger-title"
                    className="text-base font-semibold text-stone-900 dark:text-slate-100"
                  >
                    Loan Transaction Ledger
                  </h3>
                  {activeLoanDetails && !ledgerLoading && (
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                      Principal {money(activeLoanDetails.principalAmount)} · Remaining{" "}
                      {money(activeLoanDetails.remainingAmount)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLedgerModalOpen(false)}
                  className="cursor-pointer rounded-full p-1 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label="Close ledger"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="max-h-[70vh] overflow-auto p-5">
                {ledgerLoading ? (
                  <div className="space-y-2">
                    <div className="h-10 animate-pulse rounded bg-stone-100 dark:bg-slate-800" />
                    <div className="h-10 animate-pulse rounded bg-stone-100 dark:bg-slate-800" />
                  </div>
                ) : ledgerError ? (
                  <p className="text-sm text-rose-700 dark:text-rose-400">
                    {ledgerError}
                  </p>
                ) : !activeLoanDetails?.transactions?.length ? (
                  <p className="py-6 text-center text-sm text-stone-500 dark:text-slate-400">
                    No transactions recorded for this loan yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left text-xs">
                      <thead className="border-b border-stone-200 text-stone-500 dark:border-slate-800 dark:text-slate-400">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Date</th>
                          <th className="px-3 py-2 font-medium">Type</th>
                          <th className="px-3 py-2 text-right font-medium">
                            Amount
                          </th>
                          <th className="px-3 py-2 text-right font-medium">
                            Balance
                          </th>
                          <th className="py-2 pl-3 font-medium">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 tabular-nums dark:divide-slate-800">
                        {activeLoanDetails.transactions.map((tx) => {
                          const isDisbursement = tx.type === "DISBURSEMENT";
                          return (
                            <tr key={tx.id}>
                              <td className="py-2.5 pr-3 text-stone-600 dark:text-slate-300">
                                {fmtDate(tx.createdAt)}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                    isDisbursement
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                                  }`}
                                >
                                  {tx.type.replaceAll("_", " ")}
                                </span>
                                {tx.salaryLog && (
                                  <span className="ml-1.5 text-[11px] text-stone-500 dark:text-slate-400">
                                    ({getMonthName(tx.salaryLog.month)}{" "}
                                    {tx.salaryLog.fy})
                                  </span>
                                )}
                              </td>
                              <td
                                className={`px-3 py-2.5 text-right font-semibold ${
                                  isDisbursement
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-emerald-700 dark:text-emerald-400"
                                }`}
                              >
                                {isDisbursement ? "+" : "−"}
                                {money(tx.amount)}
                              </td>
                              <td className="px-3 py-2.5 text-right text-stone-600 dark:text-slate-300">
                                {money(tx.balanceBefore)} → {money(tx.balanceAfter)}
                              </td>
                              <td className="py-2.5 pl-3 text-stone-600 dark:text-slate-400">
                                {tx.note || "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
};

export default ManageSalary;
