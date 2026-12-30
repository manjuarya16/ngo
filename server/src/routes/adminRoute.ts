import { Router, Request, Response } from "express";
import adminOrganizationService from "@src/services/adminOrganizationService";
import adminUserService from "@src/services/adminUserService";
import subscriptionService from "@src/services/subscriptionService";
import { EmailTemplateService } from "@src/services/emailTemplateService";
import smtpController from "@src/controllers/smtpController";
import commonService from "@src/services/commonService";
import adminNotificationService from "@src/services/adminNotificationService";
import webhookService from "@src/services/webhookService";
import passportAuth from "@src/passport/passport";
import { checkSuperAdmin } from "@src/common/middleware/checkSuperAdmin";

const adminRouter = Router();
const { jwtAuth } = passportAuth;

// Super Admin Dashboard Summary
adminRouter.get(
  "/dashboard-summary",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.getAdminDashboardSummary(req, res);
  }
);

// Create organization and its first admin user (with trial / custom expiry options)
adminRouter.post(
  "/organizations",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.createOrganization(req, res);
  }
);

// List all organizations with date range & status filters
adminRouter.get(
  "/organizations",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.getOrganizations(req, res);
  }
);

// Single organization detail
adminRouter.get(
  "/organizations/:id",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.getOrganizationById(req, res);
  }
);

// Toggle organization status (activate/suspend)
adminRouter.patch(
  "/organizations/:id/status",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.toggleOrganizationStatus(req, res);
  }
);

// Manually update organization expiry date (automatically recalculates status)
adminRouter.patch(
  "/organizations/:id/expiry",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.updateOrganizationExpiry(req, res);
  }
);

// Super Admin: Trigger / Run daily expiry reminder check
adminRouter.post(
  "/organizations/trigger-expiry-reminders",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.triggerExpiryReminders(req, res);
  }
);

// Impersonate organization admin login
adminRouter.post(
  "/organizations/:id/impersonate",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.impersonateOrganization(req, res);
  }
);

// Update organization details
adminRouter.put(
  "/organizations/:id",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.updateOrganization(req, res);
  }
);

// Delete organization and all associated records
adminRouter.delete(
  "/organizations/:id",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.deleteOrganization(req, res);
  }
);

// Super Admin: Send direct payment link email to organization
adminRouter.post(
  "/organizations/:id/send-payment-link",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.sendOrganizationPaymentLink(req, res);
  }
);

// Subscriptions management list (with Active/Trial/Suspended/Expired tab filters)
adminRouter.get(
  "/subscriptions",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.getSubscriptions(req, res);
  }
);

// Payment history (filterable by organization_id, date, status)
adminRouter.get(
  "/payments",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.getPayments(req, res);
  }
);

// Update pricing tier details
adminRouter.put(
  "/pricing-tiers/:id",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.updatePricingTier(req, res);
  }
);

// Super Admin: Create Razorpay order for an organization
adminRouter.post(
  "/subscriptions/create-order",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    subscriptionService.adminCreateOrder(req, res);
  }
);

// Super Admin: Verify Razorpay payment and activate organization subscription
adminRouter.post(
  "/subscriptions/verify-payment",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    subscriptionService.adminVerifyPayment(req, res);
  }
);

// Super Admin: Record offline/manual payment
adminRouter.post(
  "/payments/record-offline",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminOrganizationService.recordOfflinePayment(req, res);
  }
);

// Super Admin: Global Email Templates
adminRouter.get(
  "/email-templates",
  jwtAuth,
  checkSuperAdmin,
  async (req: Request, res: Response) => {
    try {
      const templates = await EmailTemplateService.getAllTemplates(null);
      res.status(200).json(templates);
    } catch (e) {
      res.status(500).json({ error: "Failed to fetch email templates" });
    }
  }
);

adminRouter.get(
  "/email-templates/:type",
  jwtAuth,
  checkSuperAdmin,
  async (req: Request, res: Response) => {
    try {
      const template = await EmailTemplateService.getTemplateByType(String(req.params.type), null);
      if (!template) return res.status(404).json({ error: "Template not found" });
      res.status(200).json(template);
    } catch (e) {
      res.status(500).json({ error: "Failed to fetch email template" });
    }
  }
);

adminRouter.put(
  "/email-templates/:type",
  jwtAuth,
  checkSuperAdmin,
  async (req: Request, res: Response) => {
    try {
      const { subject, body_html } = req.body;
      if (!subject || !body_html) {
        return res.status(400).json({ error: "Subject and body_html are required" });
      }
      const template = await EmailTemplateService.updateTemplate(String(req.params.type), subject, body_html, null);
      res.status(200).json(template);
    } catch (e) {
      res.status(500).json({ error: "Failed to update email template" });
    }
  }
);

// Super Admin: SMTP Configuration
adminRouter.get(
  "/smtp",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    smtpController.getSettings(req, res);
  }
);

adminRouter.put(
  "/smtp",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    smtpController.updateSettings(req, res);
  }
);

// Super Admin: Global User Management
adminRouter.get(
  "/users/global",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminUserService.getGlobalUsers(req, res);
  }
);

adminRouter.post(
  "/users/:id/impersonate",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminUserService.impersonateUser(req, res);
  }
);

adminRouter.post(
  "/users/:id/reset-password",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminUserService.sendPasswordReset(req, res);
  }
);

adminRouter.put(
  "/users/:id/change-password",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminUserService.adminChangeUserPassword(req, res);
  }
);
// Super Admin: States and Cities for Address Pickers
adminRouter.get(
  "/states",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    commonService.getStates(req, res);
  }
);

adminRouter.get(
  "/cities",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    commonService.getCities(req, res);
  }
);

adminRouter.get(
  "/state-cities",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    commonService.getStateCities(req, res);
  }
);

// Super Admin: Notifications
adminRouter.get(
  "/notifications",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.getNotifications(req, res);
  }
);

adminRouter.patch(
  "/notifications/mark-all-read",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.markAllAsRead(req, res);
  }
);

adminRouter.patch(
  "/notifications/:id/read",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.markAsRead(req, res);
  }
);

adminRouter.patch(
  "/notifications/:id/unread",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.markAsUnread(req, res);
  }
);

adminRouter.delete(
  "/notifications/:id",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.deleteNotification(req, res);
  }
);

adminRouter.delete(
  "/notifications/clear",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.clearNotifications(req, res);
  }
);

// Super Admin: Live Module Badge Counts for Left Sidebar
adminRouter.get(
  "/sidebar-counts",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.getSidebarCounts(req, res);
  }
);

// Super Admin: Mark module notifications as read when opening a module
adminRouter.patch(
  "/notifications/mark-module-read",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    adminNotificationService.markModuleRead(req, res);
  }
);

// Super Admin: Webhook event tracking logs
adminRouter.get(
  "/webhooks",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    webhookService.getWebhookLogs(req, res);
  }
);

// Super Admin: Simulate test webhook event
adminRouter.post(
  "/webhooks/simulate",
  jwtAuth,
  checkSuperAdmin,
  (req: Request, res: Response) => {
    webhookService.simulateTestWebhook(req, res);
  }
);

export default adminRouter;
