import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { PageBreadcrumb } from "../../components";
import { PaginationControls } from "../../components/PaginationControls";

import useAdminSidebarStore from "../../store/adminSidebarStore";

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  metadata: Record<string, any>;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

const SuperAdminNotifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "read">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 15;

  /**
   * Fetch notifications from API
   */
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      // unread_only=false to get full history
      const response = await adminApi.get("/admin/notifications?limit=200&unread_only=false");
      if (response.data && response.data.success) {
        setNotifications(response.data.data.notifications || []);
        setUnreadCount(Number(response.data.data.unreadCount) || 0);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  /**
   * Format relative time
   */
  function timeSince(dateString?: string | Date | null) {
    if (!dateString) return "just now";
    try {
      const date = typeof dateString === "object" ? dateString : new Date(dateString);
      if (isNaN(date.getTime())) return "recently";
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
    } catch {
      return "recently";
    }
  }

  function getNotificationStyle(type: string) {
    switch (type) {
      case "create_organization":
        return {
          icon: "mgc_building_2_line",
          bgColor: "bg-emerald-500",
          textColor: "text-emerald-500",
          badgeBg: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
          badge: "Organization Created",
        };
      case "create_trial_org":
        return {
          icon: "mgc_rocket_line",
          bgColor: "bg-blue-500",
          textColor: "text-blue-500",
          badgeBg: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
          badge: "Trial Org",
        };
      case "book_trial":
        return {
          icon: "mgc_calendar_line",
          bgColor: "bg-amber-500",
          textColor: "text-amber-500",
          badgeBg: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
          badge: "Demo Request",
        };
      case "payment_received":
        return {
          icon: "mgc_wallet_3_line",
          bgColor: "bg-purple-500",
          textColor: "text-purple-500",
          badgeBg: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800",
          badge: "Payment Received",
        };
      case "subscription_updated":
        return {
          icon: "mgc_time_line",
          bgColor: "bg-indigo-500",
          textColor: "text-indigo-500",
          badgeBg: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800",
          badge: "Subscription Updated",
        };
      case "pricing_tier_updated":
        return {
          icon: "mgc_price_tag_3_line",
          bgColor: "bg-pink-500",
          textColor: "text-pink-500",
          badgeBg: "bg-pink-50 dark:bg-pink-950/40 text-pink-700 dark:text-pink-400 border-pink-200 dark:border-pink-800",
          badge: "Pricing Tier",
        };
      default:
        return {
          icon: "mgc_notification_line",
          bgColor: "bg-gray-500",
          textColor: "text-gray-500",
          badgeBg: "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700",
          badge: "Notification",
        };
    }
  }

  const getTargetLink = (item: NotificationItem) => {
    if (item.link) {
      if (item.link === "/admin/demo-requests") return "/admin/demos";
      return item.link;
    }
    if (item.type === "book_trial") return "/admin/demos";
    if (item.type === "create_organization" || item.type === "create_trial_org") return "/admin/organizations";
    if (item.type === "payment_received" || item.type === "payment_done") return "/admin/payments";
    if (item.type === "subscription_updated") return "/admin/subscriptions";
    return null;
  };

  /**
   * Mark single notification as read / unread
   */
  const handleToggleRead = async (item: NotificationItem, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (item.is_read) {
        await adminApi.patch(`/admin/notifications/${item.id}/unread`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: false } : n))
        );
        setUnreadCount((prev) => prev + 1);
      } else {
        await adminApi.patch(`/admin/notifications/${item.id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      useAdminSidebarStore.getState().fetchCounts();
    } catch (error) {
      console.error("Error toggling notification status:", error);
    }
  };

  /**
   * Delete single notification
   */
  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const result = await Swal.fire({
      title: "Delete Notification?",
      text: "Are you sure you want to remove this notification permanently?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
    });

    if (result.isConfirmed) {
      try {
        await adminApi.delete(`/admin/notifications/${id}`);
        const target = notifications.find((n) => n.id === id);
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        if (target && !target.is_read) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
        useAdminSidebarStore.getState().fetchCounts();
        Swal.fire({
          icon: "success",
          title: "Deleted",
          text: "Notification removed.",
          timer: 1000,
          showConfirmButton: false,
        });
      } catch (error) {
        console.error("Error deleting notification:", error);
      }
    }
  };

  /**
   * Mark all as read
   */
  const handleMarkAllRead = async () => {
    try {
      await adminApi.patch("/admin/notifications/mark-all-read");
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      useAdminSidebarStore.getState().fetchCounts();
      Swal.fire({
        icon: "success",
        title: "Success",
        text: "All notifications marked as read.",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Error marking all read:", error);
    }
  };

  /**
   * Clear all notifications
   */
  const handleClearAll = async () => {
    const result = await Swal.fire({
      title: "Clear All Notifications?",
      text: "This will permanently remove all notification records.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, clear all",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
    });

    if (result.isConfirmed) {
      try {
        await adminApi.delete("/admin/notifications/clear");
        setNotifications([]);
        setUnreadCount(0);
        useAdminSidebarStore.getState().fetchCounts();
        Swal.fire({
          icon: "success",
          title: "Cleared",
          text: "All notifications cleared.",
          timer: 1200,
          showConfirmButton: false,
        });
      } catch (error) {
        console.error("Error clearing notifications:", error);
      }
    }
  };

  /**
   * Filtered items
   */
  const filteredNotifications = notifications.filter((item) => {
    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchMsg = item.message?.toLowerCase().includes(q);
      const matchType = item.type?.toLowerCase().includes(q);
      if (!matchTitle && !matchMsg && !matchType) return false;
    }

    // Status filter
    if (statusFilter === "unread" && item.is_read) return false;
    if (statusFilter === "read" && !item.is_read) return false;

    // Type filter
    if (typeFilter !== "all" && item.type !== typeFilter) return false;

    return true;
  });

  const totalPages = Math.ceil(filteredNotifications.length / pageSize) || 1;
  const paginatedNotifications = filteredNotifications.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <>
      <PageBreadcrumb title="Super Admin Notifications" name="Notifications" />

      {/* Header Stats & Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h4 className="text-xl font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <i className="mgc_notification_line text-2xl text-primary"></i>
            Super Admin Notifications Center
          </h4>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Complete real-time audit logs of organization creations, demo bookings, trials, payments, and plan updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="btn btn-sm bg-primary text-white hover:bg-primary/90 flex items-center gap-1.5 shadow-sm"
            >
              <i className="mgc_check_circle_line text-base"></i>
              Mark All as Read
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              className="btn btn-sm bg-danger/10 text-danger hover:bg-danger hover:text-white flex items-center gap-1.5 transition-colors"
            >
              <i className="mgc_delete_2_line text-base"></i>
              Clear All
            </button>
          )}

          <button
            onClick={fetchNotifications}
            className="btn btn-sm border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-1.5"
            title="Refresh list"
          >
            <i className={`mgc_refresh_3_line text-base ${loading ? "animate-spin" : ""}`}></i>
            Refresh
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xs border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-2 border-b lg:border-b-0 border-gray-200 dark:border-gray-700 pb-3 lg:pb-0">
            <button
              onClick={() => { setStatusFilter("all"); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                statusFilter === "all"
                  ? "bg-primary text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => { setStatusFilter("unread"); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === "unread"
                  ? "bg-primary text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              Unread
              {unreadCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-xs font-bold ${
                  statusFilter === "unread" ? "bg-white text-primary" : "bg-danger text-white"
                }`}>
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => { setStatusFilter("read"); setCurrentPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                statusFilter === "read"
                  ? "bg-primary text-white shadow-xs"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
            >
              Read ({Math.max(0, notifications.length - unreadCount)})
            </button>
          </div>

          {/* Type Filter & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
              className="text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 py-1.5 px-3 focus:ring-primary focus:border-primary"
            >
              <option value="all">All Event Types</option>
              <option value="create_organization">Organization Created</option>
              <option value="create_trial_org">Trial Org Created</option>
              <option value="book_trial">Demo Booking Request</option>
              <option value="payment_received">Payment Received</option>
              <option value="subscription_updated">Subscription Updated</option>
              <option value="pricing_tier_updated">Pricing Tier Updated</option>
            </select>

            <div className="relative min-w-[240px]">
              <input
                type="text"
                placeholder="Search notifications..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 pl-9 pr-3 py-1.5 focus:ring-primary focus:border-primary"
              />
              <i className="mgc_search_line absolute left-3 top-2.5 text-gray-400 text-base"></i>
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-2 text-gray-400 hover:text-gray-600"
                >
                  <i className="mgc_close_line text-base"></i>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-12 border border-gray-200 dark:border-gray-700 text-center">
            <div className="inline-block animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mb-3"></div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">Loading notifications...</p>
          </div>
        ) : paginatedNotifications.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-12 border border-gray-200 dark:border-gray-700 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-700/60 flex items-center justify-center mx-auto mb-3">
              <i className="mgc_notification_off_line text-3xl text-gray-400"></i>
            </div>
            <h5 className="text-base font-semibold text-gray-700 dark:text-gray-200">No Notifications Found</h5>
            <p className="text-sm text-gray-400 mt-1 max-w-md mx-auto">
              {search || statusFilter !== "all" || typeFilter !== "all"
                ? "No notifications match your active search and filter criteria."
                : "There are currently no notification events logged."}
            </p>
            {(search || statusFilter !== "all" || typeFilter !== "all") && (
              <button
                onClick={() => { setSearch(""); setStatusFilter("all"); setTypeFilter("all"); }}
                className="mt-4 px-4 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          paginatedNotifications.map((item) => {
            const style = getNotificationStyle(item.type);
            const destination = getTargetLink(item);
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (destination) navigate(destination);
                }}
                className={`group rounded-xl border p-4 transition-all duration-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer ${
                  !item.is_read
                    ? "bg-white dark:bg-gray-800 border-primary/30 shadow-xs ring-1 ring-primary/10 hover:border-primary"
                    : "bg-gray-50/70 dark:bg-gray-850 border-gray-200 dark:border-gray-700/70 opacity-90 hover:opacity-100 hover:bg-white dark:hover:bg-gray-800"
                }`}
              >
                {/* Left side: Icon + Content */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl ${style.bgColor} text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5`}
                  >
                    <i className={`${style.icon} text-xl`}></i>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${style.badgeBg}`}>
                        {style.badge}
                      </span>
                      {!item.is_read && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                          NEW
                        </span>
                      )}
                      <span className="text-xs text-gray-400 dark:text-gray-400">
                        {timeSince(item.created_at)} • {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>

                    <h5 className={`text-sm font-semibold mb-1 ${!item.is_read ? "text-gray-900 dark:text-gray-100 font-bold" : "text-gray-700 dark:text-gray-300"}`}>
                      {item.title}
                    </h5>

                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed max-w-4xl">
                      {item.message}
                    </p>
                  </div>
                </div>

                {/* Right side: Actions */}
                <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                  {destination && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(destination);
                      }}
                      className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-600 hover:text-white dark:text-sky-400 dark:hover:bg-sky-600 transition inline-flex items-center justify-center gap-1 text-xs font-semibold px-2.5"
                      title="Open destination page"
                    >
                      <span>View</span>
                      <i className="mgc_arrow_right_line"></i>
                    </button>
                  )}

                  <button
                    onClick={(e) => handleToggleRead(item, e)}
                    className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-600 hover:text-white dark:text-indigo-400 dark:hover:bg-indigo-600 transition inline-flex items-center justify-center"
                    title={item.is_read ? "Mark as unread" : "Mark as read"}
                  >
                    <i className={item.is_read ? "mgc_mail_unread_line text-base" : "mgc_check_line text-base"}></i>
                  </button>

                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600 transition inline-flex items-center justify-center"
                    title="Delete notification"
                  >
                    <i className="mgc_delete_line text-base"></i>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {!loading && filteredNotifications.length > pageSize && (
        <div className="mt-6 flex justify-end">
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            startIndex={(currentPage - 1) * pageSize}
            itemsPerPage={pageSize}
            itemsOnPage={paginatedNotifications.length}
            totalItems={filteredNotifications.length}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      )}
    </>
  );
};

export default SuperAdminNotifications;
