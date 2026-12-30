import type { Request, Response } from "express";
import crypto from "crypto";
import Razorpay from "razorpay";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import { createAdminNotification } from "@src/services/adminNotificationService";

// Razorpay client initialization (with safe fallbacks for testing/mock)
const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder";
  const key_secret = process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_placeholder";
  return new Razorpay({
    key_id,
    key_secret,
  });
};

function resolveSlugFromReq(req: Request): string | null {
  const querySlug = req.query.slug as string;
  if (querySlug && typeof querySlug === "string") return querySlug.trim();

  const bodySlug = req.body?.slug as string;
  if (bodySlug && typeof bodySlug === "string") return bodySlug.trim();

  const headerSlug = req.headers["x-organization-slug"] as string;
  if (headerSlug && typeof headerSlug === "string") return headerSlug.trim();

  const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || (req.headers.origin as string) || req.headers.referer || "";
  const cleanHost = host.replace(/^(https?:\/\/)?(www\.)?/, "").split(":")[0] || "";
  const parts = cleanHost.split(".");
  const domainPart = parts[1];
  if (parts.length > 1 && domainPart) {
    if (domainPart.startsWith("localhost") || parts.length > 2) {
      return parts[0] || null;
    }
  }
  return null;
}

const subscriptionService = {
  /**
   * Public: Get organization info & plans for public direct payment page
   */
  getPublicSubscriptionInfo: async (req: Request, res: Response) => {
    try {
      const slug = resolveSlugFromReq(req);

      // Fetch active plans via DB function
      const plansRes = await pool.query(
        "SELECT * FROM public.fn_get_active_subscription_plans()"
      );

      let orgData: any = null;
      if (slug) {
        const orgRes = await pool.query(
          "SELECT * FROM public.fn_get_org_subscription_info($1, NULL)",
          [slug]
        );

        if (orgRes.rows.length > 0) {
          orgData = orgRes.rows[0];
        }
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          organization: orgData,
          plans: plansRes.rows,
          razorpay_key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        },
      });
    } catch (err: any) {
      console.error("Error in getPublicSubscriptionInfo:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to load public payment details",
      });
    }
  },

  /**
   * Public: Create Razorpay Order for direct public payment (without user login)
   */
  publicCreateOrder: async (req: Request, res: Response) => {
    try {
      const slug = resolveSlugFromReq(req);
      const { plan_code, currency = "INR" } = req.body;

      if (!slug) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization identifier / slug is required",
        });
      }

      if (!plan_code) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Plan code is required",
        });
      }

      // Lookup organization via DB function
      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_org_subscription_info($1, NULL)",
        [slug]
      );

      if (orgRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found for this subdomain",
        });
      }

      const org = orgRes.rows[0];
      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );

      if (planRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Subscription plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const customVal = req.body.custom_amount ? Number(req.body.custom_amount) : 0;
      let targetPlanAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      if (plan.code === "enterprise" || targetPlanAmount <= 0) {
        if (customVal > 0) {
          targetPlanAmount = customVal;
        } else {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Selected plan requires a valid custom amount for checkout",
          });
        }
      }

      // Calculate upgrade pricing if organization is on an active paid plan
      let finalPayAmount = targetPlanAmount;
      let isUpgrade = false;
      let currentPlanName = "";
      let currentPlanPrice = 0;
      let totalValuation = targetPlanAmount;

      const isOrgActive = org.computed_status === "Active" || (org.subscription_expiry_date && new Date(org.subscription_expiry_date) > new Date());
      const isCurrentTrial = org.is_trial || org.plan_code === "free_trial" || org.plan_code === "trial" || org.computed_status === "Trial";

      if (isOrgActive && !isCurrentTrial && org.plan_code && org.plan_code.toLowerCase() !== plan.code.toLowerCase()) {
        const currPlanRes = await pool.query(
          "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
          [org.plan_code]
        );
        if (currPlanRes.rows.length > 0) {
          const currPlan = currPlanRes.rows[0];
          currentPlanName = currPlan.name;
          currentPlanPrice = isUsd ? Number(currPlan.price_usd) : Number(currPlan.price_inr);

          if (plan.code === "enterprise") {
            finalPayAmount = targetPlanAmount;
            totalValuation = currentPlanPrice + targetPlanAmount;
            isUpgrade = true;
          } else if (targetPlanAmount > currentPlanPrice) {
            finalPayAmount = targetPlanAmount - currentPlanPrice;
            totalValuation = targetPlanAmount;
            isUpgrade = true;
          }
        }
      }

      const amountInSubunits = Math.round(finalPayAmount * 100);
      const razorpay = getRazorpayInstance();
      const receipt = `rcpt_pub_${org.id}_${Date.now()}`;

      let order: any;
      try {
        order = await razorpay.orders.create({
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
          notes: {
            organization_id: String(org.id),
            organization_slug: org.slug,
            organization_name: org.name,
            plan_id: String(plan.id),
            plan_code: plan.code,
            plan_name: plan.name,
            is_upgrade: String(isUpgrade),
            current_plan: currentPlanName,
            custom_addon_amount: String(finalPayAmount),
            total_valuation: String(totalValuation),
            payment_source: "direct_public_payment_link",
          },
        });
      } catch (rzpErr: any) {
        console.warn("Razorpay API public create order fallback:", rzpErr.message);
        order = {
          id: `order_mock_${Date.now()}`,
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
        };
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          order_id: order.id,
          amount: order.amount,
          currency: order.currency,
          plan_name: plan.name,
          plan_code: plan.code,
          is_upgrade: isUpgrade,
          upgrade_amount: finalPayAmount,
          total_valuation: totalValuation,
          current_plan_price: currentPlanPrice,
          original_amount: targetPlanAmount,
          current_plan_name: currentPlanName,
          key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        },
      });
    } catch (err: any) {
      console.error("Error creating public Razorpay order:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to initiate payment order: " + (err.message || ""),
      });
    }
  },

  /**
   * Public: Verify Razorpay Payment and Activate Subscription directly (without user login)
   */
  publicVerifyPayment: async (req: Request, res: Response) => {
    let logId: number | null = null;
    try {
      const slug = resolveSlugFromReq(req);
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        plan_code,
        currency = "INR",
      } = req.body;

      const eventId = razorpay_payment_id || `direct_${Date.now()}`;

      // 1. Capture direct verification in webhook logs (Processing)
      try {
        const insertLogRes = await pool.query(
          `SELECT public.fn_saas_webhook_log_capture($1, 'payment.direct_public_verify', 'razorpay', $2) AS log_id`,
          [eventId, JSON.stringify(req.body || {})]
        );
        logId = Number(insertLogRes.rows[0]?.log_id);
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Processing', NULL, NULL, NULL, NULL, NULL, NULL)`,
            [logId]
          );
        }
      } catch (logErr) {
        console.warn("Webhook log capture fallback:", logErr);
      }

      if (!slug) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, 'Organization identifier / slug is required')`,
            [logId]
          );
        }
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization identifier / slug is required",
        });
      }

      if (!razorpay_payment_id || !plan_code) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, 'Missing payment verification parameters')`,
            [logId]
          );
        }
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Missing payment verification parameters",
        });
      }

      // Lookup organization
      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_org_subscription_info($1, NULL)",
        [slug]
      );

      if (orgRes.rows.length === 0) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, 'Organization not found for this subdomain')`,
            [logId]
          );
        }
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found for this subdomain",
        });
      }

      const org = orgRes.rows[0];
      const orgId = org.id;

      // Verify HMAC if configured
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (keySecret && razorpay_order_id && razorpay_signature && !razorpay_order_id.startsWith("order_mock_")) {
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(body.toString())
          .digest("hex");

        if (expectedSignature !== razorpay_signature) {
          if (logId) {
            await pool.query(
              `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', $2, $3, NULL, $4, NULL, 'Invalid Razorpay payment signature verification')`,
              [logId, orgId, org.name, currency.toUpperCase()]
            );
          }
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid Razorpay payment signature verification",
          });
        }
      }

      // Fetch plan to determine amount
      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );
      if (planRes.rows.length === 0) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', $2, $3, NULL, $4, NULL, 'Plan not found')`,
            [logId, orgId, org.name, currency.toUpperCase()]
          );
        }
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const customVal = req.body.custom_amount ? Number(req.body.custom_amount) : 0;
      let targetPlanAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      if (plan.code === "enterprise" || targetPlanAmount <= 0) {
        if (customVal > 0) {
          targetPlanAmount = customVal;
        }
      }

      // Check for upgrade difference
      let paidAmount = targetPlanAmount;
      let isUpgrade = false;
      let currentPlanName = "";
      let totalValuation = targetPlanAmount;

      const isOrgActive = org.computed_status === "Active" || (org.subscription_expiry_date && new Date(org.subscription_expiry_date) > new Date());
      const isCurrentTrial = org.is_trial || org.plan_code === "free_trial" || org.plan_code === "trial" || org.computed_status === "Trial";

      if (isOrgActive && !isCurrentTrial && org.plan_code && org.plan_code.toLowerCase() !== plan.code.toLowerCase()) {
        const currPlanRes = await pool.query(
          "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
          [org.plan_code]
        );
        if (currPlanRes.rows.length > 0) {
          const currPlan = currPlanRes.rows[0];
          currentPlanName = currPlan.name;
          const currentPrice = isUsd ? Number(currPlan.price_usd) : Number(currPlan.price_inr);
          if (plan.code === "enterprise") {
            paidAmount = targetPlanAmount;
            totalValuation = currentPrice + targetPlanAmount;
            isUpgrade = true;
          } else if (targetPlanAmount > currentPrice) {
            paidAmount = targetPlanAmount - currentPrice;
            totalValuation = targetPlanAmount;
            isUpgrade = true;
          }
        }
      }

      const noteText = isUpgrade
        ? (plan.code === "enterprise"
            ? `Plan upgrade from ${currentPlanName || org.plan_code} to ${plan.name} (Custom Addon: ${currency.toUpperCase()} ${paidAmount}, Total Package: ${currency.toUpperCase()} ${totalValuation})`
            : `Plan upgrade from ${currentPlanName || org.plan_code} to ${plan.name} (Upgrade difference: ${currency.toUpperCase()} ${paidAmount})`)
        : "Direct public payment verification";

      // Process subscription payment via DB function
      const processRes = await pool.query(
        "SELECT * FROM public.fn_process_subscription_payment($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [
          orgId,
          plan.code,
          paidAmount,
          currency.toUpperCase(),
          "Razorpay",
          razorpay_order_id || null,
          razorpay_payment_id,
          razorpay_signature || null,
          null,
          noteText,
          null
        ]
      );

      const processRow = processRes.rows[0];
      const invoiceNum = processRow?.invoice_number || `INV-${Date.now()}`;

      // Update Webhook log to SUCCESS
      if (logId) {
        await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', $2, $3, $4, $5, $6, NULL)`,
          [logId, orgId, org.name, paidAmount, currency.toUpperCase(), invoiceNum]
        );
      }

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "payment_received",
        title: isUpgrade ? "Plan Upgrade Received" : "Payment Received",
        message: `${isUpgrade ? `Plan upgrade to "${plan.name}"` : `Online payment`} of ${currency.toUpperCase()} ${paidAmount} received from "${org.name}". Subscription valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`,
        metadata: {
          organization_id: orgId,
          organization_name: org.name,
          organization_slug: org.slug,
          plan_code: plan.code,
          plan_name: processRow.plan_name || plan.name,
          is_upgrade: isUpgrade,
          amount: paidAmount,
          currency: currency.toUpperCase(),
          payment_id: processRow.payment_id,
          invoice_number: invoiceNum,
        },
        link: "/admin/payments"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: isUpgrade
          ? `Upgrade successful! Your space is upgraded to the ${plan.name} plan with validity until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`
          : `Payment successful! Subscription upgraded to ${plan.name} plan (valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}).`,
        data: {
          payment_id: processRow.payment_id,
          organization_name: org.name,
          organization_slug: org.slug,
          plan_name: processRow.plan_name,
          plan_code: plan.code,
          is_upgrade: isUpgrade,
          paid_amount: paidAmount,
          subscription_expiry_date: processRow.billing_end_date,
          invoice_number: invoiceNum,
        },
      });
    } catch (err: any) {
      console.error("Error in publicVerifyPayment:", err);
      if (logId) {
        try {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, $2)`,
            [logId, err.message || "Unknown error during payment verification"]
          );
        } catch (updateErr) {
          console.warn("Failed to update webhook log failure status:", updateErr);
        }
      }
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Payment processing error: " + (err.message || ""),
      });
    }
  },

  /**
   * Get all active pricing plans
   */
  getPlans: async (req: Request, res: Response) => {
    try {
      const result = await pool.query(
        "SELECT * FROM public.fn_get_active_subscription_plans()"
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows,
        razorpay_key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
      });
    } catch (err: any) {
      console.error("Error fetching subscription plans:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch subscription plans",
      });
    }
  },

  /**
   * Get current tenant's subscription status & payment history
   */
  getCurrentSubscription: async (req: Request, res: Response) => {
    try {
      const orgId = getActiveOrganizationId(req);
      if (!orgId) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_org_subscription_info(NULL, $1)",
        [orgId]
      );

      if (orgRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      const paymentsRes = await pool.query(
        "SELECT * FROM public.fn_get_org_payment_history($1)",
        [orgId]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          organization: orgRes.rows[0],
          payments: paymentsRes.rows,
          razorpay_key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        },
      });
    } catch (err: any) {
      console.error("Error fetching current subscription:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch subscription details",
      });
    }
  },

  /**
   * Create Razorpay Order for Subscription
   */
  createOrder: async (req: Request, res: Response) => {
    try {
      const orgId = getActiveOrganizationId(req);
      const { plan_code, currency = "INR" } = req.body;

      if (!orgId) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      if (!plan_code) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Plan code is required",
        });
      }

      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_org_subscription_info(NULL, $1)",
        [orgId]
      );
      const org = orgRes.rows[0] || {};

      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );

      if (planRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Subscription plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const customVal = req.body.custom_amount ? Number(req.body.custom_amount) : 0;
      let targetPlanAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      if (plan.code === "enterprise" || targetPlanAmount <= 0) {
        if (customVal > 0) {
          targetPlanAmount = customVal;
        } else {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Selected plan requires a valid custom amount for checkout",
          });
        }
      }

      // Check upgrade difference
      let finalPayAmount = targetPlanAmount;
      let isUpgrade = false;
      let currentPlanName = "";
      let currentPlanPrice = 0;
      let totalValuation = targetPlanAmount;

      const isOrgActive = org.computed_status === "Active" || (org.subscription_expiry_date && new Date(org.subscription_expiry_date) > new Date());
      const isCurrentTrial = org.is_trial || org.plan_code === "free_trial" || org.plan_code === "trial" || org.computed_status === "Trial";

      if (isOrgActive && !isCurrentTrial && org.plan_code && org.plan_code.toLowerCase() !== plan.code.toLowerCase()) {
        const currPlanRes = await pool.query(
          "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
          [org.plan_code]
        );
        if (currPlanRes.rows.length > 0) {
          const currPlan = currPlanRes.rows[0];
          currentPlanName = currPlan.name;
          currentPlanPrice = isUsd ? Number(currPlan.price_usd) : Number(currPlan.price_inr);
          if (plan.code === "enterprise") {
            finalPayAmount = targetPlanAmount;
            totalValuation = currentPlanPrice + targetPlanAmount;
            isUpgrade = true;
          } else if (targetPlanAmount > currentPlanPrice) {
            finalPayAmount = targetPlanAmount - currentPlanPrice;
            totalValuation = targetPlanAmount;
            isUpgrade = true;
          }
        }
      }

      const amountInSubunits = Math.round(finalPayAmount * 100); // Amount in paise/cents
      const razorpay = getRazorpayInstance();
      const receipt = `rcpt_org_${orgId}_${Date.now()}`;

      let order: any;
      try {
        order = await razorpay.orders.create({
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
          notes: {
            organization_id: String(orgId),
            plan_id: String(plan.id),
            plan_code: plan.code,
            plan_name: plan.name,
            is_upgrade: String(isUpgrade),
            current_plan: currentPlanName,
            custom_addon_amount: String(finalPayAmount),
            total_valuation: String(totalValuation),
          },
        });
      } catch (rzpErr: any) {
        console.warn("Razorpay API create order warning/fallback:", rzpErr.message);
        order = {
          id: `order_mock_${Date.now()}`,
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
        };
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          order_id: order.id,
          amount: order.amount,
          currency: order.currency,
          plan_name: plan.name,
          plan_code: plan.code,
          is_upgrade: isUpgrade,
          upgrade_amount: finalPayAmount,
          total_valuation: totalValuation,
          current_plan_price: currentPlanPrice,
          original_amount: targetPlanAmount,
          current_plan_name: currentPlanName,
          key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        },
      });
    } catch (err: any) {
      console.error("Error creating Razorpay order:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to initiate payment order: " + (err.message || ""),
      });
    }
  },

  /**
   * Verify Razorpay Payment Signature and Activate/Extend Subscription
   */
  verifyPayment: async (req: Request, res: Response) => {
    let logId: number | null = null;
    try {
      const orgId = getActiveOrganizationId(req);
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        plan_code,
        currency = "INR",
        custom_amount,
      } = req.body;

      const eventId = razorpay_payment_id || `inapp_${Date.now()}`;

      // 1. Capture verification in webhook logs (Processing)
      try {
        const insertLogRes = await pool.query(
          `SELECT public.fn_saas_webhook_log_capture($1, 'payment.in_app_verify', 'razorpay', $2) AS log_id`,
          [eventId, JSON.stringify(req.body || {})]
        );
        logId = Number(insertLogRes.rows[0]?.log_id);
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Processing', NULL, NULL, NULL, NULL, NULL, NULL)`,
            [logId]
          );
        }
      } catch (logErr) {
        console.warn("Webhook log capture fallback in verifyPayment:", logErr);
      }

      if (!orgId) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, 'Organization ID is required')`,
            [logId]
          );
        }
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      if (!razorpay_payment_id || !plan_code) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', $2, NULL, NULL, NULL, NULL, 'Missing payment verification parameters')`,
            [logId, orgId]
          );
        }
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Missing payment verification parameters",
        });
      }

      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_org_subscription_info(NULL, $1)",
        [orgId]
      );
      const org = orgRes.rows[0] || {};

      // If real razorpay keys are present and signature provided, verify HMAC
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (keySecret && razorpay_order_id && razorpay_signature && !razorpay_order_id.startsWith("order_mock_")) {
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(body.toString())
          .digest("hex");

        if (expectedSignature !== razorpay_signature) {
          if (logId) {
            await pool.query(
              `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', $2, $3, NULL, $4, NULL, 'Invalid Razorpay payment signature verification')`,
              [logId, orgId, org.name || null, currency.toUpperCase()]
            );
          }
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid Razorpay payment signature verification",
          });
        }
      }

      // Fetch plan
      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );
      if (planRes.rows.length === 0) {
        if (logId) {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', $2, $3, NULL, $4, NULL, 'Plan not found')`,
            [logId, orgId, org.name || null, currency.toUpperCase()]
          );
        }
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const customVal = req.body.custom_amount ? Number(req.body.custom_amount) : 0;
      let targetPlanAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      if (plan.code === "enterprise" || targetPlanAmount <= 0) {
        if (customVal > 0) {
          targetPlanAmount = customVal;
        }
      }

      // Check upgrade difference
      let paidAmount = targetPlanAmount;
      let isUpgrade = false;
      let currentPlanName = "";
      let totalValuation = targetPlanAmount;

      const isOrgActive = org.computed_status === "Active" || (org.subscription_expiry_date && new Date(org.subscription_expiry_date) > new Date());
      const isCurrentTrial = org.is_trial || org.plan_code === "free_trial" || org.plan_code === "trial" || org.computed_status === "Trial";

      if (isOrgActive && !isCurrentTrial && org.plan_code && org.plan_code.toLowerCase() !== plan.code.toLowerCase()) {
        const currPlanRes = await pool.query(
          "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
          [org.plan_code]
        );
        if (currPlanRes.rows.length > 0) {
          const currPlan = currPlanRes.rows[0];
          currentPlanName = currPlan.name;
          const currentPrice = isUsd ? Number(currPlan.price_usd) : Number(currPlan.price_inr);
          if (plan.code === "enterprise") {
            paidAmount = targetPlanAmount;
            totalValuation = currentPrice + targetPlanAmount;
            isUpgrade = true;
          } else if (targetPlanAmount > currentPrice) {
            paidAmount = targetPlanAmount - currentPrice;
            totalValuation = targetPlanAmount;
            isUpgrade = true;
          }
        }
      }

      const noteText = isUpgrade
        ? (plan.code === "enterprise"
            ? `Plan upgrade from ${currentPlanName || org.plan_code} to ${plan.name} (Custom Addon: ${currency.toUpperCase()} ${paidAmount}, Total Package: ${currency.toUpperCase()} ${totalValuation})`
            : `Plan upgrade from ${currentPlanName || org.plan_code} to ${plan.name} (Upgrade difference: ${currency.toUpperCase()} ${paidAmount})`)
        : "Online checkout verification";

      // Process subscription payment via DB function
      const processRes = await pool.query(
        "SELECT * FROM public.fn_process_subscription_payment($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [
          orgId,
          plan.code,
          paidAmount,
          currency.toUpperCase(),
          "Razorpay",
          razorpay_order_id || null,
          razorpay_payment_id,
          razorpay_signature || null,
          null,
          noteText,
          null
        ]
      );

      const processRow = processRes.rows[0];
      const invoiceNum = processRow?.invoice_number || `INV-${Date.now()}`;

      // Update Webhook log to SUCCESS
      if (logId) {
        await pool.query(
          `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Success', $2, $3, $4, $5, $6, NULL)`,
          [logId, orgId, org.name || `Org #${orgId}`, paidAmount, currency.toUpperCase(), invoiceNum]
        );
      }

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "payment_received",
        title: isUpgrade ? "Plan Upgrade Received" : "Payment Received",
        message: `${isUpgrade ? `Plan upgrade to "${plan.name}"` : `Online payment`} of ${currency.toUpperCase()} ${paidAmount} received for organization #${orgId} (${processRow.plan_name || plan.name}). Valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`,
        metadata: {
          organization_id: orgId,
          plan_code: plan.code,
          plan_name: processRow.plan_name || plan.name,
          is_upgrade: isUpgrade,
          amount: paidAmount,
          currency: currency.toUpperCase(),
          payment_id: processRow.payment_id,
          invoice_number: invoiceNum,
        },
        link: "/admin/payments"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Subscription successfully upgraded to ${plan.name}! Valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`,
        data: {
          payment_id: processRow.payment_id,
          plan_name: processRow.plan_name,
          plan_code: plan.code,
          subscription_expiry_date: processRow.billing_end_date,
          invoice_number: invoiceNum,
        },
      });
    } catch (err: any) {
      console.error("Error verifying payment and updating subscription:", err);
      if (logId) {
        try {
          await pool.query(
            `SELECT * FROM public.fn_saas_webhook_log_update_status($1, 'Failed', NULL, NULL, NULL, NULL, NULL, $2)`,
            [logId, err.message || "Unknown error during payment verification"]
          );
        } catch (updateErr) {
          console.warn("Failed to update webhook log failure status in verifyPayment:", updateErr);
        }
      }
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Payment processing error: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Create Razorpay Order for a specific Organization
   */
  adminCreateOrder: async (req: Request, res: Response) => {
    try {
      const { organization_id, plan_code, currency = "INR" } = req.body;
      const orgId = Number(organization_id);

      if (!orgId) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      if (!plan_code) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Plan code is required",
        });
      }

      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );

      if (planRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Subscription plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const planAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      if (planAmount <= 0) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Selected plan does not require online payment",
        });
      }

      const amountInSubunits = Math.round(planAmount * 100);
      const razorpay = getRazorpayInstance();
      const receipt = `rcpt_adm_org_${orgId}_${Date.now()}`;

      let order: any;
      try {
        order = await razorpay.orders.create({
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
          notes: {
            organization_id: String(orgId),
            plan_id: String(plan.id),
            plan_code: plan.code,
            plan_name: plan.name,
            created_by: "super_admin",
          },
        });
      } catch (rzpErr: any) {
        console.warn("Razorpay API admin create order fallback:", rzpErr.message);
        order = {
          id: `order_mock_${Date.now()}`,
          amount: amountInSubunits,
          currency: isUsd ? "USD" : "INR",
          receipt,
        };
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          order_id: order.id,
          amount: order.amount,
          currency: order.currency,
          plan_name: plan.name,
          plan_code: plan.code,
          key_id: process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder",
        },
      });
    } catch (err: any) {
      console.error("Error creating admin Razorpay order:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to initiate payment order: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Verify Razorpay Payment and Activate Organization Subscription
   */
  adminVerifyPayment: async (req: Request, res: Response) => {
    try {
      const {
        organization_id,
        demo_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        plan_code,
        currency = "INR",
      } = req.body;
      const orgId = Number(organization_id);

      if (!orgId) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      if (!razorpay_payment_id || !plan_code) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Missing payment verification parameters",
        });
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (keySecret && razorpay_order_id && razorpay_signature && !razorpay_order_id.startsWith("order_mock_")) {
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
          .createHmac("sha256", keySecret)
          .update(body.toString())
          .digest("hex");

        if (expectedSignature !== razorpay_signature) {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid Razorpay payment signature verification",
          });
        }
      }

      const planRes = await pool.query(
        "SELECT * FROM public.fn_get_subscription_plan_by_code($1)",
        [plan_code]
      );
      if (planRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Plan not found",
        });
      }

      const plan = planRes.rows[0];
      const isUsd = currency.toUpperCase() === "USD";
      const paidAmount = isUsd ? Number(plan.price_usd) : Number(plan.price_inr);

      // Process subscription payment via DB function
      const processRes = await pool.query(
        "SELECT * FROM public.fn_process_subscription_payment($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
        [
          orgId,
          plan.code,
          paidAmount,
          currency.toUpperCase(),
          "Razorpay",
          razorpay_order_id || null,
          razorpay_payment_id,
          razorpay_signature || null,
          null,
          "Super admin payment activation",
          demo_id ? Number(demo_id) : null
        ]
      );

      const processRow = processRes.rows[0];

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "payment_received",
        title: "Payment Processed",
        message: `Admin payment verification completed for organization #${orgId} (${processRow.plan_name || plan.name}) of ${currency.toUpperCase()} ${paidAmount}. Valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`,
        metadata: {
          organization_id: orgId,
          plan_code: plan.code,
          plan_name: processRow.plan_name || plan.name,
          amount: paidAmount,
          currency: currency.toUpperCase(),
          payment_id: processRow.payment_id
        },
        link: "/admin/payments"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Subscription successfully activated with ${plan.name}! Valid until ${new Date(processRow.billing_end_date).toLocaleDateString()}.`,
        data: {
          payment_id: processRow.payment_id,
          plan_name: processRow.plan_name,
          plan_code: plan.code,
          subscription_expiry_date: processRow.billing_end_date,
        },
      });
    } catch (err: any) {
      console.error("Error verifying admin payment:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Payment processing error: " + (err.message || ""),
      });
    }
  },
};

export default subscriptionService;
