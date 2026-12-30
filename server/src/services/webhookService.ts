import type { Request, Response } from "express";
import crypto from "crypto";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { createAdminNotification } from "@src/services/adminNotificationService";

export const webhookService = {
  /**
   * Handle incoming Razorpay webhook events using PostgreSQL stored procedures
   */
  handleRazorpayWebhook: async (req: Request, res: Response) => {
    let logId: number | null = null;
    const rawPayload = req.body || {};
    const eventType = rawPayload.event || req.headers["x-razorpay-event-name"] || "unknown.event";
    const eventId = rawPayload.payload?.payment?.entity?.id || rawPayload.id || `evt_${Date.now()}`;

    try {
      // 1. Lifecycle State: CAPTURED (via stored procedure)
      const insertLogRes = await pool.query(
        `SELECT public.fn_saas_webhook_log_capture($1, $2, 'razorpay', $3) AS log_id`,
        [eventId, eventType, JSON.stringify(rawPayload)]
      );
      logId = Number(insertLogRes.rows[0]?.log_id);

      // 2. Lifecycle State: PROCESSING (via stored procedure)
      if (logId) {
        await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Processing', NULL, NULL, NULL, NULL, NULL, NULL)`,
          [logId]
        );
      }

      // 3. Signature verification if webhook secret is configured
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      const signature = req.headers["x-razorpay-signature"] as string;

      if (webhookSecret && signature) {
        const expectedSignature = crypto
          .createHmac("sha256", webhookSecret)
          .update(JSON.stringify(rawPayload))
          .digest("hex");

        if (expectedSignature !== signature) {
          throw new Error("Invalid Razorpay webhook signature verification");
        }
      }

      // 4. Handle specific event types
      if (eventType === "payment.captured" || eventType === "order.paid" || eventType === "payment.authorized") {
        const paymentEntity = rawPayload.payload?.payment?.entity || rawPayload.entity || {};
        const notes = paymentEntity.notes || rawPayload.payload?.order?.entity?.notes || {};
        const rawAmount = paymentEntity.amount ? Number(paymentEntity.amount) / 100 : Number(notes.amount || 0);
        const currency = (paymentEntity.currency || notes.currency || "INR").toUpperCase();
        const razorpayPaymentId = paymentEntity.id || eventId;
        const razorpayOrderId = paymentEntity.order_id || rawPayload.payload?.order?.entity?.id || null;

        // Extract organization identifier from notes or order
        let orgId = Number(notes.organization_id || notes.org_id || 0);
        const orgSlug = notes.slug || notes.organization_slug;
        const planCode = notes.plan_code || "starter";

        if (!orgId && orgSlug) {
          const orgLookup = await pool.query(
            "SELECT id, name FROM public.organizations WHERE slug = $1 LIMIT 1",
            [orgSlug]
          );
          if (orgLookup.rows.length > 0) {
            orgId = orgLookup.rows[0].id;
          }
        }

        if (orgId) {
          // Fetch organization name
          const orgRes = await pool.query(
            "SELECT id, name, slug FROM public.organizations WHERE id = $1 LIMIT 1",
            [orgId]
          );
          const orgName = orgRes.rows[0]?.name || `Org #${orgId}`;

          // Execute subscription payment processing & invoice generation via stored procedure
          const processRes = await pool.query(
            "SELECT * FROM public.fn_process_subscription_payment($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
            [
              orgId,
              planCode,
              rawAmount > 0 ? rawAmount : 9999,
              currency,
              "Razorpay Webhook",
              razorpayOrderId,
              razorpayPaymentId,
              signature || null,
              null,
              `Automated Webhook Capture: ${eventType}`,
              null,
            ]
          );

          const processRow = processRes.rows[0];
          const invoiceNum = processRow?.invoice_number || `INV-${Date.now()}`;

          // 5. Lifecycle State: SUCCESS (via stored procedure)
          if (logId) {
            await pool.query(
              `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', $2, $3, $4, $5, $6, NULL)`,
              [logId, orgId, orgName, rawAmount, currency, invoiceNum]
            );
          }

          // Dispatch Super Admin Notification
          createAdminNotification({
            type: "payment_received",
            title: "Webhook: Payment Captured & Provisioned",
            message: `Webhook event "${eventType}" successfully processed for "${orgName}". Invoice #${invoiceNum} generated for ${currency} ${rawAmount}.`,
            metadata: {
              organization_id: orgId,
              organization_name: orgName,
              amount: rawAmount,
              currency,
              invoice_number: invoiceNum,
              event_type: eventType,
            },
            link: "/admin/payments",
          });
        } else {
          // Event captured without direct organization association
          if (logId) {
            await pool.query(
              `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', NULL, NULL, $2, $3, NULL, NULL)`,
              [logId, rawAmount, currency]
            );
          }
        }
      } else if (eventType === "payment.failed") {
        const paymentEntity = rawPayload.payload?.payment?.entity || {};
        const errorDesc = paymentEntity.error_description || "Payment failed or was declined at payment gateway.";

        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, $2)`,
            [logId, errorDesc]
          );
        }

        createAdminNotification({
          type: "subscription_updated",
          title: "Webhook: Payment Failed",
          message: `Webhook received failed payment notification: ${errorDesc}`,
          metadata: { event_type: eventType, error: errorDesc },
          link: "/admin/payments",
        });
      } else {
        // Non-payment event
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', NULL, NULL, NULL, NULL, NULL, NULL)`,
            [logId]
          );
        }
      }

      return res.status(HttpStatusCodes.OK).json({ status: "ok", message: "Webhook event processed" });
    } catch (err: any) {
      console.error("Webhook processing error:", err);
      if (logId) {
        await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, $2)`,
          [logId, err.message || "Unknown webhook processing error"]
        );
      }

      return res.status(HttpStatusCodes.OK).json({ status: "error", message: err.message });
    }
  },

  /**
   * Super Admin: Fetch all tracked webhook events with lifecycle status filters via PostgreSQL function
   */
  getWebhookLogs: async (req: Request, res: Response) => {
    try {
      const { status, search, event_type, date_from, date_to } = req.query;

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_get_webhook_logs($1, $2, $3, $4, $5)`,
        [
          status ? String(status) : null,
          search ? String(search) : null,
          event_type ? String(event_type) : null,
          date_from ? new Date(String(date_from)) : null,
          date_to ? new Date(String(date_to)) : null,
        ]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows,
      });
    } catch (err: any) {
      console.error("Error fetching webhook logs:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to load webhook event logs",
      });
    }
  },

  /**
   * Super Admin: Simulate a test webhook event using PostgreSQL functions
   */
  simulateTestWebhook: async (req: Request, res: Response) => {
    try {
      const {
        organization_id,
        event_type = "payment.captured",
        plan_code = "starter",
        amount = 9999,
        currency = "INR",
      } = req.body;

      // Lookup org
      let orgName = "Test Organization";
      let orgSlug = "test-org";
      let targetOrgId = Number(organization_id) || null;

      if (targetOrgId) {
        const orgRes = await pool.query(
          "SELECT id, name, slug FROM public.organizations WHERE id = $1",
          [targetOrgId]
        );
        if (orgRes.rows.length > 0) {
          orgName = orgRes.rows[0].name;
          orgSlug = orgRes.rows[0].slug;
        }
      } else {
        const firstOrg = await pool.query(
          "SELECT id, name, slug FROM public.organizations ORDER BY id ASC LIMIT 1"
        );
        if (firstOrg.rows.length > 0) {
          targetOrgId = firstOrg.rows[0].id;
          orgName = firstOrg.rows[0].name;
          orgSlug = firstOrg.rows[0].slug;
        }
      }

      const simulatedEventId = `pay_sim_${Date.now()}`;
      const simulatedOrderId = `order_sim_${Date.now()}`;

      // Mock webhook payload matching Razorpay structure
      const mockPayload = {
        entity: "event",
        account_id: "acc_mock_superadmin",
        event: event_type,
        contains: ["payment"],
        payload: {
          payment: {
            entity: {
              id: simulatedEventId,
              order_id: simulatedOrderId,
              amount: Number(amount) * 100,
              currency: currency.toUpperCase(),
              status: "captured",
              method: "upi",
              captured: true,
              description: `Simulated Webhook Subscription for ${orgName}`,
              notes: {
                organization_id: targetOrgId,
                organization_slug: orgSlug,
                plan_code: plan_code,
                amount: amount,
                currency: currency.toUpperCase(),
              },
              created_at: Math.floor(Date.now() / 1000),
            },
          },
        },
      };

      // 1. CAPTURED (via stored procedure)
      const insertRes = await pool.query(
        `SELECT public.fn_saas_webhook_log_capture($1, $2, 'razorpay', $3, $4, $5, $6, $7) AS log_id`,
        [
          simulatedEventId,
          event_type,
          JSON.stringify(mockPayload),
          targetOrgId,
          orgName,
          amount,
          currency.toUpperCase(),
        ]
      );
      const logId = Number(insertRes.rows[0].log_id);

      // 2. PROCESSING (via stored procedure)
      await pool.query(
        `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Processing', NULL, NULL, NULL, NULL, NULL, NULL)`,
        [logId]
      );

      let invoiceNum = `INV-${Date.now()}`;

      if (event_type === "payment.captured" && targetOrgId) {
        // Execute subscription update via stored procedure
        const processRes = await pool.query(
          "SELECT * FROM public.fn_process_subscription_payment($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
          [
            targetOrgId,
            plan_code,
            amount,
            currency.toUpperCase(),
            "Razorpay Webhook (Simulated)",
            simulatedOrderId,
            simulatedEventId,
            `sig_sim_${Date.now()}`,
            null,
            `Simulated Webhook Payment Test for ${orgName}`,
            null,
          ]
        );
        invoiceNum = processRes.rows[0]?.invoice_number || invoiceNum;

        // 3. SUCCESS (via stored procedure)
        const updateRes = await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', $2, $3, $4, $5, $6, NULL)`,
          [logId, targetOrgId, orgName, amount, currency.toUpperCase(), invoiceNum]
        );

        // Dispatch Super Admin Notification
        createAdminNotification({
          type: "payment_received",
          title: "Simulated Webhook: Payment Provisioned",
          message: `Simulated webhook event "${event_type}" executed for "${orgName}". Invoice #${invoiceNum} generated.`,
          metadata: { organization_id: targetOrgId, organization_name: orgName, invoice_number: invoiceNum, amount },
          link: "/admin/payments",
        });

        return res.status(HttpStatusCodes.OK).json({
          success: true,
          message: "Webhook simulation test executed successfully across lifecycle states.",
          data: updateRes.rows[0],
        });
      } else {
        // Failed simulation (via stored procedure)
        const failRes = await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, 'Simulated error: Gateway transaction declined')`,
          [logId]
        );

        return res.status(HttpStatusCodes.OK).json({
          success: true,
          message: "Webhook simulation failed event executed.",
          data: failRes.rows[0],
        });
      }
    } catch (err: any) {
      console.error("Simulation error:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Webhook simulation failed: " + (err.message || ""),
      });
    }
  },
};

export default webhookService;

