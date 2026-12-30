import { create } from "zustand";
import { API } from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  DonationMaster,
  DonationMasterPayload,
  AddCategoryTypeBody,
  SaveDonationCategoryPayload,
  UpdateDonationCategoryPayload,
  DonationMasterStore,
} from "@/interface/donationMasterInterface";

export const useDonationMasterStore = create<DonationMasterStore>((set) => ({
  masters: [],
  categories: [],
  items: [],
  subItems: [],
  selectedMaster: null,
  loading: false,
  error: null,

  getAllMasters: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/donationmaster");
      set({ masters: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "fetch", error);
    }
  },

  getMasterById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/donationmaster/${id}`);
      set({ selectedMaster: response.data.data, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "fetch", error);
    }
  },

  getCategories: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/donationmaster/categories");
      set({ categories: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Categories", "fetch", error);
    }
  },

  getItemsByCategory: async (categoryId: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/donationmaster/values/${categoryId}`);
      set({ items: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Items", "fetch", error);
    }
  },

  getSubItemsByParent: async (parentId: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/donationmaster/values/${parentId}`);
      set({ subItems: response.data.data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Sub Items", "fetch", error);
    }
  },

  addMaster: async (data: DonationMasterPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/donationmaster/add", data);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "add", error);
    }
  },

  createCategoryType: async (data: AddCategoryTypeBody) => {
    try {
      set({ loading: true, error: null });
      await API.post("/donationmaster/add-category-type", data);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "add", error);
    }
  },

  updateMaster: async (data: DonationMasterPayload) => {
    try {
      set({ loading: true, error: null });
      await API.put("/donationmaster/update", data);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false, selectedMaster: null });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "update", error);
    }
  },

  deleteMaster: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/donationmaster/delete/${id}`);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Master", "delete", error);
    }
  },

  createCategory: async (data: SaveDonationCategoryPayload) => {
    try {
      set({ loading: true, error: null });
      await API.post("/donationmaster/category/add", data);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Category", "add", error);
    }
  },

  updateCategory: async (data: UpdateDonationCategoryPayload) => {
    try {
      set({ loading: true, error: null });
      await API.put("/donationmaster/category/update", data);
      await useDonationMasterStore.getState().getAllMasters();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
      handleErrorResponse("Donation Category", "update", error);
    }
  },

  resetSelectedMaster: () => set({ selectedMaster: null }),

  setLoading: (loading: boolean) => set({ loading }),
}));
