import { create } from "zustand";
import { API } from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import { useStockStore } from "@/store/stockStore";
import type {
  StockMaster,
  StockMasterStore,
  StockMasterPayload,
  StockCategoryTypePayload,
} from "@/interface/stockMasterInterface";

export const useStockMasterStore = create<StockMasterStore>((set) => ({
  masters: [],
  categories: [],
  items: [],
  selectedMaster: null,
  loading: false,
  error: null,

  getAllMasters: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock-master");
      set({
        masters: response.data.data || [],
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "fetch", error);
    }
  },

  getMasterById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/stock-master/${id}`);
      set({
        selectedMaster: response.data.data,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "fetch", error);
    }
  },

  getCategories: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/stock-master/categories");
      set({
        categories: response.data.data || [],
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Categories", "fetch", error);
    }
  },

  getItemsByCategory: async (categoryId: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/stock-master/values/${categoryId}`);
      set({
        items: response.data.data || [],
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Items", "fetch", error);
    }
  },

  createCategoryType: async (data: StockCategoryTypePayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/stock-master/add-category-type", data);
      const state = useStockMasterStore.getState();
      await state.getAllMasters();
      useStockStore.getState().getItems().catch(() => {});
      useStockStore.getState().fetchBenefitCategories().catch(() => {});
      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "add", error);
    }
  },

  addMaster: async (data: StockMasterPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/stock-master/add", data);
      const state = useStockMasterStore.getState();
      await state.getAllMasters();
      useStockStore.getState().getItems().catch(() => {});
      useStockStore.getState().fetchBenefitCategories().catch(() => {});
      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "add", error);
    }
  },

  updateMaster: async (data: StockMasterPayload) => {
    try {
      set({ loading: true, error: null });
      await API.put("/stock-master/update", data);
      const state = useStockMasterStore.getState();
      await state.getAllMasters();
      useStockStore.getState().getItems().catch(() => {});
      useStockStore.getState().fetchBenefitCategories().catch(() => {});
      set({ loading: false, selectedMaster: null });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "update", error);
    }
  },

  deleteMaster: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/stock-master/delete/${id}`);
      const state = useStockMasterStore.getState();
      await state.getAllMasters();
      useStockStore.getState().getItems().catch(() => {});
      useStockStore.getState().fetchBenefitCategories().catch(() => {});
      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Stock Master", "delete", error);
    }
  },

  resetSelectedMaster: () => {
    set({ selectedMaster: null });
  },

  setLoading: (loading: boolean) => {
    set({ loading });
  },
}));
