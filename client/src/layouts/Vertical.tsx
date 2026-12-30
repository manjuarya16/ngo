import React, { ReactNode, Suspense, useEffect } from "react";

// zustand
import { useLayoutStore } from "../store";
import { useAuthStore } from "../store";
import * as layoutConstants from "../constants/layout";

// hooks
import { useViewPort } from "../hooks";
import { changeHTMLAttribute } from "../utils/layout";
import { Preloader } from "../components";
import useRoleStore from "../store/roleStore";
import useAccessManagementStore from "../store/accessManagementStore";
import useOrganizationStore from "../store/organizationStore";
import { Link } from "react-router-dom";
import { getEffectiveUser } from "../lib/superAdminToken";

import Topbar from "./Topbar";
import LeftSideBar from "./LeftSideBar";
import Footer from "./Footer";
import RightSideBar from "./RightSideBar";

const loading = () => <div />;

interface VerticalLayoutProps {
  children?: ReactNode;
}


const VerticalLayout = ({ children }: VerticalLayoutProps) => {
  const { width } = useViewPort();
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();
  const { fetchUserAccess } = useAccessManagementStore();

  // Detect super admin mode EARLY — needed by useEffect hooks below
  const isSuperAdmin = !!sessionStorage.getItem("super_admin_session") || window.location.pathname.startsWith("/admin");

  const { organization, getOrganization } = useOrganizationStore();
  const effectiveUser = getEffectiveUser(user);

  // Determine if logged-in user is an Organization Admin / Owner
  const isOrgAdmin = React.useMemo(() => {
    if (!effectiveUser) return false;
    const u = effectiveUser as any;
    if (Number(u.id) === 0) return true;
    if (u.is_super_admin && !u.role_id) return true;
    if (Number(u.role_id) === 1) return true;
    const directRoleName = String(u.role_name ?? u.role ?? "").toLowerCase().trim();
    if (directRoleName === "admin" || directRoleName === "super admin") return true;
    if (roles.length > 0) {
      const userRole = roles.find((r) => Number(r.id) === Number(u.role_id));
      const roleName = userRole?.name?.toLowerCase().trim() || "";
      if (roleName === "admin" || roleName === "super admin") return true;
    }
    const rawOrg = (organization as any)?.raw || organization;
    if (rawOrg?.email && u.email && String(rawOrg.email).toLowerCase().trim() === String(u.email).toLowerCase().trim()) {
      return true;
    }
    return false;
  }, [roles, effectiveUser, organization]);

  // Fetch roles once on mount so isAdmin resolves correctly everywhere
  useEffect(() => {
    if (effectiveUser?.role_id && roles.length === 0) {
      // On admin panel pages, use super admin mode for fetching roles
      // to avoid checkAuth org-membership validation failing for SA users
      fetchRoles(false, isSuperAdmin);
    }
  }, [effectiveUser, roles.length, fetchRoles, isSuperAdmin]);

  // Once roles are loaded, fetch userAccess for non-admin users
  useEffect(() => {
    if (!effectiveUser?.role_id || roles.length === 0) return;
    if (!isOrgAdmin) {
      fetchUserAccess(Number(effectiveUser.role_id));
    }
  }, [effectiveUser, roles, isOrgAdmin, fetchUserAccess]);

  const {
    layoutTheme,
    layoutDirection,
    layoutWidth,
    topBarTheme,
    sideBarTheme,
    sideBarType,
    layoutPosition,
    changeSideBarType,
  } = useLayoutStore();

  /**
   * Layout defaults
   */

  useEffect(() => {
    changeHTMLAttribute('data-mode', layoutTheme)
  }, [layoutTheme])

  useEffect(() => {
    changeHTMLAttribute('dir', layoutDirection)
  }, [layoutDirection])

  useEffect(() => {
    changeHTMLAttribute('data-layout-width', layoutWidth)
  }, [layoutWidth])

  useEffect(() => {
    changeHTMLAttribute('data-topbar-color', topBarTheme)
  }, [topBarTheme])

  useEffect(() => {
    changeHTMLAttribute('data-menu-color', sideBarTheme)
  }, [sideBarTheme])

  useEffect(() => {
    changeHTMLAttribute('data-sidenav-view', sideBarType)
  }, [sideBarType])

  useEffect(() => {
    changeHTMLAttribute('data-layout-position', layoutPosition)
  }, [layoutPosition])

  useEffect(() => {
    document.getElementsByTagName('html')[0].removeAttribute('data-layout')
  }, [])

  useEffect(() => {
    if (width <= 1140) {
      changeSideBarType(layoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_MOBILE);
    } else if (width > 1140) {
      changeSideBarType(layoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_DEFAULT);
    }
  }, [width, changeSideBarType])

  const isCondensed = sideBarType === layoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_SMALL;
  const isLight = sideBarTheme === layoutConstants.SideBarTheme.LEFT_SIDEBAR_THEME_LIGHT;

  const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
  const impersonatedOrgName = sessionStorage.getItem("impersonated_org_name") || "Organization";

  const handleExitImpersonation = () => {
    sessionStorage.removeItem("impersonation_active");
    sessionStorage.removeItem("impersonated_org_name");
    sessionStorage.removeItem("impersonated_org_slug");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("app_user");
    document.cookie = "authToken=; path=/; max-age=0";
    document.cookie = "token=; path=/; max-age=0";
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    localStorage.removeItem("auth-store");

    // Redirect to super admin on root host
    const protocol = window.location.protocol;
    const port = window.location.port ? `:${window.location.port}` : "";
    const host = window.location.hostname;
    let adminUrl = "/admin/organizations";
    if (host.includes(".localhost")) {
      adminUrl = `${protocol}//localhost${port}/admin/organizations`;
    } else {
      const parts = host.split(".");
      if (parts.length > 2) {
        const rootDomain = parts.slice(1).join(".");
        adminUrl = `${protocol}//${rootDomain}${port}/admin/organizations`;
      }
    }

    window.location.href = adminUrl;
  };

  useEffect(() => {
    if (isImpersonating && !organization) {
      getOrganization();
    }
  }, [isImpersonating, organization, getOrganization]);

  const rawOrg = (organization as any)?.raw || organization;

  const orgExpiryDate = rawOrg?.subscription_expiry_date ? new Date(rawOrg.subscription_expiry_date) : null;
  const now = new Date();
  const daysRemaining = orgExpiryDate ? Math.ceil((orgExpiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;

  const isTrial = rawOrg?.subscription_status === "Trial" || rawOrg?.plan_code === "free_trial";
  const isExpired = rawOrg?.subscription_status === "Expired" || rawOrg?.status === false || (orgExpiryDate && orgExpiryDate < now);

  return (
    <>
      <Suspense fallback={loading()}>
        <div className="flex wrapper">
          <Suspense fallback={loading()}>
            <LeftSideBar isCondensed={isCondensed} isLight={isLight} />
          </Suspense>

          <div className="page-content">
            {isImpersonating && (
              <div className="bg-amber-600 text-white px-4 py-2.5 text-sm font-medium flex items-center justify-between shadow-md sticky top-0 z-50">
                <div className="flex items-center gap-2">
                  <i className="mgc_key_1_line text-lg animate-pulse text-amber-200"></i>
                  <span>
                    <strong className="text-amber-100">Super Admin Impersonation Mode:</strong> Currently managing <u>{impersonatedOrgName}</u>.
                  </span>
                </div>
                <button
                  onClick={handleExitImpersonation}
                  className="bg-white text-amber-900 px-3 py-1 rounded shadow text-xs font-bold hover:bg-amber-50 hover:shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  <i className="mgc_close_circle_line text-sm"></i> Exit Impersonation
                </button>
              </div>
            )}

            {!isSuperAdmin && !isImpersonating && isOrgAdmin && isExpired && (
              <div className="bg-gradient-to-r from-rose-600 to-red-700 text-white px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-between shadow-md sticky top-0 z-40">
                <div className="flex items-center gap-2">
                  <i className="mgc_alert_line text-lg animate-bounce text-red-200"></i>
                  <span>
                    <strong>Subscription Expired:</strong> Your trial / subscription period has ended. Upgrade to continue without interruption.
                  </span>
                </div>
                <Link
                  to="/subscription"
                  className="bg-white text-rose-800 px-3 py-1 rounded-lg shadow-xs text-xs font-bold hover:bg-rose-50 transition whitespace-nowrap"
                >
                  Upgrade Now &rarr;
                </Link>
              </div>
            )}

            {!isSuperAdmin && !isImpersonating && isOrgAdmin && !isExpired && isTrial && (
              <div className="bg-gradient-to-r from-indigo-700 via-primary to-indigo-800 text-white px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-between shadow-md sticky top-0 z-40">
                <div className="flex items-center gap-2">
                  <i className="mgc_flashlight_line text-lg text-amber-300"></i>
                  <span>
                    <strong>Free Trial Active:</strong> {daysRemaining !== null && daysRemaining >= 0 ? `${daysRemaining} days remaining` : "Trial period"}. Upgrade anytime with zero data loss.
                  </span>
                </div>
                <Link
                  to="/subscription"
                  className="bg-amber-400 text-slate-900 px-3 py-1 rounded-lg shadow-xs text-xs font-bold hover:bg-amber-300 transition whitespace-nowrap"
                >
                  Choose Plan &rarr;
                </Link>
              </div>
            )}

            <Suspense fallback={loading()}>
              <Topbar />
            </Suspense>

            <main className="flex-grow p-6 min-w-0 min-h-0 overflow-y-auto">
              <Suspense fallback={<Preloader />}>
                {children}
              </Suspense>
            </main>

            <Footer />
          </div>
        </div>

        <Suspense fallback={loading()}>
          <RightSideBar />
        </Suspense>
      </Suspense>
    </>
  );
};

export default VerticalLayout;
