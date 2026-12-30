import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore, useOrganizationStore } from "../store";
import { isTokenExpired, getToken } from "../lib/auth-utils";
import React, { useEffect, useState } from "react";
import Error404 from "../pages/error/Error404";

/**
 * Private Route forces the authorization before the route can be accessed
 */
const PrivateRoute = ({ component: Component, roles, ...rest }: any) => {
  const { user, token, userLoggedIn } = useAuthStore();
  const { organization, getOrganization } = useOrganizationStore();
  const location = useLocation();
  const [mismatch, setMismatch] = useState(false);

  // Extract subdomain helper
  const getSubdomain = () => {
    if (typeof window === "undefined") return undefined;
    const hostname = window.location.hostname;
    const parts = hostname.split(".");
    if (parts.length <= 1 || (parts.length === 2 && parts[1] === "localhost")) {
      if (parts.length === 2 && parts[1] === "localhost") {
        return parts[0];
      }
      return undefined;
    }
    return parts[0];
  };

  useEffect(() => {
    if (userLoggedIn) {
      if (!organization) {
        getOrganization();
      }
    }
  }, [userLoggedIn, organization, getOrganization]);

  useEffect(() => {
    if (userLoggedIn && organization?.raw?.slug) {
      const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
      if (isImpersonating) {
        setMismatch(false);
        return;
      }
      const subdomain = getSubdomain();
      if (subdomain && subdomain !== organization.raw.slug) {
        setMismatch(true);
      } else {
        setMismatch(false);
      }
    }
  }, [userLoggedIn, organization]);

  // Check if user is authenticated
  const isAuthenticated = (() => {
    const isSuper = !!sessionStorage.getItem("super_admin_session") || window.location.pathname.startsWith("/admin");
    if (isSuper) return true;

    // Check if token is valid and not expired
    const authToken = token || getToken();
    if (!authToken || isTokenExpired(authToken)) {
      return false;
    }
    return userLoggedIn && (user || !!authToken);
  })();

  const isSuper = !!sessionStorage.getItem("super_admin_session") || window.location.pathname.startsWith("/admin");

  if (userLoggedIn && !organization && !isSuper) {
    return (
      <div className="flex justify-center items-center h-screen bg-slate-50 dark:bg-slate-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (mismatch) {
    return <Error404 />;
  }

  if (!isAuthenticated) {
    // Not logged in so redirect to login page with return url
    return (
      <Navigate
        to={`/auth/login?next=${encodeURIComponent(location.pathname)}`}
      />
    );
  }

  // Check if route is restricted by role
  if (roles && user) {
    const u = user as any;
    const isSuperAdmin =
      u.is_super_admin === true ||
      u.is_super_admin === "true" ||
      u.role === "super_admin" ||
      isSuper;

    if (!isSuperAdmin) {
      const userRoleId = String(u.role_id ?? "");
      const userRoleName = String(u.role_name ?? u.role ?? "").toLowerCase().trim();

      const hasAllowedRole = roles.some((r: any) => {
        const rStr = String(r).toLowerCase().trim();
        return (
          rStr === userRoleId.toLowerCase() ||
          rStr === userRoleName ||
          (rStr === "admin" && (userRoleName.includes("admin") || userRoleId === "1"))
        );
      });

      if (!hasAllowedRole) {
        return <Navigate to="/" />;
      }
    }
  }

  // Authorized so return component
  return <Component {...rest} />;
};

export default PrivateRoute;
