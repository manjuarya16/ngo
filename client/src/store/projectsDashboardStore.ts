import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type { ProjectsDashboardStore } from "@/interface/dashboardInterface";

export const useProjectsDashboardStore = create<ProjectsDashboardStore>((set) => ({
  data: null,
  loading: false,
  error: null,

  getProjectsDashboard: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/dashboard/projects");
      set({ data: response.data.data ?? null });
    } catch (error) {
      set({ error: (error as any)?.message ?? "Unable to fetch projects dashboard." });
      handleErrorResponse("Projects Dashboard", "fetch", error);
    } finally {
      set({ loading: false });
    }
  },
}));
