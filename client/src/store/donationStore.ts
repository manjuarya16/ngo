import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  DonationStore,
  DonationPayload,
  DonationDropdowns,
} from "@/interface/donationInterface";
import { useStockStore } from "@/store/stockStore";

const emptyDropdowns: DonationDropdowns = {
  donation_type: [],
  source_acquisition: [],
  preferred_cause: [],
  donation_category: [],
  industry_sector: [],
  communication_preference: [],
  payment_mode: [],
  payment_status: [],
};

export const useDonationStore = create<DonationStore>((set, get) => ({
  donations: [],
  donationsTotal: 0,
  donationStats: null,
  donors: [],
  donorsTotal: 0,
  donorStats: null,
  donorNames: [],
  selectedDonation: null,
  dropdowns: emptyDropdowns,
  loading: false,
  dropdownsLoading: false,
  error: null,

  /* ─────────── DONATIONS ─────────── */

  getAllDonations: async () => {
    try {
      set({ loading: true, error: null });

      const response = await API.get("/donation");

      set({
        donations: response.data.data || [],
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "fetch", error);
    }
  },

  fetchDonationsPaginated: async (params: any) => {
    try {
      set({ loading: true, error: null });

      const response = await API.get("/donation/paginated", { params });

      set({
        donations: response.data.data || [],
        donationsTotal: response.data.total || 0,
        donationStats: response.data.stats || null,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "fetch", error);
    }
  },

  getDonationById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });

      const response = await API.get(`/donation/${id}`);

      set({
        selectedDonation: response.data.data,
        loading: false,
      });

      return response.data.data;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "fetch", error);
      throw error;
    }
  },

  addDonation: async (data: DonationPayload) => {
    try {
      set({ loading: true, error: null });

      const response = await API.post("/donation/add", data);

      await get().getAllDonations();

      set({ loading: false });

      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "add", error);
      return null;
    }
  },

  updateDonation: async (data: DonationPayload) => {
    try {
      set({ loading: true, error: null });

      const response = await API.put("/donation/update", data);

      await get().getAllDonations();

      set({ loading: false });

      return response.data.data?.id || null;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "update", error);
      return null;
    }
  },

  deleteDonation: async (id: number | string) => {
    try {
      set({ loading: true, error: null });

      await API.delete(`/donation/delete/${id}`);

      await get().getAllDonations();

      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation", "delete", error);
    }
  },

  /* ─────────── DONORS ─────────── */

  getAllDonors: async () => {
    try {
      set({ loading: true, error: null });

      const response = await API.get("/donation/donors");

      set({
        donors: response.data.data || [],
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donor", "fetch", error);
    }
  },

  fetchDonorsPaginated: async (params: any) => {
    try {
      set({ loading: true, error: null });

      const response = await API.get("/donation/donors/paginated", { params });

      set({
        donors: response.data.data || [],
        donorsTotal: response.data.total || 0,
        donorStats: response.data.stats || null,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donor", "fetch", error);
    }
  },

  fetchDonorNames: async () => {
    try {
      const response = await API.get("/donation/donors/names");
      set({ donorNames: response.data.data || [] });
    } catch (error) {
      console.error("Failed to fetch donor names", error);
    }
  },

  getDonorById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });

      const response = await API.get(`/donation/donor/${id}`);

      set({
        selectedDonation: response.data.data,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donor", "fetch", error);
      throw error;
    }
  },

  deleteDonor: async (id: number | string) => {
    try {
      set({ loading: true, error: null });

      await API.delete(`/donation/donor/${id}`);

      await get().getAllDonors();

      set({ loading: false });
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donor", "delete", error);
    }
  },

  /* ─────────── SAVE TAB ─────────── */

  saveTab: async (tabIndex, donorId, donationId, data) => {
    try {
      set({ loading: true, error: null });

      const response = await API.post("/donation/save-tab", {
        tabIndex,
        donorId,
        donationId,
        data,
      });

      set({ loading: false });

      if (!response.data.success) {
        const errMsg = response.data.details || response.data.message || "Failed to save tab";
        handleErrorResponse("Donation Tab", "save", new Error(errMsg));
        return null;
      }

      // Tab 5 = donation record saved, Tab 10 = payment transactions saved
      // Re-sync NGO fund AFTER payment transactions are in so amounts are correct
      if (Number(tabIndex) === 5 || Number(tabIndex) === 10) {
        void useStockStore.getState().fetchNgoFunds();
      }

      return response.data.data;
    } catch (error) {
      set({ error: (error as any).message, loading: false });
      handleErrorResponse("Donation Tab", "save", error);
      return null;
    }
  },

  getNextDonorCode: async () => {
    try {
      const response = await API.get("/donation/donors/next-code");
      return response.data.data || "DON-01";
    } catch {
      return "DON-01";
    }
  },

  /* ─────────── DROPDOWNS ─────────── */

  fetchAllDropdowns: async () => {
    try {
      set({ dropdownsLoading: true });

      const response = await API.get("/donation/dropdowns/all");

      set({
        dropdowns: response.data.data || emptyDropdowns,
        dropdownsLoading: false,
      });
    } catch (error) {
      handleErrorResponse("Donation Dropdowns", "fetch", error);
    } finally {
      set({ dropdownsLoading: false });
    }
  },

  /* ─────────── RESET ─────────── */

  resetSelectedDonation: () => {
    set({ selectedDonation: null });
  },
}));
