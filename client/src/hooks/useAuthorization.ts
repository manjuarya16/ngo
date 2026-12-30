import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store";
import { isTokenExpired, getToken } from "@/lib/auth-utils";
import { getSuperAdminTokenPayload } from "@/lib/superAdminToken";

/**
 * Hook to check and handle authorization
 * Redirects to login if not authenticated
 */
export const useAuthorization = () => {
  const navigate = useNavigate();
  const { user, token, userLoggedIn } = useAuthStore();

  const superAdminPayload = getSuperAdminTokenPayload();
  const isStaticSuperAdmin = !!sessionStorage.getItem("super_admin_session") && !isTokenExpired(sessionStorage.getItem("super_admin_session"));
  const isRealSuperAdmin = user && (user.organization_id === null || user.organization_id === undefined);
  const isAdminRoute = window.location.pathname.startsWith("/admin");

  useEffect(() => {
    if ((isStaticSuperAdmin || isRealSuperAdmin) && isAdminRoute) {
      return;
    }

    // Check authentication on mount
    const authToken = token || getToken();

    if (!authToken || isTokenExpired(authToken) || !userLoggedIn) {
      if (!isStaticSuperAdmin) {
        console.warn("Authorization check failed - redirecting to login");
        navigate("/auth/login");
      }
    }
  }, [token, user, userLoggedIn, navigate, isStaticSuperAdmin, isRealSuperAdmin, isAdminRoute]);

  const effectiveUser = isStaticSuperAdmin ? (superAdminPayload || { id: 1, is_super_admin: true, name: "Super Admin" }) : user;
  const effectiveToken = isStaticSuperAdmin ? sessionStorage.getItem("super_admin_session") : token;

  return {
    isAuthenticated: !!(
      (user && token && userLoggedIn && !isTokenExpired(token)) ||
      isStaticSuperAdmin
    ),
    user: effectiveUser as any,
    token: effectiveToken,
  };
};

/**
 * Hook to check if user has specific roles
 */
export const useRoleCheck = (requiredRoles: number[]) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || !requiredRoles.includes(user.role_id || 0)) {
      console.warn("Role check failed - user does not have required role");
      navigate("/access-denied");
    }
  }, [user, requiredRoles, navigate]);

  return {
    hasRole: user ? requiredRoles.includes(user.role_id || 0) : false,
    userRole: user?.role_id,
  };
};

/**
 * Hook to monitor authorization events (401, 403, etc.)
 */
export const useAuthorizationEvents = () => {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      console.warn("Unauthorized event received - logging out");
      logout();
      navigate("/auth/login");
    };

    const handleForbidden = () => {
      console.warn("Forbidden event received - redirecting to access denied");
      navigate("/access-denied");
    };

    window.addEventListener("unauthorized", handleUnauthorized);
    window.addEventListener("forbidden", handleForbidden);

    return () => {
      window.removeEventListener("unauthorized", handleUnauthorized);
      window.removeEventListener("forbidden", handleForbidden);
    };
  }, [logout, navigate]);
};

/**
 * Hook to get authorization token
 */
export const useAuthToken = () => {
  const { token } = useAuthStore();
  const currentToken = token || getToken();

  return {
    token: currentToken,
    isValid: currentToken ? !isTokenExpired(currentToken) : false,
    isExpired: currentToken ? isTokenExpired(currentToken) : true,
  };
};
