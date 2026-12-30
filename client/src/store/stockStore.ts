import { create } from "zustand";
import API from "@/config";
import type {
  PendingDonationItem,
  StockIn,
  StockInBatch,
  StockItemDetail,
  StockDonor,
  StockItemPayload,
  StockOut,
  StockStore,
  DonationFundOption,
} from "@/interface/stockInterface";
import { handleErrorResponse } from "@/utils/swalAlert";

const normalizeStockStatus = (status?: string | null) => {
  if (!status) return "Active";
  if (status === "A" || status.toLowerCase() === "active") return "Active";
  return "Inactive";
};

const normalizeStockItems = (items: any[]) =>
  items.map((item) => ({
    ...item,
    status: normalizeStockStatus(item.status),
  }));

export const useStockStore = create<StockStore>((set) => ({
  items: [],
  paginatedItems: [],
  itemsTotal: 0,
  itemsTotalStockQty: 0,
  stockIn: [],
  stockInTotal: 0,
  stockOut: [],
  stockOutTotal: 0,
  ledger: [],
  summary: null,
  loading: false,
  error: null,
  pendingDonationItems: [],
  stockDonors: [],
  donorHistory: [],
  benefitCategories: [],
  benefitItems: [],
  donationFunds: [],
  ngoFunds: null,

  fetchBenefitCategories: async () => {
    try {
      const response = await API.get("/stock/master-categories");
      set({ benefitCategories: response.data.data || [] });
    } catch (error) {
      handleErrorResponse("Benefit Categories", "fetch", error);
    }
  },

  fetchBenefitItems: async (categoryId: number | string) => {
    try {
      const response = await API.get(
        `/stock/master-items?category_id=${categoryId}`,
      );
      set({ benefitItems: response.data.data || [] });
    } catch (error) {
      handleErrorResponse("Benefit Items", "fetch", error);
    }
  },

  getItemsPaginated: async (page, limit, search, categoryId, itemType) => {
    try {
      set({ loading: true, error: null });
      let url = `/stock/items/paginated?page=${page}&limit=${limit}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      if (categoryId && categoryId !== "All")
        url += `&category_id=${categoryId}`;
      if (itemType && itemType !== "All")
        url += `&item_type=${encodeURIComponent(itemType)}`;

      const response = await API.get(url);
      set({
        paginatedItems: response.data.data || [],
        itemsTotal: response.data.total || 0,
        itemsTotalStockQty: response.data.totalStockQty !== undefined ? response.data.totalStockQty : 0,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Items Paginated", "fetch", error);
    }
  },

  getItems: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock/items");
      set({
        items: normalizeStockItems(response.data.data || []),
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Items", "fetch", error);
    }
  },

  getItemById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/stock/items/${id}`);
      set({ loading: false });
      return response.data.data || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Item", "fetch", error);
      return null;
    }
  },

  getItemDetail: async (
    id: number | string,
  ): Promise<StockItemDetail | null> => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/stock/items/${id}/detail`);
      set({ loading: false });
      return response.data.data || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Item Detail", "fetch", error);
      return null;
    }
  },

  addItem: async (data: StockItemPayload) => {
    try {
      set({ loading: true, error: null });
      const response = await API.post("/stock/items/add", data);
      await useStockStore.getState().getItems();
      await useStockStore.getState().getSummary();
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Item", "add", error);
      return null;
    }
  },

  updateItem: async (data: StockItemPayload) => {
    try {
      set({ loading: true, error: null });
      const response = await API.put("/stock/items/update", data);
      await useStockStore.getState().getItems();
      await useStockStore.getState().getSummary();
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Item", "update", error);
      return null;
    }
  },

  deleteItem: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/stock/items/delete/${id}`);
      await useStockStore.getState().getItems();
      await useStockStore.getState().getSummary();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Item", "delete", error);
    }
  },

  getStockIn: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock/in");
      set({ stockIn: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Incoming Stock", "fetch", error);
    }
  },

  getStockInPaginated: async (page, limit, search) => {
    try {
      set({ loading: true, error: null });
      let url = `/stock/in/paginated?page=${page}&limit=${limit}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const response = await API.get(url);
      set({
        stockIn: response.data.data || [],
        stockInTotal: response.data.total || 0,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Incoming Stock Paginated", "fetch", error);
    }
  },

  addStockIn: async (data: StockIn) => {
    try {
      set({ loading: true, error: null });
      const response = await API.post("/stock/in/add", data);
      const state = useStockStore.getState();
      await state.getItems();
      await state.getStockIn();
      await state.getLedger();
      await state.getSummary();
      await state.fetchNgoFunds();
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Incoming Stock", "add", error);
      return null;
    }
  },

  getStockOut: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock/out");
      set({ stockOut: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Issued Stock", "fetch", error);
    }
  },

  getStockOutPaginated: async (page, limit, search) => {
    try {
      set({ loading: true, error: null });
      let url = `/stock/out/paginated?page=${page}&limit=${limit}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const response = await API.get(url);
      set({
        stockOut: response.data.data || [],
        stockOutTotal: response.data.total || 0,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Outgoing Stock Paginated", "fetch", error);
    }
  },

  addStockOut: async (data: StockOut) => {
    try {
      set({ loading: true, error: null });
      const response = await API.post("/stock/out/add", data);
      const state = useStockStore.getState();
      await Promise.all([
        state.getItems(),
        state.getStockOut(),
        state.getLedger(),
        state.getSummary(),
      ]);
      set({ loading: false });
      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      throw error;
    }
  },

  updateStockOut: async (id: number | string, data: Partial<StockOut>) => {
    try {
      set({ loading: true, error: null });
      await API.put(`/stock/out/update/${id}`, { id, ...data });
      set({ loading: false });
      return true;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      throw error;
    }
  },

  deleteStockOut: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/stock/out/delete/${id}`);
      const state = useStockStore.getState();
      await state.getItems();
      await state.getStockOut();
      await state.getLedger();
      await state.getSummary();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Issued Stock", "delete", error);
    }
  },

  getLedger: async (itemId?: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock/ledger", {
        params: itemId ? { item_id: itemId } : {},
      });
      set({ ledger: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Ledger", "fetch", error);
    }
  },

  getSummary: async () => {
    try {
      const response = await API.get("/stock/summary");
      set({ summary: response.data.data || null });
    } catch (error) {
      set({ summary: null });
    }
  },

  fetchPendingDonationItems: async () => {
    try {
      const response = await API.get("/stock/donation-items-pending");
      set({
        pendingDonationItems:
          (response.data.data as PendingDonationItem[] | undefined) || [],
      });
    } catch (error) {
      set({ pendingDonationItems: [] });
      handleErrorResponse("Pending Donation Items", "fetch", error);
    }
  },

  addStockInBatch: async (data: StockInBatch) => {
    try {
      set({ loading: true, error: null });
      await API.post("/stock/in/add-batch", data);
      const state = useStockStore.getState();
      await state.getItems();
      await state.getStockIn();
      await state.getLedger();
      await state.getSummary();
      await state.fetchNgoFunds();
      set({ loading: false });
      return true;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Incoming Stock", "add", error);
      return false;
    }
  },

  fetchStockDonors: async () => {
    try {
      const response = await API.get("/stock/donors");
      set({ stockDonors: response.data.data || [] });
    } catch (error) {
      set({ stockDonors: [] });
      handleErrorResponse("Stock Donors", "fetch", error);
    }
  },

  fetchDonorHistory: async (donorName: string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock/donors/history", {
        params: { donor_name: donorName },
      });
      set({ donorHistory: response.data.data || [], loading: false });
    } catch (error) {
      set({ donorHistory: [], loading: false });
      handleErrorResponse("Donor History", "fetch", error);
    }
  },

  fetchDonationFunds: async () => {
    try {
      const response = await API.get("/stock/donation-funds");
      set({ donationFunds: response.data.data || [] });
    } catch (error) {
      set({ donationFunds: [] });
      handleErrorResponse("Donation Funds", "fetch", error);
    }
  },

  fetchNgoFunds: async () => {
    try {
      const response = await API.get("/stock/funds");
      set({ ngoFunds: response.data.data || null });
    } catch (error) {
      set({ ngoFunds: null });
      handleErrorResponse("NGO Funds", "fetch", error);
    }
  },

  addNgoFundTransaction: async (data) => {
    try {
      set({ loading: true });
      await API.post("/stock/funds/transaction", data);
      const state = useStockStore.getState();
      await state.fetchNgoFunds();
      await state.fetchDonationFunds(); // Update donation balance options in forms
      set({ loading: false });
      return true;
    } catch (error) {
      set({ loading: false });
      handleErrorResponse("Fund Transaction", "add", error);
      return false;
    }
  },
}));
