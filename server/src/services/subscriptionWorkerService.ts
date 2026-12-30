import pool from "@src/db/db";
import { sendExpiryReminderEmail } from "./emailService";

export const checkAndSuspendExpiredOrganizations = async (): Promise<number> => {
  try {
    const res = await pool.query("SELECT * FROM public.fn_auto_suspend_expired_organizations()");
    const count = Number(res.rows[0]?.suspended_count || 0);
    if (count > 0) {
      console.log(`[Subscription Worker] Automatically suspended ${count} expired/unpaid organization(s).`);
    }
    return count;
  } catch (err: any) {
    console.error("[Subscription Worker] Error checking expired subscriptions:", err.message);
    return 0;
  }
};

/**
 * Check organizations expiring within the last 4 days (days_remaining <= 4 and >= 0)
 * and send an automated daily reminder email (dynamic for Free Trial vs Actual Paid Package).
 * Guaranteed to send at most 1 email per organization per calendar day.
 */
export const checkAndSendDailyExpiryReminders = async (): Promise<{
  checked: number;
  sent: number;
  results: any[];
}> => {
  const results: any[] = [];
  try {
    // Find organizations expiring soon via DB function
    const expiringOrgsRes = await pool.query(
      "SELECT * FROM public.fn_get_expiring_organizations_for_reminder()"
    );

    const orgs = expiringOrgsRes.rows;
    let sentCount = 0;

    for (const org of orgs) {
      try {
        const recipientEmail = org.primary_admin_email || org.org_email;

        if (!recipientEmail) {
          console.warn(`[Subscription Reminder] No email found for organization ${org.name} (ID: ${org.id}), skipping.`);
          continue;
        }

        const isTrial =
          org.plan_code === "free_trial" ||
          org.plan_code === "trial" ||
          org.computed_status === "Trial" ||
          Boolean(org.is_trial);

        const daysRemaining = Math.max(0, Number(org.days_remaining));

        // Dispatch expiry reminder email
        await sendExpiryReminderEmail({
          to: recipientEmail,
          adminName: org.primary_admin_name || "Administrator",
          orgName: org.name,
          slug: org.slug,
          isTrial,
          planName: org.plan_name || (isTrial ? "Free Trial" : "Starter"),
          daysRemaining,
          expiryDate: org.subscription_expiry_date,
          organizationId: Number(org.id),
        });

        // Record log via DB function to prevent duplicate sends
        await pool.query(
          "SELECT public.fn_log_org_expiry_reminder($1, $2, $3, $4)",
          [
            org.id,
            recipientEmail,
            isTrial ? "trial" : "package",
            daysRemaining,
          ]
        );

        sentCount++;
        results.push({
          organization_id: org.id,
          name: org.name,
          slug: org.slug,
          recipient: recipientEmail,
          type: isTrial ? "Free Trial" : "Paid Package",
          days_remaining: daysRemaining,
          expiry_date: org.subscription_expiry_date,
          status: "sent",
        });

        console.log(`[Subscription Reminder] Sent ${isTrial ? "Trial" : "Package"} reminder to ${recipientEmail} for ${org.name} (${daysRemaining} days left).`);
      } catch (itemErr: any) {
        console.error(`[Subscription Reminder] Error sending reminder to org ${org.name}:`, itemErr.message);
        results.push({
          organization_id: org.id,
          name: org.name,
          status: "failed",
          error: itemErr.message,
        });
      }
    }

    if (sentCount > 0) {
      console.log(`[Subscription Worker] Dispatched ${sentCount} daily expiry reminder email(s).`);
    }

    return {
      checked: orgs.length,
      sent: sentCount,
      results,
    };
  } catch (err: any) {
    console.error("[Subscription Worker] Error in checkAndSendDailyExpiryReminders:", err.message);
    return {
      checked: 0,
      sent: 0,
      results,
    };
  }
};

export const startSubscriptionWorker = () => {
  // Check immediately on startup
  checkAndSuspendExpiredOrganizations();
  checkAndSendDailyExpiryReminders();

  // Run suspension check every 10 minutes
  const SUSPENSION_INTERVAL_MS = 10 * 60 * 1000;
  setInterval(checkAndSuspendExpiredOrganizations, SUSPENSION_INTERVAL_MS);

  // Run daily reminder check every 1 hour (deduplicated by sent_date in DB)
  const REMINDER_INTERVAL_MS = 60 * 60 * 1000;
  const reminderIntervalId = setInterval(checkAndSendDailyExpiryReminders, REMINDER_INTERVAL_MS);

  return reminderIntervalId;
};

export default {
  checkAndSuspendExpiredOrganizations,
  checkAndSendDailyExpiryReminders,
  startSubscriptionWorker,
};
