import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type { DonationsDashboardStore } from "@/interface/dashboardInterface";

export const useDonationsDashboardStore = create<DonationsDashboardStore>((set) => ({
  data: null,
  loading: false,
  error: null,

  getDonationsDashboard: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/dashboard/donations");
      set({ data: response.data.data ?? null });
    } catch (error) {
      set({ error: (error as any)?.message ?? "Unable to fetch donations dashboard." });
      handleErrorResponse("Donations Dashboard", "fetch", error);
    } finally {
      set({ loading: false });
    }
  },
}));
