import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import SimpleBar from "simplebar-react";
import { PopoverLayout } from "./HeadlessUI";
import adminApi from "../lib/adminApi";
import useAdminSidebarStore from "../store/adminSidebarStore";

export interface NotificationItemData {
  id: number | string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  link?: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationDropDownProps {
  notifications?: any[];
}

const NotificationDropdown = ({ notifications: propNotifications }: NotificationDropDownProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState<"unread" | "all">("unread");
  const [notifications, setNotifications] = useState<NotificationItemData[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const getIsSuperAdmin = () => {
    if (typeof window === "undefined") return false;
    const isImpersonating = sessionStorage.getItem("impersonation_active") === "true";
    if (isImpersonating) return false;
    return (
      !!sessionStorage.getItem("super_admin_session") ||
      !!localStorage.getItem("super_admin_session") ||
      window.location.pathname.startsWith("/admin")
    );
  };

  const isSuperAdmin = getIsSuperAdmin();

  /**
   * Fetch Super Admin notifications
   */
  const fetchAdminNotifications = useCallback(async (tab?: "unread" | "all") => {
    if (!getIsSuperAdmin()) return;
    const currentTab = tab || activeTab;
    try {
      const unreadOnly = currentTab === "unread";
      const response = await adminApi.get(`/admin/notifications?limit=30&unread_only=${unreadOnly}`);
      if (response.data && response.data.success) {
        setNotifications(response.data.data.notifications || []);
        setUnreadCount(Number(response.data.data.unreadCount) || 0);
      }
    } catch (error) {
      console.error("Failed to fetch admin notifications:", error);
    }
  }, [activeTab]);

  // Initial load and polling
  useEffect(() => {
    if (isSuperAdmin) {
      fetchAdminNotifications();
      // Poll every 25 seconds for real-time background sync
      const interval = setInterval(() => {
        fetchAdminNotifications();
      }, 25000);
      return () => clearInterval(interval);
    } else if (propNotifications && propNotifications.length > 0) {
      setNotifications(
        propNotifications.map((n) => ({
          id: n.id,
          type: "system",
          title: n.text,
          message: n.subText,
          is_read: false,
          created_at: n.createdAt ? new Date(n.createdAt).toISOString() : new Date().toISOString(),
        }))
      );
    }
  }, [isSuperAdmin, fetchAdminNotifications, propNotifications, location.pathname]);

  // Handle Tab Switch inside Dropdown
  const handleTabChange = (tab: "unread" | "all") => {
    setActiveTab(tab);
    fetchAdminNotifications(tab);
  };

  /**
   * Format relative time
   */
  function timeSince(dateString: string | Date) {
    const date = typeof dateString === "object" ? dateString : new Date(dateString);
    const seconds = Math.floor((new Date().valueOf() - date.valueOf()) / 1000);

    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo ago`;
    return `${Math.floor(days / 365)}y ago`;
  }

  /**
   * Get icon and background styling according to notification event type
   */
  function getNotificationStyle(type: string) {
    switch (type) {
      case "create_organization":
        return {
          icon: "mgc_building_2_line",
          bgColor: "bg-emerald-500",
          textColor: "text-emerald-600 dark:text-emerald-400",
          badge: "Organization",
        };
      case "create_trial_org":
        return {
          icon: "mgc_rocket_line",
          bgColor: "bg-blue-500",
          textColor: "text-blue-600 dark:text-blue-400",
          badge: "Trial Org",
        };
      case "book_trial":
        return {
          icon: "mgc_calendar_line",
          bgColor: "bg-amber-500",
          textColor: "text-amber-600 dark:text-amber-400",
          badge: "Demo Request",
        };
      case "payment_received":
        return {
          icon: "mgc_wallet_3_line",
          bgColor: "bg-purple-500",
          textColor: "text-purple-600 dark:text-purple-400",
          badge: "Payment",
        };
      case "subscription_updated":
        return {
          icon: "mgc_time_line",
          bgColor: "bg-indigo-500",
          textColor: "text-indigo-600 dark:text-indigo-400",
          badge: "Subscription",
        };
      case "pricing_tier_updated":
        return {
          icon: "mgc_price_tag_3_line",
          bgColor: "bg-pink-500",
          textColor: "text-pink-600 dark:text-pink-400",
          badge: "Pricing Tier",
        };
      default:
        return {
          icon: "mgc_notification_line",
          bgColor: "bg-gray-500",
          textColor: "text-gray-600 dark:text-gray-400",
          badge: "Notice",
        };
    }
  }

  /**
   * Resolve target link for notification
   */
  const getTargetLink = (notif: NotificationItemData) => {
    if (notif.link) {
      if (notif.link === "/admin/demo-requests") return "/admin/demos";
      return notif.link;
    }
    if (notif.type === "book_trial") return "/admin/demos";
    if (notif.type === "create_organization" || notif.type === "create_trial_org") return "/admin/organizations";
    if (notif.type === "payment_received" || notif.type === "payment_done") return "/admin/payments";
    if (notif.type === "subscription_updated") return "/admin/subscriptions";
    return null;
  };

  /**
   * Mark single notification as read, remove from unread tab if applicable, and navigate
   */
  const handleItemClick = async (notif: NotificationItemData) => {
    if (activeTab === "unread") {
      // In unread tab: instantly hide read notification
      setNotifications((prev) => prev.filter((item) => item.id !== notif.id));
    } else {
      // In all tab: mark read in place
      setNotifications((prev) =>
        prev.map((item) => (item.id === notif.id ? { ...item, is_read: true } : item))
      );
    }

    if (!notif.is_read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
      useAdminSidebarStore.getState().decrementNotificationCount();
    }

    if (isSuperAdmin && !notif.is_read) {
      try {
        await adminApi.patch(`/admin/notifications/${notif.id}/read`);
      } catch (err) {
        console.error("Error marking notification as read:", err);
      }
    }

    const destination = getTargetLink(notif);
    if (destination) {
      navigate(destination);
    }
  };

  /**
   * Mark all notifications as read
   */
  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    if (activeTab === "unread") {
      setNotifications([]);
    } else {
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    }
    setUnreadCount(0);
    useAdminSidebarStore.getState().fetchCounts();
    try {
      await adminApi.patch("/admin/notifications/mark-all-read");
    } catch (err) {
      console.error("Error marking all as read:", err);
    }
  };

  /**
   * Clear all notifications
   */
  const handleClearAll = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setNotifications([]);
    setUnreadCount(0);
    useAdminSidebarStore.getState().fetchCounts();
    try {
      await adminApi.delete("/admin/notifications/clear");
    } catch (err) {
      console.error("Error clearing notifications:", err);
    }
  };

  const PopoverToggler = () => {
    return (
      <div className="relative cursor-pointer">
        <span className="sr-only">View notifications</span>
        <span className="flex items-center justify-center h-7 w-7 text-gray-700 dark:text-gray-200 hover:text-primary transition-colors">
          <i className="mgc_notification_line text-2xl"></i>
        </span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-gray-800">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="relative md:flex hidden">
      <PopoverLayout
        placement="bottom-end"
        menuClass=""
        toggler={<PopoverToggler />}
        togglerClass="nav-link p-2"
      >
        <div className="w-88 md:w-96 z-50 mt-2 transition-[margin,opacity] duration-300 bg-white dark:bg-gray-800 shadow-2xl border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          {/* Header */}
          <div className="p-3.5 bg-gray-50/90 dark:bg-gray-750 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <h6 className="text-sm font-bold text-gray-800 dark:text-gray-100">
                  Notifications
                </h6>
                {unreadCount > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-danger/10 text-danger font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-primary hover:underline font-semibold cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="text-xs text-gray-400 hover:text-danger hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Unread vs All Tabs */}
            {isSuperAdmin && (
              <div className="flex items-center gap-1.5 p-0.5 bg-gray-200/70 dark:bg-gray-700 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => handleTabChange("unread")}
                  className={`flex-1 py-1 px-2 rounded-md transition-all text-center ${
                    activeTab === "unread"
                      ? "bg-white dark:bg-gray-800 text-primary shadow-xs font-bold"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                  }`}
                >
                  Unread ({unreadCount})
                </button>
                <button
                  onClick={() => handleTabChange("all")}
                  className={`flex-1 py-1 px-2 rounded-md transition-all text-center ${
                    activeTab === "all"
                      ? "bg-white dark:bg-gray-800 text-primary shadow-xs font-bold"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                  }`}
                >
                  All History
                </button>
              </div>
            )}
          </div>

          {/* List */}
          <SimpleBar className="max-h-96 min-h-[140px] divide-y divide-gray-100 dark:divide-gray-700/60">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-gray-400">
                <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mb-2">
                  <i className="mgc_notification_off_line text-2xl text-gray-400"></i>
                </div>
                <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                  {activeTab === "unread" ? "All caught up!" : "No notifications"}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {activeTab === "unread"
                    ? "No unread notifications right now."
                    : "Events will appear here as they occur."}
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const style = getNotificationStyle(item.type);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/40 ${
                      !item.is_read
                        ? "bg-blue-50/40 dark:bg-blue-900/10 font-medium"
                        : "bg-white dark:bg-gray-800 opacity-80 hover:opacity-100"
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className={`flex-shrink-0 w-9 h-9 rounded-full ${style.bgColor} text-white flex items-center justify-center shadow-xs mt-0.5`}
                    >
                      <i className={`${style.icon} text-lg`}></i>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className={`text-xs truncate ${!item.is_read ? "font-bold text-gray-900 dark:text-gray-100" : "font-semibold text-gray-700 dark:text-gray-300"}`}>
                          {item.title}
                        </span>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap">
                          {timeSince(item.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${style.textColor}`}
                        >
                          {style.badge}
                        </span>
                        {!item.is_read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block"></span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </SimpleBar>

          {/* Footer Navigation */}
          {isSuperAdmin && (
            <div className="p-2.5 border-t border-gray-200 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-750 flex items-center justify-between">
              <button
                onClick={() => navigate("/admin/notifications")}
                className="text-xs text-primary font-bold hover:underline flex items-center gap-1 mx-auto"
              >
                <span>See All Notifications (Full History)</span>
                <i className="mgc_arrow_right_line"></i>
              </button>
            </div>
          )}
        </div>
      </PopoverLayout>
    </div>
  );
};

export default NotificationDropdown;
