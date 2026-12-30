import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type { AssetsDashboardStore } from "@/interface/dashboardInterface";

export const useAssetsDashboardStore = create<AssetsDashboardStore>((set) => ({
  data: null,
  loading: false,
  error: null,

  getAssetsDashboard: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/dashboard/assets");
      set({ data: response.data.data ?? null });
    } catch (error) {
      set({ error: (error as any)?.message ?? "Unable to fetch assets dashboard." });
      handleErrorResponse("Assets Dashboard", "fetch", error);
    } finally {
      set({ loading: false });
    }
  },
}));
