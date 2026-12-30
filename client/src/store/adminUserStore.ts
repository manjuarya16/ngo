import { create } from "zustand";
import { API } from "@/config";
import Swal from "sweetalert2";
import { showConfirmDialog } from "@/utils/swalAlert";
import { useAuthStore } from "./authStore";
import { User } from "@/interface/userInterface";

export interface GlobalUser extends User {
  organization_name?: string | null;
  organization_slug?: string | null;
  role_name?: string | null;
  last_login_at?: string | null;
}

interface AdminUserStore {
  globalUsers: GlobalUser[];
  loading: boolean;
  error: string | null;
  fetchGlobalUsers: (force?: boolean) => Promise<void>;
  impersonateUser: (id: number) => Promise<boolean>;
  sendPasswordReset: (id: number) => Promise<boolean>;
  updateUserStatus: (id: number, status: boolean) => Promise<boolean>;
}

export const useAdminUserStore = create<AdminUserStore>((set, get) => ({
  globalUsers: [],
  loading: false,
  error: null,

  fetchGlobalUsers: async (force = false) => {
    if (!force && get().globalUsers.length > 0) return;
    set({ loading: true, error: null });
    try {
      const res = await API.get("/admin/users/global");
      if (res.data?.success) {
        set({ globalUsers: res.data.data });
      } else {
        set({ error: "Failed to fetch global users" });
      }
    } catch (error: any) {
      set({ error: error.message || "Error fetching global users" });
    } finally {
      set({ loading: false });
    }
  },

  impersonateUser: async (id: number) => {
    try {
      const confirm = await showConfirmDialog(
        "Impersonate User?",
        "You will be logged in as this user in a new tab."
      );
      if (!confirm.isConfirmed) return false;

      set({ loading: true });
      const res = await API.post(`/admin/users/${id}/impersonate`);
      if (res.data?.success) {
        const payload = res.data;
        useAuthStore.getState().setImpersonatedSession(payload);
        return true;
      }
      return false;
    } catch (error: any) {
      const message = error.response?.data?.message || "Impersonation failed";
      Swal.fire("Error", message, "error");
      return false;
    } finally {
      set({ loading: false });
    }
  },

  sendPasswordReset: async (id: number) => {
    try {
      const confirm = await showConfirmDialog(
        "Send Password Reset?",
        "An email will be sent to the user with a link to reset their password."
      );
      if (!confirm.isConfirmed) return false;

      set({ loading: true });
      const res = await API.post(`/admin/users/${id}/reset-password`);
      if (res.data?.success) {
        Swal.fire("Success", "Password reset email sent.", "success");
        return true;
      }
      return false;
    } catch (error: any) {
      const message = error.response?.data?.message || "Failed to send reset email";
      Swal.fire("Error", message, "error");
      return false;
    } finally {
      set({ loading: false });
    }
  },

  updateUserStatus: async (id: number, status: boolean) => {
    try {
      const action = status ? "activate" : "suspend";
      const confirm = await showConfirmDialog(
        `Confirm Action`,
        `Are you sure you want to ${action} this user?`
      );
      if (!confirm.isConfirmed) return false;

      set({ loading: true });
      const res = await API.patch(`/admin/users/${id}/status`, { status });
      if (res.data?.success) {
        set((state) => ({
          globalUsers: state.globalUsers.map((u) => 
            u.id === id ? { ...u, status } : u
          )
        }));
        Swal.fire("Success", `User ${action}d successfully.`, "success");
        return true;
      }
      return false;
    } catch (error: any) {
      const message = error.response?.data?.message || "Failed to update status";
      Swal.fire("Error", message, "error");
      return false;
    } finally {
      set({ loading: false });
    }
  }
}));

export default useAdminUserStore;
