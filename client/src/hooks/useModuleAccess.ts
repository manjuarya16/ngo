import { useMemo, useEffect } from "react";
import { useAuthStore } from "@/store";
import useRoleStore from "@/store/roleStore";
import useAccessManagementStore from "@/store/accessManagementStore";
import { getEffectiveUser, getSuperAdminTokenPayload } from "@/lib/superAdminToken";

const useModuleAccess = (moduleKey: string) => {
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();
  const { userAccess, userAccessLoaded, fetchUserAccess } = useAccessManagementStore();
  const isSuperSession = useMemo(
    () => !!sessionStorage.getItem("super_admin_session") || window.location.pathname.startsWith("/admin"),
    []
  );

  const effectiveUser = useMemo(() => {
    if (isSuperSession) {
      const superUser = getSuperAdminTokenPayload();
      if (superUser) return superUser;
    }
    return getEffectiveUser(user);
  }, [user, isSuperSession]);

  useEffect(() => {
    if (effectiveUser?.role_id && roles.length === 0) {
      fetchRoles(false, isSuperSession);
    }
  }, [effectiveUser, roles.length, fetchRoles, isSuperSession]);

  useEffect(() => {
    if (effectiveUser?.role_id) {
      const currentLoadedRoleId = userAccess.length > 0 ? Number(userAccess[0]?.role_id) : null;
      if (currentLoadedRoleId !== Number(effectiveUser.role_id) || !userAccessLoaded) {
        fetchUserAccess(Number(effectiveUser.role_id));
      }
    }
  }, [effectiveUser?.role_id, userAccessLoaded, fetchUserAccess]);

  const isAdmin = useMemo(() => {
    if (!effectiveUser) {
      return false; // Don't blindly grant access without user object
    }
    const u = effectiveUser as any;
    
    // Root Super Admin: either id is 0, or has is_super_admin true but no role_id
    if (Number(u.id) === 0) return true;
    if (u.is_super_admin && !u.role_id) return true;
    
    // Database Super Admin
    if (Number(u.role_id) === 1) return true;

    // Check direct role identifier / role string stored in session
    const directRoleName = String(u.role_name ?? u.role ?? "").toLowerCase().trim();
    if (directRoleName === "admin" || directRoleName === "super admin") {
      return true;
    }
    
    if (roles.length > 0) {
      const userRole = roles.find((r) => Number(r.id) === Number(u.role_id));
      const roleName = userRole?.name?.toLowerCase().trim() || "";
      if (roleName === "admin" || roleName === "super admin") {
        return true;
      }
    }

    return false;
  }, [roles, effectiveUser]);

  const moduleAccess = useMemo(() => {
    // Admin always gets full access
    if (isAdmin) {
      return {
        can_view: true,
        can_add: true,
        can_update: true,
        can_delete: true,
        loading: false,
      };
    }

    // No effective user at all — still initializing
    if (!effectiveUser?.role_id) {
      return {
        can_view: false,
        can_add: false,
        can_update: false,
        can_delete: false,
        loading: true,
      };
    }

    // For super admin session non-admin users: wait for userAccess to load
    // Do NOT grant can_view: true while loading — it would bypass the restriction
    if (isSuperSession && !userAccessLoaded) {
      return {
        can_view: false,
        can_add: false,
        can_update: false,
        can_delete: false,
        loading: true,
      };
    }

    // For org users while roles/permissions are still loading on initial page refresh
    if (!isSuperSession && roles.length === 0 && !userAccessLoaded) {
      return {
        can_view: true, // Allow viewing while loading to avoid flash for org users
        can_add: false,
        can_update: false,
        can_delete: false,
        loading: true,
      };
    }

    const rawKey = String(moduleKey || "").trim();
    const cleanKey = rawKey.replace(/^admin-/, "");
    const found = userAccess.find((a) => {
      const aKey = String(a.module_key || "").trim();
      const aCleanKey = aKey.replace(/^admin-/, "");
      return (
        aKey === rawKey ||
        aKey === `admin-${rawKey}` ||
        aKey === cleanKey ||
        aCleanKey === cleanKey ||
        aCleanKey === rawKey
      );
    });

    return {
      can_view: found?.can_view ?? false,
      can_add: found?.can_add ?? false,
      can_update: found?.can_update ?? false,
      can_delete: found?.can_delete ?? false,
      loading: false,
    };
  }, [isAdmin, userAccess, userAccessLoaded, moduleKey, effectiveUser?.role_id, roles.length, isSuperSession]);

  return moduleAccess;
};

export const ACTIONS = [
  { key: "can_view", label: "View" },
  { key: "can_add", label: "Add" },
  { key: "can_update", label: "Update" },
  { key: "can_delete", label: "Delete" },
] as const;

export default useModuleAccess;
