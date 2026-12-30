import { Navigate } from "react-router-dom";
import useModuleAccess from "../hooks/useModuleAccess";
import { useAuthStore } from "../store";

/**
 * ModuleAccessRoute checks if the user has module-level access (can_view permission)
 * If the user doesn't have access, it redirects to home page
 */
const ModuleAccessRoute = ({
  component: Component,
  moduleKey,
  ...rest
}: any) => {
  const { user } = useAuthStore();
  const moduleAccess = useModuleAccess(moduleKey);

  // Check if there's any session at all (regular user OR super admin session)
  const hasSuperAdminSession = !!sessionStorage.getItem("super_admin_session");

  // If no user AND no super admin session, let PrivateRoute handle it
  if (!user && !hasSuperAdminSession) {
    return <Component {...rest} />;
  }

  // While access is still loading, render a spinner or nothing (avoid flash)
  if (moduleAccess.loading) {
    return null;
  }

  // Check if user has view permission for this module
  if (!moduleAccess.can_view) {
    // No access, redirect to home
    return <Navigate to="/" />;
  }

  // Authorized so return component
  return <Component {...rest} />;
};

export default ModuleAccessRoute;
