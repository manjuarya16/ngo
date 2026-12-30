import { create } from "zustand";
import API from "@/config";
import { handleErrorResponse } from "@/utils/swalAlert";
import { VolunteerMasterStore } from "@/interface/volunteerMasterInterface";

export const useVolunteerMasterStore = create<VolunteerMasterStore>(
  (set, get) => ({
    volunteerMasters: [],
    isDrawerOpen: false,
    editingMaster: null,
    selectedMasterType: "category", // Default type

    setDrawerOpen: (open, master = null) =>
      set({ isDrawerOpen: open, editingMaster: master }),

    setSelectedMasterType: (type) => set({ selectedMasterType: type }),

    fetchAllVolunteerMaster: async () => {
      try {
        const response = await API.get("/volunteer-master/master");
        console.log("Volunteer Master Response:", response.data);
        if (response.data.success) {
          set({ volunteerMasters: response.data.data });
        }
      } catch (error: any) {
        handleErrorResponse("Volunteer Master", "fetch", error);
      }
    },

    addVolunteerMaster: async (data) => {
      try {
        const response = await API.post("/volunteer-master/master/add", data);
        if (response.data.success) {
          await get().fetchAllVolunteerMaster();
        }
      } catch (error: any) {
        console.error("Backend error response:", error?.response?.data);
        throw error;
      }
    },

    updateVolunteerMaster: async (data) => {
      try {
        const response = await API.put("/volunteer-master/master/update", data);
        if (response.data.success) {
          await get().fetchAllVolunteerMaster();
        }
      } catch (error: any) {
        console.error("Backend error response:", error?.response?.data);
        throw error;
      }
    },

    deleteVolunteerMaster: async (id) => {
      const response = await API.delete(
        `/volunteer-master/master/delete/${id}`,
      );
      if (response.data.success) {
        await get().fetchAllVolunteerMaster();
      }
    },
  }),
);
