import React from "react";
import { useCallback, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import SimpleBar from "simplebar-react";
import { getMenuItems } from "../helpers/menu";
import { MenuItemTypes } from "../constants/menu";

import AppMenu from "./Menu";
import * as LayoutConstants from "../constants/layout";

import { useLayoutStore } from "../store";
import { useAuthStore } from "../store";
import { useAppLogo } from "../hooks";
import useRoleStore from "../store/roleStore";
import useAccessManagementStore from "../store/accessManagementStore";
import useOrganizationStore from "../store/organizationStore";
import useAdminSidebarStore from "../store/adminSidebarStore";
import { LeftSideBarProps } from "../interface/leftSideInterface";
import { getEffectiveUser } from "../lib/superAdminToken";

// images
const SideBarContent = () => {
  const { user } = useAuthStore();
  const { roles, fetchRoles } = useRoleStore();
  const { userAccess, fetchUserAccess } = useAccessManagementStore();
  const { organization } = useOrganizationStore();

  const effectiveUser = useMemo(() => getEffectiveUser(user), [user]);

  const { counts, fetchCounts } = useAdminSidebarStore();

  const isSuperSession = useMemo(
    () => !!sessionStorage.getItem("super_admin_session") || window.location.pathname.startsWith("/admin"),
    []
  );

  useEffect(() => {
    if (isSuperSession) {
      fetchCounts();
      const timer = setInterval(() => {
        fetchCounts();
      }, 20000);
      return () => clearInterval(timer);
    }
  }, [isSuperSession, fetchCounts]);

  useEffect(() => {
    if (effectiveUser?.role_id && roles.length === 0) {
      fetchRoles(false, isSuperSession);
    }
  }, [fetchRoles, roles.length, effectiveUser, isSuperSession]);

  const rawOrg = (organization as any)?.raw || organization;
  const orgExpiryDate = rawOrg?.subscription_expiry_date ? new Date(rawOrg.subscription_expiry_date) : null;
  const now = new Date();
  const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
  const isSuper = (!isImpersonating && !!sessionStorage.getItem("super_admin_session")) || window.location.pathname.startsWith("/admin");
  const isExpired = !isSuper && (rawOrg?.subscription_status === "Expired" || rawOrg?.status === false || (orgExpiryDate && orgExpiryDate < now));

  // Determine if user has unrestricted Admin / Super Admin role
  const isAdmin = useMemo(() => {
    if (!effectiveUser) return false;

    // Root Super Admin (id: 0 or explicit super admin without role)
    if (Number(effectiveUser.id) === 0) return true;
    if (effectiveUser.is_super_admin && !effectiveUser.role_id) return true;

    // Role ID 1 (Root Admin / Super Admin)
    const roleId = Number(effectiveUser.role_id);
    if (roleId === 1) return true;

    // Direct role bypass for Admin / Super Admin
    const directRoleName = String(effectiveUser?.role_name ?? effectiveUser?.role ?? "").toLowerCase().trim();
    if (directRoleName === "admin" || directRoleName === "super admin") {
      return true;
    }

    if (roles.length > 0) {
      const userRole = roles.find((r) => Number(r.id) === roleId);
      const roleName = userRole?.name?.toLowerCase().trim();
      if (roleName === "admin" || roleName === "super admin") {
        return true;
      }
    }

    return false;
  }, [roles, effectiveUser]);

  // Track if we have attempted to load userAccess for this session
  const [accessLoaded, setAccessLoaded] = React.useState(false);

  useEffect(() => {
    let cancelled = false;
    if (effectiveUser?.role_id && !isAdmin) {
      // For non-admin roles in super session or org session, fetch their role access
      fetchUserAccess(Number(effectiveUser.role_id))
        .then(() => { if (!cancelled) setAccessLoaded(true); })
        .catch(() => { if (!cancelled) setAccessLoaded(true); });
    } else if (!effectiveUser?.role_id || isAdmin) {
      setAccessLoaded(true);
    }
    return () => { cancelled = true; };
  }, [effectiveUser, isAdmin, fetchUserAccess]);

  const allowedKeys = useMemo(() => {
    if (isAdmin) return null;
    if (!accessLoaded) return undefined; // still loading — show nothing yet
    return new Set(
      userAccess.filter((a) => a.can_view).map((a) => a.module_key),
    );
  }, [userAccess, isAdmin, accessLoaded]);

  const filterMenuItems = useCallback(
    (items: MenuItemTypes[]): MenuItemTypes[] => {
      if (isAdmin) return items;
      // Still loading roles/access — render nothing to avoid flash
      if (allowedKeys === undefined) return [];

      const filtered = items
        .filter((item) => {
          if (item.isTitle) return true;
          if (!item.children) {
            // Leaf: show if explicitly granted — adminOnly does NOT block granted items
            return allowedKeys?.has(item.key) ?? true;
          }
          return true;
        })
        .map((item) => {
          if (!item.children) return item;
          return { ...item, children: filterMenuItems(item.children) };
        })
        .filter((item) => {
          if (item.isTitle) return true;
          if (item.children) return item.children.length > 0;
          return true;
        });

      // Remove isTitle sections with no visible items after them
      return filtered.filter((item, idx) => {
        if (!item.isTitle) return true;
        const next = filtered[idx + 1];
        return next && !next.isTitle;
      });
    },
    [isAdmin, allowedKeys],
  );

  // If organization subscription is expired, show ONLY Subscription & Billing and Payment Details
  if (isExpired) {
    const expiredMenuItems: MenuItemTypes[] = [
      {
        key: "subscription-section",
        label: "Subscription",
        isTitle: true,
      },
      {
        key: "subscription-billing",
        label: "Subscription & Billing",
        isTitle: false,
        icon: "mgc_diamond_line",
        url: "/subscription",
      },
      {
        key: "payment-details",
        label: "Payment Details",
        isTitle: false,
        icon: "mgc_bill_line",
        url: "/payment-details",
      },
    ];
    return <AppMenu menuItems={expiredMenuItems} />;
  }

  const computedMenuItems = useMemo(() => {
    return filterMenuItems(getMenuItems(counts));
  }, [filterMenuItems, counts]);

  return <AppMenu menuItems={computedMenuItems} />;
};

const HoverMenuToggler = () => {
  const { sideBarType, changeSideBarType } = useLayoutStore();

  function toggleHoverMenu() {
    if (sideBarType === LayoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_HOVER) {
      changeSideBarType(
        LayoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_HOVERACTIVE,
      );
    } else if (
      sideBarType === LayoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_HOVERACTIVE
    ) {
      changeSideBarType(LayoutConstants.SideBarType.LEFT_SIDEBAR_TYPE_HOVER);
    }
  }

  return (
    <button
      id="button-hover-toggle"
      className="absolute top-5 end-2 rounded-full p-1.5"
      onClick={toggleHoverMenu}
    >
      <span className="sr-only">Menu Toggle Button</span>
      <i className="mgc_round_line text-xl"></i>
    </button>
  );
};

const LeftSideBar = ({ isCondensed, hideLogo }: LeftSideBarProps) => {
  const { logoLight, logoDark, logoSm } = useAppLogo();
  const logoUrl = logoLight || logoDark;

  return (
    <React.Fragment>
      <div className="app-menu bg-white dark:bg-gray-850 border-r border-gray-200/80 dark:border-gray-800/80 shadow-xs flex flex-col">
        <Link
          to="/"
          className="logo-box h-[70px] px-5 flex items-center justify-between border-b border-gray-100 dark:border-gray-800/80 transition-colors shrink-0"
        >
          <div className="logo-light flex items-center gap-2.5">
            {logoUrl ? (
              <>
                <img src={logoUrl} className="logo-lg max-h-9 max-w-[190px] object-contain" alt="Logo" />
                <img src={logoUrl} className="logo-sm max-h-8 max-w-[32px] object-contain" alt="Small logo" />
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold shadow-2xs">
                  <i className="mgc_building_2_line text-lg"></i>
                </div>
                <span className="text-base font-bold tracking-tight text-gray-900 dark:text-gray-100">
                  NGO Hub
                </span>
              </div>
            )}
          </div>
          <div className="logo-dark flex items-center gap-2.5">
            {logoUrl ? (
              <>
                <img src={logoUrl} className="logo-lg max-h-9 max-w-[190px] object-contain" alt="Logo" />
                <img src={logoUrl} className="logo-sm max-h-8 max-w-[32px] object-contain" alt="Small logo" />
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold shadow-2xs">
                  <i className="mgc_building_2_line text-lg"></i>
                </div>
                <span className="text-base font-bold tracking-tight text-gray-100">
                  NGO Hub
                </span>
              </div>
            )}
          </div>
        </Link>

        <HoverMenuToggler />

        <SimpleBar className="srcollbar flex-1" id="leftside-menu-container">
          <div className="py-3 px-1">
            <SideBarContent />
          </div>
        </SimpleBar>
      </div>
    </React.Fragment>
  );
};

export default LeftSideBar;
