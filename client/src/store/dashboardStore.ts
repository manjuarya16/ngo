import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type { DashboardCtx } from "@/interface/dashboardInterface";

export const useDashboardStore = create<DashboardCtx>((set) => ({
  data: null,
  loading: false,
  error: null,

  getDashboardSummary: async () => {
    try {
      set({ loading: true, error: null });

      const response = await API.get("/dashboard/summary");
      set({ data: response.data.data || null, loading: false });
    } catch (error) {
      set({
        error: (error as any)?.message ?? "Unable to fetch dashboard summary.",
        loading: false,
      });
      handleErrorResponse("Dashboard", "fetch", error);
    }
  },
}));
