import type { Request, Response } from "express";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";

export interface CreateNotificationParams {
  type: 'create_organization' | 'book_trial' | 'create_trial_org' | 'payment_received' | 'subscription_updated' | 'pricing_tier_updated' | string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  link?: string;
}

/**
 * Utility helper to create an admin notification from any service asynchronously.
 * Never throws to avoid interrupting the main business flow.
 */
export async function createAdminNotification({
  type,
  title,
  message,
  metadata = {},
  link
}: CreateNotificationParams): Promise<void> {
  try {
    await pool.query(
      `SELECT * FROM public.fn_create_admin_notification($1, $2, $3, $4, $5)`,
      [type, title, message, JSON.stringify(metadata), link || null]
    );
  } catch (error) {
    console.error("Failed to create admin notification:", error);
  }
}

const adminNotificationService = {
  /**
   * Get all notifications and unread count for Super Admin
   */
  getNotifications: async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 30;
      const offset = parseInt(req.query.offset as string) || 0;
      const unreadOnly = req.query.unread_only === "true" || req.query.unread_only === "1" || req.query.unread_only === undefined;

      const [listResult, countResult] = await Promise.all([
        pool.query(`SELECT * FROM public.fn_get_admin_notifications($1, $2, $3)`, [limit, offset, unreadOnly]),
        pool.query(`SELECT public.fn_get_admin_unread_notification_count() AS unread_count`)
      ]);

      const notifications = listResult.rows;
      const unreadCount = countResult.rows[0]?.unread_count ?? 0;

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          notifications,
          unreadCount
        }
      });
    } catch (error: any) {
      console.error("Error fetching admin notifications:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch notifications",
        error: error.message
      });
    }
  },

  /**
   * Mark a single notification as read
   */
  markAsRead: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Notification ID is required"
        });
      }

      await pool.query(`SELECT public.fn_mark_admin_notification_read($1)`, [id]);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Notification marked as read"
      });
    } catch (error: any) {
      console.error("Error marking notification as read:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to mark notification as read",
        error: error.message
      });
    }
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async (req: Request, res: Response) => {
    try {
      await pool.query(`SELECT public.fn_mark_all_admin_notifications_read()`);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "All notifications marked as read"
      });
    } catch (error: any) {
      console.error("Error marking all notifications as read:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to mark all notifications as read",
        error: error.message
      });
    }
  },

  /**
   * Mark a single notification as unread
   */
  markAsUnread: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Notification ID is required"
        });
      }

      await pool.query(`SELECT public.fn_mark_admin_notification_unread($1)`, [id]);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Notification marked as unread"
      });
    } catch (error: any) {
      console.error("Error marking notification as unread:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to mark notification as unread",
        error: error.message
      });
    }
  },

  /**
   * Delete a single notification
   */
  deleteNotification: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Notification ID is required"
        });
      }

      await pool.query(`SELECT public.fn_delete_admin_notification_by_id($1)`, [id]);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Notification deleted successfully"
      });
    } catch (error: any) {
      console.error("Error deleting notification:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to delete notification",
        error: error.message
      });
    }
  },

  /**
   * Clear all notifications
   */
  clearNotifications: async (req: Request, res: Response) => {
    try {
      await pool.query(`SELECT public.fn_clear_admin_notifications()`);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "All notifications cleared"
      });
    } catch (error: any) {
      console.error("Error clearing notifications:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to clear notifications",
        error: error.message
      });
    }
  },

  /**
   * Super Admin: Get live new/unread module badge counts (only new received unread items)
   */
  getSidebarCounts: async (_req: Request, res: Response) => {
    try {
      const [demoRes, orgRes, paymentRes, notifRes] = await Promise.all([
        pool.query(`
          SELECT COUNT(*)::INT AS count 
          FROM public.admin_notifications 
          WHERE (type = 'book_trial' OR link = '/admin/demos' OR link = '/admin/demo-requests') 
            AND is_read = FALSE
        `),
        pool.query(`
          SELECT COUNT(*)::INT AS count 
          FROM public.admin_notifications 
          WHERE (type IN ('create_organization', 'create_trial_org') OR link = '/admin/organizations') 
            AND is_read = FALSE
        `),
        pool.query(`
          SELECT COUNT(*)::INT AS count 
          FROM public.admin_notifications 
          WHERE (type IN ('payment_received', 'payment_done') OR link = '/admin/payments') 
            AND is_read = FALSE
        `),
        pool.query(`SELECT public.fn_get_admin_unread_notification_count() AS count`)
      ]);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          demos: demoRes.rows[0]?.count ?? 0,
          organizations: orgRes.rows[0]?.count ?? 0,
          payments: paymentRes.rows[0]?.count ?? 0,
          notifications: notifRes.rows[0]?.count ?? 0,
        }
      });
    } catch (error: any) {
      console.error("Error fetching sidebar counts:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch sidebar counts",
        error: error.message
      });
    }
  },

  /**
   * Super Admin: Mark all notifications of a specific module as read when visiting that module
   */
  markModuleRead: async (req: Request, res: Response) => {
    try {
      const { module } = req.body;
      if (!module) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Module identifier is required",
        });
      }

      let condition = "";
      if (module === "demos" || module === "demo-requests" || module === "admin-demos") {
        condition = "type = 'book_trial' OR link = '/admin/demos' OR link = '/admin/demo-requests'";
      } else if (module === "organizations" || module === "admin-organizations") {
        condition = "type IN ('create_organization', 'create_trial_org') OR link = '/admin/organizations'";
      } else if (module === "payments" || module === "admin-payments") {
        condition = "type IN ('payment_received', 'payment_done') OR link = '/admin/payments'";
      } else if (module === "subscriptions" || module === "admin-subscriptions") {
        condition = "type = 'subscription_updated' OR link = '/admin/subscriptions'";
      } else if (module === "all") {
        condition = "is_read = FALSE";
      } else {
        condition = `link = '/admin/${module}'`;
      }

      const result = await pool.query(
        `UPDATE public.admin_notifications SET is_read = TRUE WHERE (${condition}) AND is_read = FALSE RETURNING id`
      );

      const unreadCountRes = await pool.query(`SELECT public.fn_get_admin_unread_notification_count() AS count`);

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Marked ${result.rowCount} notifications as read for ${module}`,
        updatedCount: result.rowCount,
        unreadTotal: unreadCountRes.rows[0]?.count ?? 0,
      });
    } catch (error: any) {
      console.error("Error marking module notifications as read:", error);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to mark module notifications as read",
        error: error.message
      });
    }
  }
};

export default adminNotificationService;
