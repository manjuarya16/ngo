import { create } from "zustand";
import { API } from "@/config";
import Swal from "sweetalert2";
import type {
  Volunteer,
  VolunteerStore,
  VolunteerFilters,
} from "@/interface/volunteerInterface";

const getErrorMessage = (error: unknown, fallback: string): string =>
  (error as any)?.response?.data?.message ||
  (error instanceof Error ? error.message : fallback);

export const useVolunteerStore = create<VolunteerStore>((set) => ({
  volunteers: [],
  selectedVolunteer: null,
  loading: false,
  error: null,

  fetchVolunteers: async (filters?: VolunteerFilters) => {
    set({ loading: true, error: null });
    try {
      const response = await API.get("/volunteer/", { params: filters });
      if (response.data?.success) {
        set({ volunteers: response.data.data || [], loading: false });
      } else {
        set({ error: "Failed to fetch volunteers", loading: false });
      }
    } catch (error: any) {
      set({
        error: getErrorMessage(error, "Error fetching volunteers"),
        loading: false,
      });
    }
  },

  fetchVolunteerById: async (id: number) => {
    set({ loading: true, error: null });
    try {
      const response = await API.get(`/volunteer/${id}`);
      if (response.data?.success) {
        set({ selectedVolunteer: response.data.data, loading: false });
      } else {
        set({ error: "Volunteer not found", loading: false });
      }
    } catch (error: any) {
      set({
        error: getErrorMessage(error, "Error fetching volunteer"),
        loading: false,
      });
    }
  },

  addVolunteer: async (data) => {
    set({ loading: true, error: null });
    try {
      const response = await API.post("/volunteer/add", data);
      if (response.data?.success) {
        const created: Volunteer = response.data.data;
        set((state) => ({
          volunteers: [...state.volunteers, created],
          loading: false,
        }));
        Swal.fire(
          "Registered",
          "Volunteer registered successfully.",
          "success",
        );
        return created;
      } else {
        throw new Error(
          response.data?.message || "Failed to register volunteer",
        );
      }
    } catch (error: any) {
      const message = getErrorMessage(error, "Failed to register volunteer");
      set({ error: message, loading: false });
      Swal.fire("Error", message, "error");
      throw error;
    }
  },

  updateVolunteer: async (id: number, data) => {
    set({ loading: true, error: null });
    try {
      const response = await API.put("/volunteer/update", { id, ...data });
      if (response.data?.success) {
        set((state) => ({
          volunteers: state.volunteers.map((v) =>
            v.id === id ? { ...v, ...data } : v,
          ),
          selectedVolunteer:
            state.selectedVolunteer?.id === id
              ? { ...state.selectedVolunteer, ...data }
              : state.selectedVolunteer,
          loading: false,
        }));
        Swal.fire("Updated", "Volunteer updated successfully.", "success");
      } else {
        throw new Error(response.data?.message || "Failed to update volunteer");
      }
    } catch (error: any) {
      const message = getErrorMessage(error, "Failed to update volunteer");
      set({ error: message, loading: false });
      Swal.fire("Error", message, "error");
      throw error;
    }
  },

  deleteVolunteer: async (id: number, updatedBy = 1) => {
    set({ loading: true, error: null });
    try {
      await API.delete(`/volunteer/delete/${id}`, {
        data: { updated_by: updatedBy },
      });
      set((state) => ({
        volunteers: state.volunteers.filter((v) => v.id !== id),
        loading: false,
      }));
      Swal.fire("Removed", "Volunteer removed successfully.", "success");
    } catch (error: any) {
      const message = getErrorMessage(error, "Failed to delete volunteer");
      set({ error: message, loading: false });
      Swal.fire("Error", message, "error");
      throw error;
    }
  },

  fetchNextCode: async () => {
    try {
      const response = await API.get("/volunteer/next-code");
      if (response.data?.success) {
        return response.data.data as string;
      }
    } catch {
      // silently fail — form still works without a pre-filled code
    }
  },

  clearSelected: () => set({ selectedVolunteer: null }),
}));

export default useVolunteerStore;
