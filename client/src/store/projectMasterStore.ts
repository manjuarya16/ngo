import { create } from "zustand";
import { API } from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import type {
  ProjectMaster,
  ProjectMasterPayload,
  ProjectMasterStore,
} from "@/interface/projectMasterInterface";

export const useProjectMasterStore = create<ProjectMasterStore>((set) => ({
  masters: [],
  selectedMaster: null,
  loading: false,
  error: null,

  getAllMasters: async () => {
    try {
      set({ loading: true, error: null });
      const response = await API.get("/projectmaster");
      set({ masters: response.data.data || [] });
    } catch (error) {
      set({ error: (error as any).message });
      handleErrorResponse("Project Master", "fetch", error);
    } finally {
      set({ loading: false });
    }
  },

  getMasterById: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      const response = await API.get(`/projectmaster/${id}`);
      set({ selectedMaster: response.data.data });
    } catch (error) {
      set({ error: (error as any).message });
      handleErrorResponse("Project Master", "fetch", error);
    } finally {
      set({ loading: false });
    }
  },

  addMaster: async (data: ProjectMasterPayload | ProjectMasterPayload[]) => {
    try {
      set({ loading: true, error: null });
      await API.post("/projectmaster/add", data);
      await useProjectMasterStore.getState().getAllMasters();
    } catch (error) {
      set({ error: (error as any).message });
      handleErrorResponse("Project Master", "add", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  updateMaster: async (data: ProjectMasterPayload) => {
    try {
      set({ loading: true, error: null });
      await API.put("/projectmaster/update", data);
      await useProjectMasterStore.getState().getAllMasters();
      set({ selectedMaster: null });
    } catch (error) {
      set({ error: (error as any).message });
      handleErrorResponse("Project Master", "update", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  deleteMaster: async (id: number | string) => {
    try {
      set({ loading: true, error: null });
      await API.delete(`/projectmaster/delete/${id}`);
      await useProjectMasterStore.getState().getAllMasters();
    } catch (error) {
      set({ error: (error as any).message });
      handleErrorResponse("Project Master", "delete", error);
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  resetSelectedMaster: () => set({ selectedMaster: null }),

  setLoading: (loading: boolean) => set({ loading }),
}));
