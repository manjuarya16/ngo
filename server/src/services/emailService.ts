import nodemailer from "nodemailer";
import pino from "pino";
import type { Request } from "express";
import { EmailTemplateService } from "./emailTemplateService";
import pool from "../db/db";

const logger = pino();

export const getLoginUrl = async (
  req?: Request,
  organization_id?: number | null,
  providedUrl?: string,
  slugOverride?: string
): Promise<string> => {
  if (providedUrl) return providedUrl;

  let slug = slugOverride;
  if (!slug && organization_id) {
    try {
      const orgRes = await pool.query(
        "SELECT slug FROM public.fn_get_org_subscription_info(NULL, $1)",
        [organization_id]
      );
      slug = orgRes.rows[0]?.slug;
    } catch (e) {
      logger.error(e, "Error resolving organization login URL");
    }
  }

  // 1. If req is provided, check origin / referer / host
  if (req) {
    const origin = (req.headers.origin as string) || (req.headers.referer as string);
    if (origin) {
      try {
        const u = new URL(origin);
        if (slug) {
          const hostname = u.hostname;
          const port = u.port ? `:${u.port}` : "";
          if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1") {
            return `${u.protocol}//${slug}.localhost${port}/auth/login`;
          } else {
            const parts = hostname.split(".");
            const baseDomain = parts.length > 2 ? parts.slice(1).join(".") : hostname;
            return `${u.protocol}//${slug}.${baseDomain}${port}/auth/login`;
          }
        }
        return `${u.protocol}//${u.host}/auth/login`;
      } catch (e) {
        void e;
      }
    }
    const host = req.headers.host;
    if (host) {
      const proto = (req.headers["x-forwarded-proto"] as string) || (req.protocol || "http");
      if (slug) {
        const [hostname, port] = host.split(":");
        const portStr = port ? `:${port}` : "";
        if (hostname && (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "127.0.0.1")) {
          return `${proto}://${slug}.localhost${portStr}/auth/login`;
        }
      }
      return `${proto}://${host}/auth/login`;
    }
  }

  // 2. If slug is available, format from base url
  if (slug) {
    const baseClientUrl =
      process.env.CLIENT_URL ||
      process.env.FRONTEND_URL ||
      "https://ngo-dev.imorse.digital";
    const isLocal = baseClientUrl.includes("localhost");
    if (isLocal) {
      let port: string;
      try {
        const parsed = new URL(baseClientUrl.startsWith("http") ? baseClientUrl : `http://${baseClientUrl}`);
        port = parsed.port || "5173";
      } catch (e) {
        void e;
        port = baseClientUrl.split(":")[2]?.replace(/[^0-9]/g, "") || "5173";
      }
      return `http://${slug}.localhost:${port}/auth/login`;
    } else {
      try {
        const parsed = new URL(baseClientUrl.startsWith("http") ? baseClientUrl : `https://${baseClientUrl}`);
        const domainHost = parsed.hostname.replace(/^[^.]+\./, "");
        return `https://${slug}.${domainHost}/auth/login`;
      } catch (e) {
        void e;
        return `https://${slug}.ngo-dev.imorse.digital/auth/login`;
      }
    }
  }

  return `${process.env.CLIENT_URL || process.env.FRONTEND_URL || "https://ngo-dev.imorse.digital"}/auth/login`;
};

export const getSubscriptionUrl = async (
  req?: Request,
  organization_id?: number | null,
  providedUrl?: string,
  slugOverride?: string
): Promise<string> => {
  const loginUrl = await getLoginUrl(req, organization_id, providedUrl, slugOverride);
  return loginUrl.replace(/\/auth\/login$/, "/subscription");
};

export const getPaymentUrl = async (
  req?: Request,
  organization_id?: number | null,
  providedUrl?: string,
  slugOverride?: string
): Promise<string> => {
  const loginUrl = await getLoginUrl(req, organization_id, providedUrl, slugOverride);
  return loginUrl.replace(/\/auth\/login$/, "/payment");
};

export interface DynamicEmailOptions {
  skipLayout?: boolean | undefined;
  organization_id?: number | null | undefined;
  loginUrl?: string | undefined;
  req?: Request | undefined;
}

export const sendDynamicEmail = async (
  to: string,
  templateType: string,
  variables: Record<string, string>,
  attachments: any[] = [],
  options: DynamicEmailOptions = {}
) => {
  try {
    // Use stored function — no raw query
    const settingsResult = await pool.query('SELECT public.get_smtp_settings() AS settings');
    const settings = settingsResult.rows[0]?.settings;
    if (!settings) {
      logger.warn("SMTP settings not configured in DB. Skipping email.");
      return;
    }

    if (!settings.username || !settings.password) {
      logger.warn("SMTP credentials not configured in DB. Skipping email.");
      return;
    }

    if (!settings.enable_email_delivery) {
      logger.warn("Email delivery is disabled in SMTP settings. Skipping email.");
      return;
    }

    const dbTemplate = await EmailTemplateService.getTemplateByType(templateType, options.organization_id);

    if (!dbTemplate) {
      logger.error({ templateType }, "Email template not found in database.");
      return;
    }

    let subject = dbTemplate.subject;
    let html = dbTemplate.body_html;

    const resolvedLoginUrl =
      options.loginUrl ||
      variables.dashboard_url ||
      (await getLoginUrl(options.req, options.organization_id));

    const emailVariables = {
      dashboard_url: resolvedLoginUrl,
      ...variables,
    };

    // Dynamically replace all variables
    for (const [key, value] of Object.entries(emailVariables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      subject = subject.replace(regex, value);
      html = html.replace(regex, value);
    }

    const fromName = settings.from_name || "iMorse NGO";
    const fromEmail = settings.from_email || settings.username;

    let finalHtml: string;
    if (options.skipLayout) {
      // Use template body directly — no green header wrapper
      finalHtml = `<div style="font-family: Helvetica, Arial, sans-serif; max-width: 700px; margin: 0 auto;">${html}</div>`;
    } else {
      const baseLayout = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
  <div style="background-color: #3b7c55; padding: 25px; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 26px; font-weight: bold;">${fromName}</h1>
  </div>
  <div style="padding: 30px;">
    {{email_content}}
    <div style="margin: 30px 0;">
      <a href="{{dashboard_url}}" style="background-color: #3b7c55; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Log in to dashboard</a>
    </div>
  </div>
</div>
      `;
      finalHtml = baseLayout
        .replace('{{email_content}}', html)
        .replace(/\{\{dashboard_url\}\}/g, resolvedLoginUrl);
    }

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html: finalHtml,
      attachments,
    });

    logger.info({ messageId: info.messageId, to, templateType }, "Dynamic email sent successfully");
  } catch (error) {
    logger.error({ error, to, templateType }, "Failed to send dynamic email");
  }
};


export const sendWelcomeEmail = async (
  to: string,
  name: string,
  role: string,
  password?: string | undefined,
  options?: {
    req?: Request | undefined;
    organization_id?: number | null | undefined;
    loginUrl?: string | undefined;
  } | undefined
) => {
  const passwordSection = password ? `<p style="margin: 10px 0; font-size: 16px; color: #111827;"><strong>Temporary password:</strong> ${password}</p>` : "";
  const securityWarning = password ? `
    <p style="color: #a8271e; font-size: 16px; margin-bottom: 25px;">
      <span style="font-size: 16px;">⚠️</span> For your security, please change this password immediately after your first login.
    </p>
  ` : "";

  const resolvedLoginUrl = await getLoginUrl(options?.req, options?.organization_id, options?.loginUrl);

  const emailOpts: DynamicEmailOptions = {
    loginUrl: resolvedLoginUrl,
    organization_id: options?.organization_id,
    req: options?.req,
  };

  // Delegate to dynamic email sender
  await sendDynamicEmail(
    to,
    'welcome_user',
    {
      name,
      role,
      email: to,
      password_section: passwordSection,
      security_warning: securityWarning,
      dashboard_url: resolvedLoginUrl,
    },
    [],
    emailOpts
  );
};

export const sendDonorWelcomeEmail = async (donorId: number) => {
  try {
    // Use stored function — no raw query
    const res = await pool.query(
      `SELECT public.get_donor_email_data($1) AS data`,
      [donorId]
    );

    const data = res.rows[0]?.data;
    if (!data || !data.email) {
      logger.warn({ donorId }, "Cannot send donor welcome: No email or donor found");
      return;
    }

    await sendDynamicEmail(data.email, 'donor_welcome', {
      donor_name: data.donor_name || 'Valued Donor'
    });
  } catch (error) {
    logger.error({ error, donorId }, "Failed to send donor welcome email");
  }
};

export const sendDonationThankYouEmail = async (donationId: number) => {
  try {
    // Use stored function — no raw queries
    const res = await pool.query(
      `SELECT public.get_donation_email_data($1) AS data`,
      [donationId]
    );

    const data = res.rows[0]?.data;
    if (!data || !data.donor_email) {
      logger.warn({ donationId }, "Cannot send donation thank you email: No email or donation found");
      return;
    }

    // Build in-kind items section from function result
    const items: any[] = data.items || [];
    let inkindSection = "";
    if (items.length > 0) {
      inkindSection = `
      <h3 style="color: #3b7c55; border-bottom: 2px solid #3b7c55; padding-bottom: 8px;">In-Kind Contribution Details</h3>
      <table style="width:100%; border-collapse: collapse; margin: 15px 0;">
        <tr style="background-color: #f3f4f6;">
          <th style="padding: 10px 16px; text-align: left; color: #374151;">Item Name</th>
          <th style="padding: 10px 16px; text-align: left; color: #374151;">Quantity</th>
        </tr>`;
      for (const item of items) {
        inkindSection += `
        <tr>
          <td style="padding: 10px 16px; color: #111827; border-bottom: 1px solid #e5e7eb;">${item.item_name}</td>
          <td style="padding: 10px 16px; color: #111827; border-bottom: 1px solid #e5e7eb;">${item.quantity} ${item.unit || ''}</td>
        </tr>`;
      }
      inkindSection += `</table>`;
    }

    // Build PDF attachment if available
    const attachments: any[] = [];
    if (data.receipt_pdf_url) {
      const fs = require('fs');
      const path = require('path');
      const pdfFilePath = path.join(process.cwd(), data.receipt_pdf_url);
      if (fs.existsSync(pdfFilePath)) {
        attachments.push({
          filename: `Receipt_${data.receipt_no || 'Donation'}.pdf`,
          path: pdfFilePath,
          contentType: 'application/pdf'
        });
      } else {
        logger.warn({ pdfFilePath }, "Receipt PDF file not found on disk, sending email without attachment");
      }
    }

    // Build project section (only if project-specific)
    const projectSection = data.is_project_specific && data.project_linked
      ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;background-color:#f9f9f9;">Project Fund</td><td style="padding:8px;border:1px solid #ddd;">${data.project_linked}</td></tr>`
      : '';

    const g80Status = data.is_80g_applicable ? 'Yes – Eligible under Section 80G' : 'Not Applicable';
    const fcraStatus = data.is_fcra_donation ? 'Yes – FCRA Applicable' : 'Not Applicable';

    const receivedPayments = (data.payments || []).filter((payment: any) =>
      String(payment.payment_status || payment.status || '').trim().toLowerCase() === 'received'
    );
    const donationStatus = String(data.payment_status || data.status || '').trim().toLowerCase();
    if (receivedPayments.length === 0 && donationStatus !== 'received') {
      logger.info({ donationId, donationStatus }, "Skipping donation thank-you email until payment is received");
      return;
    }
    const receivedAmount = receivedPayments.reduce(
      (total: number, payment: any) => total + Number(payment.amount || 0),
      0,
    );
    const purpose = data.purpose || data.donation_purpose || data.project_purpose || '-';

    await sendDynamicEmail(data.donor_email, 'donation_thankyou', {
      donor_name: data.donor_name || 'Valued Donor',
      donor_mobile: data.donor_mobile || 'N/A',
      donation_number: data.donation_no || 'N/A',
      donation_date: data.donation_date ? new Date(data.donation_date).toLocaleDateString('en-IN') : 'N/A',
      amount: `₹${Number(receivedAmount || (donationStatus === 'received' ? data.amount : 0) || 0).toLocaleString('en-IN')}`,
      donation_type: data.donation_type || 'N/A',
      purpose,
      project_section: projectSection,
      is_80g: g80Status,
      is_fcra: fcraStatus,
      inkind_section: inkindSection,
      receipt_number: data.receipt_no || 'Pending',
      receipt_date: data.receipt_date ? new Date(data.receipt_date).toLocaleDateString('en-IN') : 'N/A',
      receipt_amount: receivedAmount ? `₹${Number(receivedAmount).toLocaleString('en-IN')}` : '₹0',
      pan_number: data.pan_number || 'N/A'
    }, attachments);

  } catch (error) {
    logger.error({ error, donationId }, "Failed to send donation thank you email");
  }
};

export const sendBirthdayEmail = async (name: string, email: string) => {
  try {
    await sendDynamicEmail(email, 'birthday_wishes', {
      donor_name: name
    });
  } catch (error) {
    logger.error({ error, email }, "Failed to send birthday email");
  }
};

export interface TrialActivationEmailParams {
  to: string;
  adminName: string;
  orgName: string;
  slug: string;
  password?: string;
  expiryDate?: Date | string;
  trialDays?: number;
  organizationId?: number | null;
  req?: Request;
  isPaid?: boolean;
  planName?: string;
}

export const sendTrialActivationEmail = async (params: TrialActivationEmailParams) => {
  const {
    to,
    adminName,
    orgName,
    slug,
    password,
    expiryDate,
    trialDays = 10,
    organizationId,
    req,
    isPaid = false,
    planName = "Starter",
  } = params;

  try {
    const settingsResult = await pool.query("SELECT public.get_smtp_settings() AS settings");
    const settings = settingsResult.rows[0]?.settings;
    if (!settings) {
      logger.warn("SMTP settings not configured in DB. Skipping trial activation email.");
      return;
    }

    if (!settings.username || !settings.password) {
      logger.warn("SMTP credentials not configured in DB. Skipping trial activation email.");
      return;
    }

    if (!settings.enable_email_delivery) {
      logger.warn("Email delivery is disabled in SMTP settings. Skipping trial activation email.");
      return;
    }

    const resolvedLoginUrl = await getLoginUrl(req, organizationId, undefined, slug);
    const paymentUrl = await getPaymentUrl(req, organizationId, undefined, slug);
    const formattedExpiryDate = expiryDate
      ? new Date(expiryDate).toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      : "N/A";

    const titleText = isPaid
      ? `Welcome to ${orgName} - Portal Provisioned`
      : `Your ${trialDays}-Day Free Trial is Active! 🎉`;

    const subject = isPaid
      ? `Welcome to ${orgName} - Your NGO Management Portal is Ready`
      : `Welcome to ${orgName} - Your ${trialDays}-Day Free Trial is Active!`;

    const fromName = settings.from_name || "iMorse NGO Platform";
    const fromEmail = settings.from_email || settings.username;

    // Rich formatted HTML template
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); padding: 36px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">${fromName}</h1>
              <p style="margin: 8px 0 0; font-size: 15px; color: #e0e7ff;">${titleText}</p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 36px 32px; color: #334155; font-size: 15px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 16px; color: #0f172a;">
                Hello <strong>${adminName || "Administrator"}</strong>,
              </p>
              <p style="color: #475569;">
                Welcome to <strong>${fromName}</strong>! Your organization space for <strong>${orgName}</strong> has been successfully provisioned with its own dedicated subdomain workspace.
              </p>

              <!-- Account Details Card -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px 24px; margin: 28px 0;">
                <h3 style="margin: 0 0 16px; font-size: 13px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                  Organization & Access Credentials
                </h3>
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; width: 150px; vertical-align: top;"><strong>Organization:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${orgName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Subdomain Slug:</strong></td>
                    <td style="padding: 6px 0; color: #4f46e5; font-family: monospace; font-weight: 600;">${slug}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Admin Login Email:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-family: monospace; font-weight: 600;">${to}</td>
                  </tr>
                  ${password
        ? `<tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Temporary Password:</strong></td>
                    <td style="padding: 6px 0; color: #d97706; font-family: monospace; font-weight: 700; font-size: 15px;">${password}</td>
                  </tr>`
        : ""
      }
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Plan:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a;">${isPaid ? planName : `${trialDays}-Day Free Trial`}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>${isPaid ? "Subscription Renewal:" : "Trial Expiry Date:"}</strong></td>
                    <td style="padding: 6px 0; color: ${isPaid ? "#0f172a" : "#dc2626"}; font-weight: 600;">${formattedExpiryDate}</td>
                  </tr>
                </table>
              </div>

              <!-- Direct Payment Link Card -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 18px 20px; margin: 24px 0; text-align: center;">
                <h4 style="margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #166534;">💳 Direct Subscription & Payment Link</h4>
                <p style="margin: 0 0 12px; font-size: 13px; color: #15803d;">
                  You can complete online payment or upgrade your subscription plan anytime via your secure checkout link:
                </p>
                <a href="${paymentUrl}" target="_blank" rel="noopener noreferrer" style="background-color: #16a34a; color: #ffffff; padding: 10px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 13px; display: inline-block;">
                  Access Payment Portal &rarr;
                </a>
                <p style="margin: 8px 0 0; font-size: 12px; color: #4ade80;">
                  <a href="${paymentUrl}" style="color: #166534; word-break: break-all; font-family: monospace;">${paymentUrl}</a>
                </p>
              </div>

              <!-- CTA Button -->
              <div style="text-align: center; margin: 28px 0 20px;">
                <a href="${resolvedLoginUrl}" target="_blank" rel="noopener noreferrer" style="background-color: #4f46e5; color: #ffffff; padding: 14px 36px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; display: inline-block; box-shadow: 0 4px 10px rgba(79, 70, 229, 0.3);">
                  Log In to Your Subdomain Portal &rarr;
                </a>
              </div>

              <!-- URL fallback -->
              <p style="font-size: 13px; color: #94a3b8; text-align: center; margin-bottom: 24px;">
                Direct Subdomain Login URL:<br/>
                <a href="${resolvedLoginUrl}" target="_blank" rel="noopener noreferrer" style="color: #4f46e5; word-break: break-all; font-family: monospace; font-size: 13px;">
                  ${resolvedLoginUrl}
                </a>
              </p>

              <!-- Security Warning -->
              ${password
        ? `<div style="background-color: #fffbeb; border: 1px solid #fef3c7; border-radius: 6px; padding: 12px 16px; margin-top: 24px;">
                <p style="margin: 0; font-size: 13px; color: #92400e;">
                  ⚠️ <strong>Security Notice:</strong> Please log in and change your temporary password immediately upon your first sign in.
                </p>
              </div>`
        : ""
      }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.</p>
              <p style="margin: 4px 0 0; color: #94a3b8;">If you did not request this account, please contact support.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ messageId: info.messageId, to, slug }, "Trial activation / organization welcome email sent successfully");
  } catch (error) {
    logger.error({ error, to, slug }, "Failed to send trial activation / organization welcome email");
  }
};

/**
 * Send 6-Digit Email Verification OTP
 */
export const sendOtpEmail = async ({
  to,
  otp,
  expiresInMinutes = 10,
}: {
  to: string;
  otp: string;
  expiresInMinutes?: number;
}) => {
  try {
    const settingsResult = await pool.query('SELECT public.get_smtp_settings() AS settings');
    const settings = settingsResult.rows[0]?.settings;
    if (!settings || !settings.username || !settings.password) {
      logger.warn("SMTP credentials not configured in DB. Simulating OTP email send.");
      logger.info({ to, otp }, "OTP code for verification (SIMULATED)");
      return;
    }

    if (!settings.enable_email_delivery) {
      logger.warn("Email delivery is disabled in SMTP settings. Simulating OTP email send.");
      logger.info({ to, otp }, "OTP code for verification (SIMULATED)");
      return;
    }

    const fromName = settings.from_name || "NGO Management Suite";
    const fromEmail = settings.from_email || settings.username;

    const subject = `${otp} is your verification code - NGO Management Suite`;
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 0; }
    .card { max-width: 520px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    .header { background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%); padding: 32px 24px; text-align: center; color: #ffffff; }
    .body { padding: 32px 24px; text-align: center; }
    .otp-box { background: #f8fafc; border: 2px dashed #4f46e5; border-radius: 12px; padding: 18px; margin: 24px 0; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #4f46e5; font-family: monospace; }
    .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h2 style="margin: 0; font-size: 22px;">Email Verification</h2>
      <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">14-Day Free Trial Organization Setup</p>
    </div>
    <div class="body">
      <p style="font-size: 15px; color: #334155; margin: 0 0 16px;">
        Use the one-time verification code below to verify your email address and create your NGO workspace.
      </p>
      <div class="otp-box">${otp}</div>
      <p style="font-size: 13px; color: #64748b; margin: 0;">
        ⏱️ This code is valid for <strong>${expiresInMinutes} minutes</strong>. If you did not request this, please disregard this email.
      </p>
    </div>
    <div class="footer">
      &copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.
    </div>
  </div>
</body>
</html>
`;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ to, otp }, "Verification OTP email sent successfully");
  } catch (error) {
    logger.error({ error, to }, "Failed to send OTP verification email");
  }
};

export interface TrialUpdatedEmailParams {
  to: string;
  adminName: string;
  orgName: string;
  slug: string;
  expiryDate: Date | string;
  trialDaysRemaining?: number;
  organizationId?: number | null;
  req?: Request;
}

export const sendTrialUpdatedEmail = async (params: TrialUpdatedEmailParams) => {
  const {
    to,
    adminName,
    orgName,
    slug,
    expiryDate,
    trialDaysRemaining,
    organizationId,
    req,
  } = params;

  try {
    const settingsResult = await pool.query("SELECT public.get_smtp_settings() AS settings");
    const settings = settingsResult.rows[0]?.settings;
    if (!settings || !settings.username || !settings.password || !settings.enable_email_delivery) {
      logger.warn("SMTP credentials not configured or disabled in DB. Skipping trial updated email.");
      return;
    }

    const resolvedLoginUrl = await getLoginUrl(req, organizationId, undefined, slug);
    const formattedExpiryDate = expiryDate
      ? new Date(expiryDate).toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      : "N/A";

    const fromName = settings.from_name || "iMorse NGO Platform";
    const fromEmail = settings.from_email || settings.username;
    const subject = `Trial Updated: Your Free Trial for ${orgName} has been Extended! 🎉`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #059669 0%, #0d9488 100%); padding: 36px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">${fromName}</h1>
              <p style="margin: 8px 0 0; font-size: 15px; color: #d1fae5;">Trial Days & Validity Updated! ✨</p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 36px 32px; color: #334155; font-size: 15px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 16px; color: #0f172a;">
                Hello <strong>${adminName || "Administrator"}</strong>,
              </p>
              <p style="color: #475569;">
                Great news! The trial duration and subscription validity for your organization <strong>${orgName}</strong> have been updated by the super admin team.
              </p>

              <!-- Trial Details Card -->
              <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 20px 24px; margin: 28px 0;">
                <h3 style="margin: 0 0 16px; font-size: 13px; font-weight: 700; color: #065f46; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #a7f3d0; padding-bottom: 8px;">
                  Updated Workspace Validity
                </h3>
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; color: #047857; width: 150px; vertical-align: top;"><strong>Organization:</strong></td>
                    <td style="padding: 6px 0; color: #064e3b; font-weight: 600;">${orgName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #047857; vertical-align: top;"><strong>Subdomain:</strong></td>
                    <td style="padding: 6px 0; color: #059669; font-family: monospace; font-weight: 600;">${slug}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #047857; vertical-align: top;"><strong>New Expiry Date:</strong></td>
                    <td style="padding: 6px 0; color: #064e3b; font-weight: 700; font-size: 15px;">${formattedExpiryDate}</td>
                  </tr>
                  ${trialDaysRemaining !== undefined
        ? `
                  <tr>
                    <td style="padding: 6px 0; color: #047857; vertical-align: top;"><strong>Days Remaining:</strong></td>
                    <td style="padding: 6px 0; color: #059669; font-weight: 700;">${trialDaysRemaining} Days</td>
                  </tr>
                  `
        : ""
      }
                </table>
              </div>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 32px 0 20px 0;">
                <tr>
                  <td align="center">
                    <a href="${resolvedLoginUrl}" target="_blank" style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 15px; font-weight: 600; text-decoration: none; padding: 14px 36px; border-radius: 8px; box-shadow: 0 4px 10px rgba(5, 150, 105, 0.25);">
                      Access Your Workspace &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 0;">
                Direct URL: <a href="${resolvedLoginUrl}" style="color: #059669; word-break: break-all;">${resolvedLoginUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; color: #94a3b8; font-size: 12px;">
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ to, orgName, formattedExpiryDate }, "Trial updated email sent successfully");
  } catch (error) {
    logger.error({ error, to }, "Failed to send trial updated email");
  }
};

export interface ExpiryReminderEmailParams {
  to: string;
  adminName: string;
  orgName: string;
  slug: string;
  isTrial: boolean;
  planName?: string;
  daysRemaining: number;
  expiryDate: Date | string;
  organizationId?: number | null;
  req?: Request;
}

export const sendExpiryReminderEmail = async (params: ExpiryReminderEmailParams) => {
  const {
    to,
    adminName,
    orgName,
    slug,
    isTrial,
    planName = "Starter",
    daysRemaining,
    expiryDate,
    organizationId,
    req,
  } = params;

  try {
    const settingsResult = await pool.query("SELECT public.get_smtp_settings() AS settings");
    const settings = settingsResult.rows[0]?.settings;
    if (!settings || !settings.username || !settings.password || !settings.enable_email_delivery) {
      logger.warn("SMTP credentials not configured or disabled in DB. Skipping expiry reminder email.");
      return;
    }

    const subscriptionUrl = await getSubscriptionUrl(req, organizationId, undefined, slug);
    const paymentUrl = await getPaymentUrl(req, organizationId, undefined, slug);
    const resolvedLoginUrl = await getLoginUrl(req, organizationId, undefined, slug);

    const formattedExpiryDate = expiryDate
      ? new Date(expiryDate).toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      : "Soon";

    const fromName = settings.from_name || "iMorse NGO Platform";
    const fromEmail = settings.from_email || settings.username;

    const daysText = daysRemaining <= 0
      ? "today"
      : daysRemaining === 1
        ? "in 1 day (Tomorrow)"
        : `in ${daysRemaining} days`;

    const subject = isTrial
      ? `[Action Required] Your Free Trial for ${orgName} Expires ${daysText}!`
      : `[Renewal Notice] Your ${planName} Subscription for ${orgName} Expires ${daysText}!`;

    const headerGradient = isTrial
      ? "linear-gradient(135deg, #d97706 0%, #b45309 100%)"
      : "linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)";

    const primaryColor = isTrial ? "#d97706" : "#4f46e5";
    const highlightBg = isTrial ? "#fffbeb" : "#eef2ff";
    const highlightBorder = isTrial ? "#fde68a" : "#c7d2fe";
    const textColor = isTrial ? "#92400e" : "#3730a3";

    const actionHeadline = isTrial
      ? `Your ${daysRemaining <= 0 ? "Free Trial Has Ended" : `Free Trial is Expiring ${daysText}`}`
      : `Your ${planName} Subscription is Expiring ${daysText}`;

    const actionDescription = isTrial
      ? `Your organization's <strong>${orgName}</strong> free trial is scheduled to expire on <strong>${formattedExpiryDate}</strong>. To ensure uninterrupted access for your staff, volunteers, and beneficiary records, please complete your online payment or upgrade to a full subscription plan.`
      : `Your organization's <strong>${orgName}</strong> package (${planName}) is scheduled to renew / expire on <strong>${formattedExpiryDate}</strong>. Please renew your subscription to maintain active access and features.`;

    const ctaText = isTrial ? "Upgrade to Paid Plan & Pay Online →" : "Renew Subscription & Pay Online →";

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background: ${headerGradient}; padding: 36px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">${fromName}</h1>
              <p style="margin: 8px 0 0; font-size: 15px; color: #ffffff; opacity: 0.95;">${actionHeadline}</p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 36px 32px; color: #334155; font-size: 15px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 16px; color: #0f172a;">
                Hello <strong>${adminName || "Administrator"}</strong>,
              </p>
              <p style="color: #475569;">
                ${actionDescription}
              </p>

              <!-- Validity Card -->
              <div style="background-color: ${highlightBg}; border: 1px solid ${highlightBorder}; border-radius: 8px; padding: 20px 24px; margin: 28px 0;">
                <h3 style="margin: 0 0 16px; font-size: 13px; font-weight: 700; color: ${textColor}; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid ${highlightBorder}; padding-bottom: 8px;">
                  Subscription Expiry Summary
                </h3>
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; width: 150px; vertical-align: top;"><strong>Organization:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${orgName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Subdomain:</strong></td>
                    <td style="padding: 6px 0; color: ${primaryColor}; font-family: monospace; font-weight: 600;">${slug}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Current Plan:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${isTrial ? "14-Day Free Trial" : planName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Expiry Date:</strong></td>
                    <td style="padding: 6px 0; color: #dc2626; font-weight: 700; font-size: 15px;">${formattedExpiryDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;"><strong>Days Remaining:</strong></td>
                    <td style="padding: 6px 0; color: #dc2626; font-weight: 700;">${daysRemaining <= 0 ? "Expired / Ended" : `${daysRemaining} Day${daysRemaining > 1 ? "s" : ""}`}</td>
                  </tr>
                </table>
              </div>

              <!-- CTA Button (Direct to Payment Checkout) -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 32px 0 20px 0;">
                <tr>
                  <td align="center">
                    <a href="${paymentUrl}" target="_blank" style="display: inline-block; background-color: ${primaryColor}; color: #ffffff; font-size: 15px; font-weight: 600; text-decoration: none; padding: 14px 36px; border-radius: 8px; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);">
                      ${ctaText}
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 0;">
                Direct Payment Link:<br/>
                <a href="${paymentUrl}" style="color: ${primaryColor}; word-break: break-all; font-family: monospace; font-size: 12px;">${paymentUrl}</a>
              </p>

              <div style="margin-top: 24px; padding: 12px 16px; background-color: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                💡 <strong>Need Help?</strong> You can also log into your tenant admin portal at <a href="${resolvedLoginUrl}" style="color: ${primaryColor};">${resolvedLoginUrl}</a> and navigate to the <strong>Subscription</strong> section to select a package and complete payment.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; color: #94a3b8; font-size: 12px;">
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.</p>
              <p style="margin: 4px 0 0; color: #cbd5e1;">You are receiving this automated email notification regarding your organization's subscription status.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ messageId: info.messageId, to, orgName, daysRemaining, isTrial }, "Expiry reminder email sent successfully");
  } catch (error) {
    logger.error({ error, to, orgName }, "Failed to send expiry reminder email");
  }
};

export interface PaymentLinkEmailParams {
  to: string;
  adminName: string;
  orgName: string;
  slug: string;
  isTrial?: boolean;
  planName?: string;
  expiryDate?: Date | string;
  daysRemaining?: number;
  organizationId?: number | null;
  customMessage?: string;
  req?: Request;
}

export const sendPaymentLinkEmail = async (params: PaymentLinkEmailParams) => {
  const {
    to,
    adminName,
    orgName,
    slug,
    isTrial = false,
    planName = "Starter",
    expiryDate,
    daysRemaining,
    organizationId,
    customMessage,
    req,
  } = params;

  try {
    const settingsResult = await pool.query("SELECT public.get_smtp_settings() AS settings");
    const settings = settingsResult.rows[0]?.settings;
    if (!settings || !settings.username || !settings.password) {
      logger.error("SMTP credentials not configured in DB. Cannot send payment link email.");
      throw new Error("SMTP credentials are not configured in Super Admin > Email Configuration / SMTP Settings.");
    }
    if (!settings.enable_email_delivery) {
      logger.error("Email delivery is disabled in SMTP settings. Cannot send payment link email.");
      throw new Error("Email delivery is currently disabled in Super Admin > SMTP Settings. Please toggle 'Enable Email Delivery' to ON.");
    }

    const paymentUrl = await getPaymentUrl(req, organizationId, undefined, slug);
    const resolvedLoginUrl = await getLoginUrl(req, organizationId, undefined, slug);

    const formattedExpiryDate = expiryDate
      ? new Date(expiryDate).toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      : "N/A";

    const fromName = settings.from_name || "iMorse NGO Platform";
    const fromEmail = settings.from_email || settings.username;
    const subject = isTrial
      ? `Subscription & Payment Link for ${orgName}`
      : `Subscription Renewal & Payment Link for ${orgName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 36px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">${fromName}</h1>
              <p style="margin: 8px 0 0; font-size: 15px; color: #d1fae5;">Subscription & Payment Checkout Link 💳</p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 36px 32px; color: #334155; font-size: 15px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 16px; color: #0f172a;">
                Hello <strong>${adminName || "Administrator"}</strong>,
              </p>
              <p style="color: #475569;">
                ${customMessage
        ? customMessage
        : `Please find below your direct subscription payment link for <strong>${orgName}</strong>. You can choose a suitable package, complete online payment, or review bank transfer details to keep your portal active.`
      }
              </p>

              <!-- Subscription Overview Card -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px 24px; margin: 28px 0;">
                <h3 style="margin: 0 0 16px; font-size: 13px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #bbf7d0; padding-bottom: 8px;">
                  Organization & Subscription Summary
                </h3>
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="padding: 6px 0; color: #166534; width: 150px; vertical-align: top;"><strong>Organization:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${orgName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #166534; vertical-align: top;"><strong>Subdomain:</strong></td>
                    <td style="padding: 6px 0; color: #059669; font-family: monospace; font-weight: 600;">${slug}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #166534; vertical-align: top;"><strong>Current Plan:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a; font-weight: 600;">${isTrial ? "Free Trial" : planName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #166534; vertical-align: top;"><strong>Expiry / Renewal:</strong></td>
                    <td style="padding: 6px 0; color: #0f172a;">${formattedExpiryDate}</td>
                  </tr>
                  ${daysRemaining !== undefined
        ? `<tr>
                    <td style="padding: 6px 0; color: #166534; vertical-align: top;"><strong>Status:</strong></td>
                    <td style="padding: 6px 0; color: ${daysRemaining <= 0 ? "#dc2626" : "#059669"}; font-weight: 700;">
                      ${daysRemaining <= 0 ? "Trial Ended / Expired" : `${daysRemaining} Days Remaining`}
                    </td>
                  </tr>`
        : ""
      }
                </table>
              </div>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 32px 0 20px 0;">
                <tr>
                  <td align="center">
                    <a href="${paymentUrl}" target="_blank" style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 16px; font-weight: 700; text-decoration: none; padding: 15px 40px; border-radius: 8px; box-shadow: 0 4px 12px rgba(5, 150, 105, 0.3);">
                      Complete Payment & Upgrade Plan &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Direct URL Fallback -->
              <p style="font-size: 13px; color: #64748b; text-align: center; margin-bottom: 24px;">
                Direct Checkout URL:<br/>
                <a href="${paymentUrl}" target="_blank" rel="noopener noreferrer" style="color: #059669; word-break: break-all; font-family: monospace; font-size: 13px;">
                  ${paymentUrl}
                </a>
              </p>

              <!-- Payment Methods Details -->
              <div style="margin-top: 24px; padding: 14px 18px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
                <p style="margin: 0 0 6px 0; font-weight: 600; color: #1e293b;">💡 Flexible Payment Options:</p>
                <ul style="margin: 0; padding-left: 20px; color: #64748b;">
                  <li><strong>Instant Online Checkout:</strong> Debit/Credit Cards, UPI, NetBanking.</li>
                  <li><strong>Offline / Bank Transfer:</strong> Bank NEFT/RTGS details available on the payment portal.</li>
                  <li><strong>Admin Portal Login:</strong> <a href="${resolvedLoginUrl}" style="color: #059669;">${resolvedLoginUrl}</a></li>
                </ul>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 24px; text-align: center; color: #94a3b8; font-size: 12px;">
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.</p>
              <p style="margin: 4px 0 0; color: #cbd5e1;">If you have any questions, reply directly to this email or contact support.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ messageId: info.messageId, to, orgName, slug }, "Payment link email sent successfully");
    return { success: true, messageId: info.messageId, paymentUrl };
  } catch (error) {
    logger.error({ error, to, orgName }, "Failed to send payment link email");
    throw error;
  }
};

export interface DemoBookingEmailParams {
  to: string;
  fullName: string;
  organizationName: string;
  phone?: string | null;
  organizationType?: string | null;
  preferredDate?: Date | string | null;
  preferredTime?: string | null;
  beneficiaryCount?: string | null;
  userCount?: string | null;
  message?: string | null;
}

/**
 * Send Instant Demo Request Confirmation Email to Requester
 */
export const sendDemoBookingConfirmationEmail = async (params: DemoBookingEmailParams) => {
  const {
    to,
    fullName,
    organizationName,
    phone,
    organizationType,
    preferredDate,
    preferredTime,
    beneficiaryCount,
    userCount,
    message,
  } = params;

  try {
    const settingsResult = await pool.query("SELECT public.get_smtp_settings() AS settings");
    const settings = settingsResult.rows[0]?.settings;
    if (!settings) {
      logger.warn("SMTP settings not configured in DB. Skipping demo confirmation email.");
      return;
    }

    if (!settings.username || !settings.password) {
      logger.warn("SMTP credentials not configured in DB. Skipping demo confirmation email.");
      return;
    }

    if (!settings.enable_email_delivery) {
      logger.warn("Email delivery is disabled in SMTP settings. Skipping demo confirmation email.");
      return;
    }

    const fromName = settings.from_name || "iMorse NGO Platform";
    const fromEmail = settings.from_email || settings.username;
    const subject = `Demo Request Received: ${organizationName} | ${fromName}`;

    const formattedDate = preferredDate
      ? new Date(preferredDate).toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "To be scheduled with representative";

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; box-shadow: 0 6px 18px rgba(0,0,0,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%); padding: 36px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; color: #ffffff;">${fromName}</h1>
              <p style="margin: 8px 0 0; font-size: 15px; color: #e0f2fe;">Demo Request Received 🎉</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 36px 32px; color: #334155; font-size: 15px; line-height: 1.6;">
              <p style="margin-top: 0; font-size: 16px; color: #0f172a;">
                Hello <strong>${fullName || "Valued NGO Partner"}</strong>,
              </p>
              <p style="color: #475569;">
                Thank you for your interest in <strong>${fromName}</strong>! We have received your demo booking request for <strong>${organizationName}</strong>. Our product specialist is reviewing your requirements and will reach out to you shortly to conduct your personalized walkthrough.
              </p>

              <!-- Request Summary Box -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px 24px; margin: 24px 0;">
                <p style="margin: 0 0 14px; font-weight: 700; color: #0f172a; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                  📋 Demo Request Summary
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px; color: #334155;">
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; width: 40%;">Organization:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${organizationName}</td>
                  </tr>
                  ${organizationType ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Organization Type:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${organizationType}</td>
                  </tr>` : ""}
                  ${phone ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Contact Phone:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${phone}</td>
                  </tr>` : ""}
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Preferred Date:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${formattedDate}</td>
                  </tr>
                  ${preferredTime ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Preferred Time Slot:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${preferredTime}</td>
                  </tr>` : ""}
                  ${beneficiaryCount ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Beneficiary Scale:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${beneficiaryCount}</td>
                  </tr>` : ""}
                  ${userCount ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b;">Team Members / Users:</td>
                    <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">${userCount}</td>
                  </tr>` : ""}
                  ${message ? `
                  <tr>
                    <td style="padding: 6px 0; color: #64748b; vertical-align: top;">Notes:</td>
                    <td style="padding: 6px 0; color: #334155; font-style: italic;">"${message}"</td>
                  </tr>` : ""}
                </table>
              </div>

              <!-- Next Steps -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px 20px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 14px; color: #166534;">
                  ✨ <strong>What happens next?</strong><br/>
                  Our solutions expert will contact you via email / phone to confirm your preferred session time and share the video call link.
                </p>
              </div>

              <p style="margin-bottom: 0; color: #64748b; font-size: 14px;">
                If you have urgent questions, feel free to reply directly to this email.<br/><br/>
                Warm regards,<br/>
                <strong>The ${fromName} Team</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8;">
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${fromName}. All rights reserved.</p>
              <p style="margin: 4px 0 0; color: #cbd5e1;">This is an automated confirmation of your demo request on ${fromName}.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = nodemailer.createTransport({
      host: settings.host || "smtp.gmail.com",
      port: Number(settings.port) || 587,
      secure: settings.secure,
      auth: {
        user: settings.username,
        pass: settings.password,
      },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      html,
    });

    logger.info({ messageId: info.messageId, to, organizationName }, "Demo booking confirmation email sent successfully");
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error({ error, to, organizationName }, "Failed to send demo booking confirmation email");
  }
};

export default {
  sendDynamicEmail,
  sendWelcomeEmail,
  sendDonorWelcomeEmail,
  sendDonationThankYouEmail,
  sendBirthdayEmail,
  sendTrialActivationEmail,
  sendTrialUpdatedEmail,
  sendExpiryReminderEmail,
  sendPaymentLinkEmail,
  sendOtpEmail,
  sendDemoBookingConfirmationEmail,
};
