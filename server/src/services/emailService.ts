import nodemailer from "nodemailer";
import pino from "pino";
import { EmailTemplateService } from "./emailTemplateService";
import pool from "../db/db";

const logger = pino();
const dashboardLoginUrl = `${process.env.CLIENT_URL || process.env.FRONTEND_URL || "https://ngo-dev.imorse.digital"}/auth/login`;

export const sendDynamicEmail = async (
  to: string,
  templateType: string,
  variables: Record<string, string>,
  attachments: any[] = [],
  options: { skipLayout?: boolean } = {}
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

    const dbTemplate = await EmailTemplateService.getTemplateByType(templateType);
    
    if (!dbTemplate) {
      logger.error({ templateType }, "Email template not found in database.");
      return;
    }

    let subject = dbTemplate.subject;
    let html = dbTemplate.body_html;

    const emailVariables = {
      dashboard_url: dashboardLoginUrl,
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
        .replace(/\{\{dashboard_url\}\}/g, dashboardLoginUrl);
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
  password?: string
) => {
  const passwordSection = password ? `<p style="margin: 10px 0; font-size: 16px; color: #111827;"><strong>Temporary password:</strong> ${password}</p>` : "";
  const securityWarning = password ? `
    <p style="color: #a8271e; font-size: 16px; margin-bottom: 25px;">
      <span style="font-size: 16px;">⚠️</span> For your security, please change this password immediately after your first login.
    </p>
  ` : "";

  // Delegate to dynamic email sender
    await sendDynamicEmail(to, 'welcome_user', {
    name,
    role,
    email: to,
    password_section: passwordSection,
      security_warning: securityWarning,
    dashboard_url: dashboardLoginUrl,
  });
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
      donor_name:      data.donor_name    || 'Valued Donor',
      donor_mobile:    data.donor_mobile  || 'N/A',
      donation_number: data.donation_no   || 'N/A',
      donation_date:   data.donation_date ? new Date(data.donation_date).toLocaleDateString('en-IN') : 'N/A',
      amount:          `₹${Number(receivedAmount || (donationStatus === 'received' ? data.amount : 0) || 0).toLocaleString('en-IN')}`,
      donation_type:   data.donation_type || 'N/A',
      purpose,
      project_section: projectSection,
      is_80g:          g80Status,
      is_fcra:         fcraStatus,
      inkind_section:  inkindSection,
      receipt_number:  data.receipt_no    || 'Pending',
      receipt_date:    data.receipt_date  ? new Date(data.receipt_date).toLocaleDateString('en-IN') : 'N/A',
      receipt_amount:  receivedAmount ? `₹${Number(receivedAmount).toLocaleString('en-IN')}` : '₹0',
      pan_number:      data.pan_number    || 'N/A'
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

export default {
  sendDynamicEmail,
  sendWelcomeEmail,
  sendDonorWelcomeEmail,
  sendDonationThankYouEmail,
  sendBirthdayEmail
};
