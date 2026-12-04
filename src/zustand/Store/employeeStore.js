import { create } from "zustand";
import api from "../axios";

const DEFAULT_FILTERS = () => ({
  search: "",
  month: "",
  year: new Date().getFullYear(),
  salaryDate: "",
  employeeId: "",
});

const employeeStore = create((set, get) => ({
  employees: [],
  employeeMeta: null,

  // Per-employee payment history (employeeSalaryLog)
  salaryRecords: [],
  salaryPagination: null,
  salarySummary: null,
  salaryEmployee: null,

  // Per-employee salary package + increment history (employeeSalary)
  employeeDetails: null,
  incrementLogs: [],
  incrementPagination: null,
  currentPackage: null, // { basePay, pTax, esiNo, employeeEsi, employerEsi, finalPay, lastUpdated }
  currentBasePay: null,

  // Per-employee loans / advances
  employeeLoans: [],
  loanPagination: null,
  loanSummary: null,
  activeLoanDetails: null,
  loanLoading: false,

  // All-employee payment log listing
  salaryLogs: [],
  salaryLogPagination: null,
  salaryLogSummary: null,
  salaryFilters: DEFAULT_FILTERS(),

  hasSalary: false,
  hasAnyIncrement: false,
  hasAnySalaryPaid: false,
  canEditPackage: false,

  loading: false,
  error: null,

  registerEmployee: async (employeeData) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post("/admin/registerEmployee", employeeData, {
        withAuth: true,
      });

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to register employee",
      });
      throw error;
    }
  },

  // Update employee basic details (employeeId, empName, empPhone, empEmail, empAddress, esiNo)
  updateEmployeeInfo: async (payload) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post("/admin/updateEmployeeInfo", payload, {
        withAuth: true,
      });

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message || "Failed to update employee info",
      });
      throw error;
    }
  },

  // Get paginated employee list
  getEmployeeList: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const response = await api.get("/admin/getEmployeeList", {
        params,
        withAuth: true,
      });

      set({
        employees: response.data.data || [],
        employeeMeta: response.data.meta || null,
        loading: false,
      });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to fetch employees",
      });
      throw error;
    }
  },

  // Record a salary payment (addSalaryPaymentLog)
  addEmployeeSalary: async (salaryData) => {
    set({ loading: true, error: null });
    console.log("herere");
    try {
      const response = await api.post(
        "/admin/addSalaryPaymentLog",
        salaryData,
        { withAuth: true },
      );

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message || "Failed to record salary payment",
      });
      throw error;
    }
  },

  // First-time salary package for an employee (addOrUpdateEmployeeSalaryInfo)
  addOrUpdateEmployeeSalaryInfo: async (salaryInfo) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post(
        "/admin/addOrUpdateEmployeeSalaryInfo",
        salaryInfo,
        {
          withAuth: true,
        },
      );

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to save salary package",
      });
      throw error;
    }
  },

  // NEW: revise an existing package and log the increment (addSalaryIncrementLog)
  addSalaryIncrementLog: async (payload) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post("/admin/addSalaryIncrementLog", payload, {
        withAuth: true,
      });

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message || "Failed to save salary increment",
      });
      throw error;
    }
  },

  // Update filters and refetch page 1 (all-employee listing)
  setSalaryFilters: (newFilters) => {
    set((state) => ({
      salaryFilters: { ...state.salaryFilters, ...newFilters },
    }));
    get().getSalaryPaymentLogs(1);
  },

  resetSalaryFilters: () => {
    set({ salaryFilters: DEFAULT_FILTERS() });
    get().getSalaryPaymentLogs(1);
  },

  // All-employee payment logs (page based)
  getSalaryPaymentLogs: async (page = 1, limit = 10) => {
    set({ loading: true, error: null });

    const { salaryFilters } = get();

    try {
      const response = await api.get("/admin/getSalaryPaymentLogs", {
        params: { page, limit, ...salaryFilters },
        withAuth: true,
      });

      const { data, pagination, summary } = response.data;

      set({
        salaryLogs: data || [],
        salaryLogPagination: pagination || null,
        salaryLogSummary: summary || null,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Failed to fetch salary logs",
      });
    }
  },

  // One employee's payment history. Page based: pass { page, limit, fy, startDate, endDate }.
  // Uses the same controller as getSalaryPaymentLogs (employeeId switches it to single-employee mode).
  getSalaryPaymentLogsById: async (employeeId, params = {}, append = false) => {
    set({ loading: true, error: null });

    try {
      const response = await api.get("/admin/getSalaryPaymentLogs", {
        params: { employeeId, ...params },
        withAuth: true,
      });

      const newRecords = response.data.data || [];

      set((state) => ({
        salaryRecords: append
          ? [...state.salaryRecords, ...newRecords]
          : newRecords,
        salaryPagination: response.data.pagination || null,
        salarySummary: response.data.summary || null,
        salaryEmployee: response.data.employee || state.salaryEmployee,
        loading: false,
      }));

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message ||
          "Failed to fetch employee salary records",
      });
      throw error;
    }
  },

  // Full employee details including salary, employeeDocs, and paidSalaries
  getEmployeeDetailsById: async (employeeId) => {
    const response = await api.get("/admin/getEmployeeDetailsById", {
      params: { employeeId },
      withAuth: true,
    });

    const empDetails = response.data?.empDetails || response.data?.data || null;
    const salary = empDetails?.salary || null;
    const increments = Array.isArray(salary?.increments)
      ? salary.increments
      : [];
    const paidSalaries = Array.isArray(empDetails?.paidSalaries)
      ? empDetails.paidSalaries
      : [];

    const hasSalary = Boolean(salary && Number(salary.basePay) > 0);
    const hasAnyIncrement = increments.length > 0;
    const hasAnySalaryPaid = paidSalaries.length > 0;
    const canEditPackage =
      empDetails?.canEditPackage ??
      salary?.canEditPackage ??
      (hasSalary && !hasAnyIncrement && !hasAnySalaryPaid);

    set({
      employeeDetails: empDetails,
      currentPackage: salary,
      currentBasePay: salary?.basePay ?? 0,
      salaryEditEligibility: {
        hasSalary,
        hasAnyIncrement,
        hasAnySalaryPaid,
        canEditPackage,
      },
    });

    return empDetails;
  },

  // Upload employee documents (multipart/form-data)
  uploadEmployeeDocs: async (formData) => {
    set({ loading: true, error: null });

    try {
      const response = await api.post("/admin/uploadEmployeeDocs", formData, {
        withAuth: true,
      });

      set({ loading: false });

      return response.data;
    } catch (error) {
      set({
        loading: false,
        error:
          error.response?.data?.message ||
          "Failed to upload employee document",
      });
      throw error;
    }
  },

  // Salary package + increment history (cursor = ISO date of the last entry)
  getSalaryIncrementLogsById: async (
    employeeId,
    params = {},
    append = false,
  ) => {
    const response = await api.get("/admin/getSalaryIncrementLogsById", {
      params: { employeeId, ...params },
      withAuth: true,
    });

    const rawData = response.data?.data;
    const newLogs = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.increments)
        ? rawData.increments
        : [];

    set((state) => ({
      incrementLogs: append ? [...state.incrementLogs, ...newLogs] : newLogs,
      incrementPagination: response.data?.pagination || null,
    }));

    return response.data;
  },

  // Reset when switching employees
  clearSalaryRecords: () =>
    set({
      salaryRecords: [],
      salaryPagination: null,
      salarySummary: null,
      salaryEmployee: null,
    }),

  clearIncrementLogs: () =>
    set({
      employeeDetails: null,
      incrementLogs: [],
      incrementPagination: null,
      currentPackage: null,
      currentBasePay: null,
      salaryEditEligibility: null,
    }),

  // Issue an advance / loan to an employee
  issueEmployeeLoan: async (payload) => {
    set({ loanLoading: true, error: null });
    try {
      const response = await api.post("/admin/issueEmployeeLoan", payload, {
        withAuth: true,
      });
      set({ loanLoading: false });
      return response.data;
    } catch (error) {
      set({
        loanLoading: false,
        error:
          error.response?.data?.message ||
          "Failed to issue employee loan/advance",
      });
      throw error;
    }
  },

  // Get paginated loans for an employee (or all employees)
  getEmployeeLoans: async (params = {}) => {
    set({ loanLoading: true, error: null });
    try {
      const response = await api.get("/admin/getEmployeeLoans", {
        params,
        withAuth: true,
      });
      set({
        employeeLoans: response.data?.data || [],
        loanPagination: response.data?.pagination || null,
        loanSummary: response.data?.summary || null,
        loanLoading: false,
      });
      return response.data;
    } catch (error) {
      set({
        loanLoading: false,
        error:
          error.response?.data?.message || "Failed to fetch employee loans",
      });
      throw error;
    }
  },

  // Get single loan with full transaction history
  getEmployeeLoanById: async (loanId) => {
    set({ loanLoading: true, error: null });
    try {
      const response = await api.get("/admin/getEmployeeLoanById", {
        params: { loanId },
        withAuth: true,
      });
      set({
        activeLoanDetails: response.data?.loan || null,
        loanLoading: false,
      });
      return response.data?.loan || null;
    } catch (error) {
      set({
        loanLoading: false,
        error:
          error.response?.data?.message || "Failed to fetch loan details",
      });
      throw error;
    }
  },

  // Record a manual repayment or adjustment against an active loan
  recordLoanRepayment: async (payload) => {
    set({ loanLoading: true, error: null });
    try {
      const response = await api.post("/admin/recordLoanRepayment", payload, {
        withAuth: true,
      });
      set({ loanLoading: false });
      return response.data;
    } catch (error) {
      set({
        loanLoading: false,
        error:
          error.response?.data?.message || "Failed to record loan repayment",
      });
      throw error;
    }
  },

  clearEmployeeLoans: () =>
    set({
      employeeLoans: [],
      loanPagination: null,
      loanSummary: null,
      activeLoanDetails: null,
    }),

  clearError: () => set({ error: null }),
}));

export default employeeStore;
