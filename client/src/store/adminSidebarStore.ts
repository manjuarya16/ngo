import { create } from "zustand";
import adminApi from "../lib/adminApi";

export interface AdminSidebarCounts {
  demos: number;
  organizations: number;
  payments: number;
  notifications: number;
}

interface AdminSidebarState {
  counts: AdminSidebarCounts;
  loading: boolean;
  fetchCounts: () => Promise<void>;
  markModuleViewed: (moduleKeyOrUrl: string) => Promise<void>;
  decrementDemoCount: () => void;
  decrementNotificationCount: () => void;
}

export const useAdminSidebarStore = create<AdminSidebarState>((set, get) => ({
  counts: { demos: 0, organizations: 0, payments: 0, notifications: 0 },
  loading: false,

  fetchCounts: async () => {
    const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
    const isSuperAdmin =
      (!isImpersonating && !!sessionStorage.getItem("super_admin_session")) ||
      window.location.pathname.startsWith("/admin");

    if (!isSuperAdmin) return;

    try {
      set({ loading: true });
      const res = await adminApi.get("/admin/sidebar-counts");
      if (res.data && res.data.success && res.data.data) {
        set({
          counts: {
            demos: Number(res.data.data.demos) || 0,
            organizations: Number(res.data.data.organizations) || 0,
            payments: Number(res.data.data.payments) || 0,
            notifications: Number(res.data.data.notifications) || 0,
          },
          loading: false,
        });
      }
    } catch (err) {
      set({ loading: false });
    }
  },

  markModuleViewed: async (moduleKeyOrUrl: string) => {
    const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
    const isSuperAdmin =
      (!isImpersonating && !!sessionStorage.getItem("super_admin_session")) ||
      window.location.pathname.startsWith("/admin");

    if (!isSuperAdmin) return;

    // Normalize module key
    let targetModule = "";
    if (moduleKeyOrUrl.includes("demo") || moduleKeyOrUrl.includes("admin-demos")) {
      targetModule = "demos";
    } else if (moduleKeyOrUrl.includes("organization") || moduleKeyOrUrl.includes("admin-organizations")) {
      targetModule = "organizations";
    } else if (moduleKeyOrUrl.includes("payment") || moduleKeyOrUrl.includes("admin-payments")) {
      targetModule = "payments";
    } else if (moduleKeyOrUrl.includes("notification") || moduleKeyOrUrl.includes("admin-notifications")) {
      targetModule = "all";
    }

    if (!targetModule) return;

    const currentCounts = get().counts;
    const countKey = targetModule === "all" ? "notifications" : (targetModule as keyof AdminSidebarCounts);
    const prevCount = currentCounts[countKey] || 0;

    // If already 0, no need to update state or send request
    if (prevCount === 0) return;

    // Instantly reset badge in UI state
    set({
      counts: {
        ...currentCounts,
        [countKey]: 0,
        notifications: targetModule === "all" ? 0 : Math.max(0, currentCounts.notifications - prevCount),
      },
    });

    try {
      const res = await adminApi.patch("/admin/notifications/mark-module-read", {
        module: targetModule,
      });
      if (res.data && res.data.success && res.data.unreadTotal !== undefined) {
        set({
          counts: {
            ...get().counts,
            notifications: Number(res.data.unreadTotal),
          },
        });
      }
    } catch (err) {
      console.error("Failed to mark module notifications as read:", err);
    }
  },

  decrementDemoCount: () => {
    set({
      counts: {
        ...get().counts,
        demos: Math.max(0, get().counts.demos - 1),
      },
    });
  },

  decrementNotificationCount: () => {
    set({
      counts: {
        ...get().counts,
        notifications: Math.max(0, get().counts.notifications - 1),
      },
    });
  },
}));

export default useAdminSidebarStore;
