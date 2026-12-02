import employeeStore from "@/zustand/Store/employeeStore";
import  { useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const LIST_ROUTE = "/dashboard/employee-list";
const MANAGE_EMPLOYEE_ROUTE = "/dashboard/manage-employee";


const EMPTY_FORM = {
    empName: "",
    empPhone: "",
    empEmail: "",
    esiNo: "",
    empAddress: "",
    status: "ACTIVE",
};

/* ---------- helpers ---------- */

const initials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("") || "?";

// Keeps digits and a leading +, so "98765 43210" and "98765-43210" both work.
const cleanPhone = (v) => v.trim().replace(/(?!^\+)\D/g, "");

const validate = (form) => {
  const errors = {};

  // Full name
  const name = form.empName.trim();

  if (!name) {
    errors.empName = "Full name is required.";
  } else if (name.length < 2 || name.length > 60) {
    errors.empName = "Name must be between 2 and 60 characters.";
  } else if (!/^[a-zA-Z\s.'-]+$/.test(name)) {
    errors.empName = "Please enter a valid name.";
  }

  // Phone
  const digits = cleanPhone(form.empPhone).replace("+", "");

  const normalizedPhone =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;

  if (!digits) {
    errors.empPhone = "Phone number is required.";
  } else if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    errors.empPhone = "Enter a valid 10-digit Indian mobile number.";
  }

  // Email
  const email = form.empEmail.trim();

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.empEmail = "Enter a valid email address.";
  }

  // Address
  if (form.empAddress.trim().length > 250) {
    errors.empAddress = "Address cannot exceed 250 characters.";
  }

  return errors;
};

const apiMessage = (err, fallback) => err?.response?.data?.message || fallback;

/* ---------- small pieces ---------- */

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
    alert:
        "M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 001.7 3h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
};

const inputBase =
    "w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500";

function Field({
    label,
    name,
    required,
    optional,
    error,
    hint,
    as = "input",
    className = "",
    ...props
}) {
    const uid = useId();
    const id = `emp-${name}`;
    const descId = `${uid}-desc`;
    const Control = as;

    return (
        <div className={className}>
            <label
                htmlFor={id}
                className="mb-1 flex items-baseline justify-between text-sm font-medium text-stone-800 dark:text-slate-200"
            >
                <span>
                    {label}
                    {required && <span className="ml-0.5 text-rose-600 dark:text-rose-400">*</span>}
                </span>
                {optional && (
                    <span className="text-xs font-normal text-stone-400 dark:text-slate-500">Optional</span>
                )}
            </label>
            <Control
                id={id}
                name={name}
                aria-invalid={Boolean(error)}
                aria-describedby={error || hint ? descId : undefined}
                className={`${inputBase} ${error ? "border-rose-400 dark:border-rose-500" : "border-stone-300 dark:border-slate-700"}`}
                {...props}
            />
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


function Spinner() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4 animate-spin"
            aria-hidden="true"
        >
            <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="3"
                opacity="0.25"
            />
            <path
                d="M21 12a9 9 0 00-9-9"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
            />
        </svg>
    );
}

/* ---------- main ---------- */

const RegisterEmployee = () => {
    const navigate = useNavigate();
    const registerEmployee = employeeStore((s) => s.registerEmployee);

    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(null); // "list" | "salary" | null

    const setField = (e) => {
      const { name, value } = e.target;

      const updatedValue =
        name === "empPhone" || name === "esiNo"
          ? value.replace(/\D/g, "").slice(0, 10)
          : value;

      setForm((prev) => ({
        ...prev,
        [name]: updatedValue,
      }));

      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));

      setFormError("");
    };
    const submit = async (after = "list") => {
      const found = validate(form);

      setErrors(found);
      setFormError("");

      const firstInvalid = Object.keys(found)[0];

      if (firstInvalid) {
        document.getElementById(`emp-${firstInvalid}`)?.focus();
        return;
      }

      setSubmitting(after);

      try {
        const res = await registerEmployee({
          empName: form.empName.trim(),
          empPhone: cleanPhone(form.empPhone),
          empEmail: form.empEmail.trim() || undefined,
          esiNo: form.esiNo.trim() || undefined,
          empAddress: form.empAddress.trim() || undefined,
          status: form.status,
        });

        if (after === "salary") {
          const created = res?.data ?? res?.employee ?? res;

          if (created?.id) {
            navigate(`${MANAGE_EMPLOYEE_ROUTE}/${created.id}`, {
              state: {
                employeeId: created.id,
                employee: created,
              },
            });

            return;
          }
        }

        navigate(LIST_ROUTE);
      } catch (err) {
        setFormError(
          apiMessage(err, "Couldn't register the employee. Please try again."),
        );
      } finally {
        setSubmitting(null);
      }
    };

    const busy = submitting !== null;


    return (
      <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">
        <Link
          to={LIST_ROUTE}
          className="mb-4 inline-flex items-center gap-1 rounded-md text-sm text-stone-600 hover:text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <Icon d={ICONS.back} />
          Employee list
        </Link>

        <div className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight text-stone-900 dark:text-slate-100">
            Register employee
          </h1>
          <p className="mt-0.5 text-sm text-stone-500 dark:text-slate-400">
            Add a new employee. You can set their base pay once they're
            registered.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <Icon d={ICONS.alert} className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">{formError}</p>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit("list");
            }}
            className="overflow-hidden rounded-xl border border-stone-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-6 p-5 sm:p-6">
              <section aria-labelledby="sec-details">
                <h2
                  id="sec-details"
                  className="mb-3 text-sm font-semibold text-stone-900 dark:text-slate-100"
                >
                  Employee details
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    className="sm:col-span-2"
                    label="Full name"
                    name="empName"
                    required
                    autoComplete="off"
                    placeholder="e.g. Ramesh Das"
                    value={form.empName}
                    onChange={setField}
                    error={errors.empName}
                  />

                  <Field
                    label="Phone number"
                    name="empPhone"
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    placeholder="98765 43210"
                    value={form.empPhone}
                    onChange={setField}
                    error={errors.empPhone}
                    hint="Must be unique. Two employees can't share a number."
                  />

                  <Field
                    label="Email"
                    name="empEmail"
                    optional
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    placeholder="name@example.com"
                    value={form.empEmail}
                    onChange={setField}
                    error={errors.empEmail}
                  />

                  <Field
                    className="sm:col-span-2"
                    label="ESI No"
                    name="esiNo"
                    optional
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="off"
                    placeholder="Enter 10-digit ESI number"
                    value={form.esiNo}
                    onChange={setField}
                    error={errors.esiNo}
                    hint="Employee's 10-digit ESIC insurance number, if applicable."
                  />

                  <Field
                    as="textarea"
                    rows={3}
                    className="sm:col-span-2"
                    label="Address"
                    name="empAddress"
                    optional
                    placeholder="House / street, area, city, PIN"
                    value={form.empAddress}
                    onChange={setField}
                    error={errors.empAddress}
                  />
                </div>
              </section>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-200 bg-stone-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-800/70 sm:px-6">
              <Link
                to={LIST_ROUTE}
                className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Cancel
              </Link>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                {submitting === "list" && <Spinner />}

                {submitting === "list" ? "Registering…" : "Register employee"}
              </button>
            </div>
          </form>

          {/* Live preview */}
          <aside
            aria-label="Employee preview"
            className="hidden h-fit rounded-xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6 lg:block"
          >
            <h2 className="text-sm font-medium text-stone-800 dark:text-slate-200">Preview</h2>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
                {initials(form.empName)}
              </div>
              <div className="min-w-0">
                <p
                  className={`truncate text-sm font-medium ${
                    form.empName.trim() ? "text-stone-900 dark:text-slate-100" : "text-stone-400 dark:text-slate-500"
                  }`}
                >
                  {form.empName.trim() || "Employee name"}
                </p>
                <p className="truncate text-xs text-stone-500 dark:text-slate-400">
                  {form.empEmail.trim() || "No email"}
                </p>
              </div>
            </div>
            <dl className="mt-4 space-y-3 border-t border-stone-200 pt-4 text-sm dark:border-slate-800">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-stone-500 dark:text-slate-400">Phone</dt>
                <dd className="tabular-nums text-stone-800 dark:text-slate-200">
                  {form.empPhone.trim() || "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-stone-500 dark:text-slate-400">ESI No</dt>
                <dd className="tabular-nums text-stone-800 dark:text-slate-200">
                  {form.esiNo.trim() || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 dark:text-slate-400">Address</dt>
                <dd className="mt-1 whitespace-pre-line text-stone-800 dark:text-slate-200">
                  {form.empAddress.trim() || "—"}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    );
};

export default RegisterEmployee;
