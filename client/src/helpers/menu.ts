import { MENU_ITEMS, MenuItemTypes } from "../constants/menu";

export interface SidebarBadgeCounts {
  demos?: number;
  organizations?: number;
  payments?: number;
  notifications?: number;
}

const getMenuItems = (counts?: SidebarBadgeCounts) => {
  const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
  const isSuperAdmin = (!isImpersonating && !!sessionStorage.getItem("super_admin_session")) || window.location.pathname.startsWith("/admin");

  if (isSuperAdmin) {
    return [
      {
        key: "admin-section-header",
        label: "Super Admin Suite",
        isTitle: true,
      },
      {
        key: "admin-dashboard",
        label: "Dashboard",
        isTitle: false,
        icon: "mgc_home_3_line",
        url: "/admin/dashboard",
      },
      {
        key: "admin-organizations",
        label: "Organizations",
        isTitle: false,
        icon: "mgc_building_1_line",
        url: "/admin/organizations",
        badge:
          counts?.organizations && counts.organizations > 0
            ? {
                variant: "bg-emerald-500",
                text: counts.organizations > 99 ? "99+" : counts.organizations,
              }
            : undefined,
      },
      {
        key: "admin-domains",
        label: "Domains & Subdomains",
        isTitle: false,
        icon: "mgc_world_line",
        url: "/admin/domains",
      },
      {
        key: "admin-subscriptions",
        label: "Subscriptions",
        isTitle: false,
        icon: "mgc_diamond_line",
        url: "/admin/subscriptions",
      },
      {
        key: "admin-payments",
        label: "Payment Details",
        isTitle: false,
        icon: "mgc_bill_line",
        url: "/admin/payments",
        badge:
          counts?.payments && counts.payments > 0
            ? {
                variant: "bg-purple-500",
                text: counts.payments > 99 ? "99+" : counts.payments,
              }
            : undefined,
      },
      {
        key: "admin-users",
        label: "Users",
        isTitle: false,
        icon: "mgc_group_line",
        url: "/admin/users",
      },
      {
        key: "admin-roles",
        label: "Roles",
        isTitle: false,
        icon: "mgc_safe_shield_line",
        url: "/admin/roles",
      },
      {
        key: "admin-access-management",
        label: "Access Management",
        isTitle: false,
        icon: "mgc_lock_key_line",
        url: "/admin/access-management",
      },
      {
        key: "admin-demos",
        label: "Demo Requests",
        isTitle: false,
        icon: "mgc_calendar_line",
        url: "/admin/demos",
        badge:
          counts?.demos && counts.demos > 0
            ? {
                variant: "bg-amber-500",
                text: counts.demos > 99 ? "99+" : counts.demos,
              }
            : undefined,
      },
      {
        key: "admin-pricing",
        label: "Pricing Tiers",
        isTitle: false,
        icon: "mgc_tag_2_line",
        url: "/admin/pricing",
      },
      {
        key: "admin-email-templates",
        label: "Email Templates",
        isTitle: false,
        icon: "mgc_document_line",
        url: "/admin/email-templates",
      },
      {
        key: "admin-smtp",
        label: "SMTP Configuration",
        isTitle: false,
        icon: "mgc_mail_send_line",
        url: "/admin/smtp",
      },
      {
        key: "admin-notifications",
        label: "Notifications",
        isTitle: false,
        icon: "mgc_notification_line",
        url: "/admin/notifications",
        badge:
          counts?.notifications && counts.notifications > 0
            ? {
                variant: "bg-rose-500",
                text: counts.notifications > 99 ? "99+" : counts.notifications,
              }
            : undefined,
      },
    ];
  }

  // NOTE - You can fetch from server and return here as well
  return MENU_ITEMS;
};

const findAllParent = (
  menuItems: MenuItemTypes[],
  menuItem: MenuItemTypes
): string[] => {
  let parents: string[] = [];
  const parent = findMenuItem(menuItems, menuItem.parentKey);

  if (parent) {
    parents.push(parent.key);
    if (parent.parentKey) {
      parents = [...parents, ...findAllParent(menuItems, parent)];
    }
  }
  return parents;
}

const findMenuItem = (
  menuItems: MenuItemTypes[] | undefined,
  menuItemKey: MenuItemTypes['key'] | undefined
): MenuItemTypes | null => {
  if (menuItems && menuItemKey) {
    for (let i = 0; i < menuItems.length; i++) {
      if (menuItems[i].key === menuItemKey) {
        return menuItems[i];
      }
      const found = findMenuItem(menuItems[i].children, menuItemKey);
      if (found) return found;
    }
  }
  return null;
}

export { getMenuItems, findAllParent, findMenuItem, };