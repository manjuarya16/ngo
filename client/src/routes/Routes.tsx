import React, { useEffect, useState } from "react";
import {
  Navigate,
  Route,
  RouteObject,
  RouteProps,
  Routes,
} from "react-router-dom";

// All layouts containers
import DefaultLayout from "../layouts/Default";
import VerticalLayout from "../layouts/Vertical";

import { authProtectedFlattenRoutes, publicProtectedFlattenRoutes } from ".";
import { getToken, isTokenExpired } from "../lib/auth-utils";
import useModuleAccess from "../hooks/useModuleAccess";
import { useAuthStore } from "../store";
import useOrganizationStore from "../store/organizationStore";
import useAccessManagementStore from "../store/accessManagementStore";
import SuperAdminLogin from "../pages/admin/Login";
import SuperAdminDashboard from "../pages/admin/Dashboard";
import SuperAdminOrganizations from "../pages/admin/Organizations";
import SuperAdminDomains from "../pages/admin/Domains";
import SuperAdminOrganizationCreate from "../pages/admin/CreateOrganization";
import SuperAdminOrganizationEdit from "../pages/admin/EditOrganization";
import SuperAdminSubscriptions from "../pages/admin/Subscriptions";
import SuperAdminPayments from "../pages/admin/Payments";
import SuperAdminDemoRequests from "../pages/admin/DemoRequests";
import SuperAdminPricingTiers from "../pages/admin/PricingTiers";
import SuperAdminEmailTemplates from "../pages/admin/EmailTemplates";
import SuperAdminSMTPConfiguration from "../pages/admin/SMTPConfiguration";
import SuperAdminEmailConfiguration from "../pages/admin/EmailConfiguration";
import SuperAdminNotifications from "../pages/admin/Notifications";
import BookDemo from "../pages/public/BookDemo";
import StartTrial from "../pages/public/StartTrial";
import PublicPayment from "../pages/public/PublicPayment";
import LandingLayout from "../layouts/LandingLayout";
import HomePage from "../pages/landing/HomePage";
import AboutPage from "../pages/landing/AboutPage";
import FeaturesPage from "../pages/landing/FeaturesPage";
import ModulesPage from "../pages/landing/ModulesPage";
import ModuleDetailPage from "../pages/landing/ModuleDetailPage";
import PricingPage from "../pages/landing/PricingPage";
import FaqPage from "../pages/landing/FaqPage";
import BookDemoPage from "../pages/landing/BookDemoPage";

const SuperAdminUsers = React.lazy(() => import("../pages/admin/Users/SuperAdminUsers"));
const UserManagement = React.lazy(() => import("../pages/apps/Users/UserManagement"));
const UserCreateForm = React.lazy(() => import("../pages/apps/Users/create"));
const UserEditForm = React.lazy(() => import("../pages/apps/Users/edit"));
const UserViewForm = React.lazy(() => import("../pages/apps/Users/view"));
const ChangePasswordForm = React.lazy(() => import("../pages/apps/Users/change-password"));
const RoleManagement = React.lazy(() => import("../pages/apps/roles/RoleManagement"));
const RoleCreateForm = React.lazy(() => import("../pages/apps/roles/create"));
const RoleEditForm = React.lazy(() => import("../pages/apps/roles/edit"));
const RoleViewForm = React.lazy(() => import("../pages/apps/roles/view"));
const AccessManagement = React.lazy(() => import("../pages/apps/AccessManagement"));

// Wrapper component to check Super Admin access
const SuperAdminRoute = ({ children }: { children: React.ReactNode }) => {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("impersonate_token") || params.get("sso_token");
    if (urlToken && (params.get("is_super_admin") === "true" || window.location.pathname.startsWith("/admin"))) {
      sessionStorage.setItem("super_admin_session", urlToken);
      localStorage.setItem("super_admin_session", urlToken);
    }
  }

  const staticToken =
    sessionStorage.getItem("super_admin_session") ||
    localStorage.getItem("super_admin_session") ||
    getToken();
  const isValidSuperAdminToken = staticToken && !isTokenExpired(staticToken);
  const { user } = useAuthStore();

  const isRealSuperAdmin =
    user && (user.organization_id === null || user.organization_id === undefined);

  if (!isValidSuperAdminToken && !isRealSuperAdmin) {
    if (staticToken && isTokenExpired(staticToken)) {
      sessionStorage.removeItem("super_admin_session");
      localStorage.removeItem("super_admin_session");
    }
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

// Wrapper for admin routes that also enforces module-level access for non-root super admin users
const AdminModuleAccessRoute = ({ moduleKey, children }: { moduleKey: string; children: React.ReactNode }) => {
  const moduleAccess = useModuleAccess(moduleKey);
  const { userAccess } = useAccessManagementStore();

  // While access is loading, show spinner (avoid flashing the page)
  if (moduleAccess.loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If no access, find the first module the user CAN view and redirect there (fallback to dashboard, not login)
  if (!moduleAccess.can_view) {
    const firstAllowed = userAccess.find((a) => a.can_view);
    const redirectTo = firstAllowed ? `/admin/${firstAllowed.module_key.replace("admin-", "")}` : "/admin/dashboard";
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

// Wrapper component to check tenant subdomain alignment
const TenantRouteGuard = ({ children }: { children: React.ReactNode }) => {
  const isSuperAdmin = !!sessionStorage.getItem("super_admin_session");
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  const { token, userLoggedIn, logout, reset } = useAuthStore();
  const { organization, getOrganization } = useOrganizationStore();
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
    const activeToken = token || getToken();
    const isLoggedIn = userLoggedIn || (activeToken && !isTokenExpired(activeToken));
    console.log("[TenantRouteGuard] check organization, isLoggedIn:", isLoggedIn, "hasOrg:", !!organization);
    if (isLoggedIn) {
      if (!organization) {
        getOrganization();
      }
    }
  }, [userLoggedIn, token, organization, getOrganization]);

  useEffect(() => {
    const activeToken = token || getToken();
    const isLoggedIn = userLoggedIn || (activeToken && !isTokenExpired(activeToken));
    if (isLoggedIn && organization?.raw?.slug) {
      const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
      if (isImpersonating) {
        setMismatch(false);
        return;
      }
      const subdomain = getSubdomain();
      console.log("[TenantRouteGuard] comparing subdomain:", subdomain, "with organization slug:", organization.raw.slug);
      if (subdomain && subdomain !== organization.raw.slug) {
        console.log("[TenantRouteGuard] mismatch detected! logging out...");
        setMismatch(true);
        // Automatically logout and clear session
        (async () => {
          try {
            await logout();
          } catch (e) {
            console.error("Logout failed on mismatch:", e);
          } finally {
            reset();
            sessionStorage.clear();
            document.cookie = "authToken=; path=/; max-age=0";
            window.location.href = "/auth/login";
          }
        })();
      } else {
        setMismatch(false);
      }
    }
  }, [userLoggedIn, token, organization, logout, reset]);

  const activeToken = token || getToken();
  const isLoggedIn = userLoggedIn || (activeToken && !isTokenExpired(activeToken));

  console.log("[TenantRouteGuard] render mismatch:", mismatch, "isLoggedIn:", isLoggedIn, "hasOrg:", !!organization);

  if (mismatch) {
    return <Navigate to="/auth/login" replace />;
  }

  if (isLoggedIn && !organization) {
    return (
      <div className="flex justify-center items-center h-screen bg-slate-50 dark:bg-slate-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
  const rawOrg = (organization as any)?.raw || organization;
  const orgExpiryDate = rawOrg?.subscription_expiry_date ? new Date(rawOrg.subscription_expiry_date) : null;
  const now = new Date();
  const isExpired = !isSuperAdmin && !isImpersonating && (rawOrg?.subscription_status === "Expired" || rawOrg?.status === false || (orgExpiryDate && orgExpiryDate < now));

  const currentPath = window.location.pathname;
  if (isLoggedIn && organization && isExpired && currentPath !== "/subscription" && currentPath !== "/apps/payment" && currentPath !== "/payment") {
    return <Navigate to="/subscription" replace />;
  }

  return <>{children}</>;
};

// Wrapper component to check module access
const ModuleAccessWrapper = ({ element, moduleKey, ...props }: any) => {
  const { user } = useAuthStore();
  const moduleAccess = useModuleAccess(moduleKey || "");

  // If module key is provided and user doesn't have view permission, deny access once loaded
  if (moduleKey && user && !moduleAccess.loading && !moduleAccess.can_view) {
    return <Navigate to="/" />;
  }

  return element;
};

const AllRoutes = (props: RouteProps) => {
  const isAuthenticated = (() => {
    const isSuper = !!sessionStorage.getItem("super_admin_session");
    if (isSuper) return true;

    const token = getToken();
    if (!token || isTokenExpired(token)) return false;
    return true;
  })();

  return (
    <React.Fragment>
      <Routes>
        {/* Super Admin Routes */}
        <Route path="/admin/login" element={<SuperAdminLogin />} />
        <Route
          path="/admin"
          element={<Navigate to="/admin/dashboard" replace />}
        />
        <Route
          path="/admin/dashboard"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <SuperAdminDashboard />
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/organizations"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-organizations">
                  <SuperAdminOrganizations />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/domains"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-domains">
                  <SuperAdminDomains />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/organizations/create"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-organizations">
                  <SuperAdminOrganizationCreate />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/organizations/edit/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-organizations">
                  <SuperAdminOrganizationEdit />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-users">
                  <UserManagement isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/users/create"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-users">
                  <UserCreateForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/users/edit/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-users">
                  <UserEditForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/users/change-password/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-users">
                  <ChangePasswordForm />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/users/view/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-users">
                  <UserViewForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/roles"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-roles">
                  <RoleManagement isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/roles/create"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-roles">
                  <RoleCreateForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/roles/edit/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-roles">
                  <RoleEditForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/roles/view/:id"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-roles">
                  <RoleViewForm isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/access-management"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-access-management">
                  <AccessManagement isSuperAdminMode={true} />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/subscriptions"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-subscriptions">
                  <SuperAdminSubscriptions />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/payments"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-payments">
                  <SuperAdminPayments />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/demos"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-demos">
                  <SuperAdminDemoRequests />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/demo-requests"
          element={<Navigate to="/admin/demos" replace />}
        />
        <Route
          path="/admin/pricing"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-pricing">
                  <SuperAdminPricingTiers />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/email-templates"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-email-templates">
                  <SuperAdminEmailTemplates />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/smtp"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-smtp">
                  <SuperAdminSMTPConfiguration />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/email-configuration"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-smtp">
                  <SuperAdminEmailConfiguration />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
        <Route
          path="/admin/notifications"
          element={
            <SuperAdminRoute>
              <VerticalLayout>
                <AdminModuleAccessRoute moduleKey="admin-notifications">
                  <SuperAdminNotifications />
                </AdminModuleAccessRoute>
              </VerticalLayout>
            </SuperAdminRoute>
          }
        />
                {/* Landing & Public Website Routes */}
        <Route path="/" element={<LandingLayout><HomePage /></LandingLayout>} />
        <Route path="/features" element={<LandingLayout><FeaturesPage /></LandingLayout>} />
        <Route path="/modules" element={<LandingLayout><ModulesPage /></LandingLayout>} />
        <Route path="/modules/:moduleSlug" element={<LandingLayout><ModuleDetailPage /></LandingLayout>} />
        <Route path="/pricing" element={<LandingLayout><PricingPage /></LandingLayout>} />
        <Route path="/about" element={<LandingLayout><AboutPage /></LandingLayout>} />
        <Route path="/faq" element={<LandingLayout><FaqPage /></LandingLayout>} />
        <Route path="/book-a-demo" element={<LandingLayout><BookDemoPage /></LandingLayout>} />
        <Route path="/book-demo" element={<BookDemo />} />
        <Route path="/start-trial" element={<StartTrial />} />
        <Route path="/trial" element={<StartTrial />} />
        <Route path="/free-trial" element={<StartTrial />} />
        <Route path="/payment" element={<PublicPayment />} />
        <Route path="/pay" element={<PublicPayment />} />

        <Route>
          {(publicProtectedFlattenRoutes || []).map(
            (route: RouteObject, idx: number) => (
              <Route
                path={route.path}
                element={
                  <DefaultLayout {...props}>{route.element}</DefaultLayout>
                }
                key={idx}
              />
            ),
          )}
        </Route>

        <Route>
          {(authProtectedFlattenRoutes || []).map(
            (route: RouteObject & { moduleKey?: string }, idx: number) => (
              <Route
                path={route.path}
                element={
                  !isAuthenticated ? (
                    route.path === "/subscription" || route.path === "/payment" || route.path === "/apps/payment" ? (
                      <PublicPayment />
                    ) : (
                      <Navigate
                        to={{
                          pathname: "/auth/login",
                          search: "next=" + route.path,
                        }}
                      />
                    )
                  ) : (
                    <TenantRouteGuard>
                      <VerticalLayout {...props}>
                        <ModuleAccessWrapper
                          element={route.element}
                          moduleKey={route.moduleKey}
                        />
                      </VerticalLayout>
                    </TenantRouteGuard>
                  )
                }
                key={idx}
              />
            ),
          )}
        </Route>
      </Routes>
    </React.Fragment>
  );
};

export default AllRoutes;
