import { create } from "zustand";
import api from "../axios";

const getAdminId = () => {
  try {
    return JSON.parse(localStorage.getItem("auth-storage") || "{}")
      ?.state?.user?.admin_id;
  } catch {
    return undefined;
  }
};

const getClosingEntryStorageKey = (suffix) => {
  const adminId = getAdminId();
  return `closing-entry-${suffix}:${adminId || "unknown"}`;
};

const storedClosingEntryCount = Number(
  localStorage.getItem(getClosingEntryStorageKey("count")) || 0
);

const inventoryStore = create((set) => ({ 
  inventoryLists: [],
  inventoryData: null,
  inventoryMeta: null,
  loading: false,
  closingEntryNotify: null,
  closingEntryPendingCount: storedClosingEntryCount,
  closingEntryRead:
    localStorage.getItem(getClosingEntryStorageKey("read")) === "true",

  getInventoryClosingEntryNotify: async () => {
    try {
      const res = await api.get("/admin/getInvClosEntryNotify", {
        withAuth: true,
      });
      const data = res.data;
      const pendingCount = Number(data?.pendingCount) || 0;

      set((state) => {
        const storedCount = Number(
          localStorage.getItem(getClosingEntryStorageKey("count")) || 0
        );
        const hasNewPendingEntries = pendingCount > 0 && pendingCount > storedCount;
        const storedRead =
          localStorage.getItem(getClosingEntryStorageKey("read")) === "true";
        const nextRead =
          pendingCount === 0
            ? false
            : hasNewPendingEntries
              ? false
              : storedRead;

        localStorage.setItem(
          getClosingEntryStorageKey("count"),
          String(pendingCount)
        );
        if (nextRead) {
          localStorage.setItem(getClosingEntryStorageKey("read"), "true");
        } else {
          localStorage.removeItem(getClosingEntryStorageKey("read"));
        }

        return {
          closingEntryNotify: data,
          closingEntryPendingCount: pendingCount,
          closingEntryRead: nextRead,
        };
      });

      return data;
    } catch (error) {
      throw error;
    }
  },

  markClosingEntryRead: () => {
    localStorage.setItem(getClosingEntryStorageKey("read"), "true");
    set({ closingEntryRead: true });
  },
  resetClosingEntryRead: () => {
    localStorage.removeItem(getClosingEntryStorageKey("read"));
    set({ closingEntryRead: false });
  },

  getInventoryListing: async (params = {}) => {
    try {
      set({ loading: true });

      const res = await api.get("/admin/getMilkInventoryListing", {
        params,
        withAuth: true,
      });

      set({
        inventoryLists: res.data?.data?.list || [],
        inventoryMeta: {
          total: res.data?.data?.pagination?.totalCount || 0,
          summary: res.data?.data?.summary || {},
          totalPages: Math.ceil(
            (res.data?.data?.pagination?.totalCount || 0) /
              (params.limit || 10),
          ),
          page: params.page || 1,
        },
        loading: false,
      });

      return res.data;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  getMilkInventoryById: async (id) => {
    try {
      set({ loading: true });

      const res = await api.get("/admin/getMilkInventoryById", {
        params: { id },
        withAuth: true,
      });

      const data = res.data?.inventory;

      set({
        inventoryData: data,
        loading: false,
      });

      return data;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  // POST: /admin/createInvOpeningEntry
  createOpeningInventory: async (payload) => {
    try {
      const res = await api.post("/admin/createInvOpeningEntry", payload, {
        withAuth: true,
      });

      return res.data;
    } catch (error) {
      throw error;
    }
  },

  // PUT: /admin/updateInvClosingEntry
  updateInventoryClosingEntry: async (id, payload) => {
    try {
      const requestBody = payload.id ? payload : { id, ...payload };

      const res = await api.post("/admin/updateMilkClosingEntry", requestBody, {
        withAuth: true,
      });

      return res.data;
    } catch (error) {
      throw error;
    }
  },

  clearInventoryData: () => {
    set({
      inventoryData: null,
    });
  },
}));

export default inventoryStore;
