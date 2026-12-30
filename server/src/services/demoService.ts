import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { sendTrialActivationEmail, sendOtpEmail, sendDemoBookingConfirmationEmail } from "@src/services/emailService";
import { createAdminNotification } from "@src/services/adminNotificationService";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const demoService = {
  /**
   * Submit a new Book a Demo request (Public) - via stored procedure fn_demo_submit_request
   */
  submitDemoRequest: async (req: Request, res: Response) => {
    try {
      const {
        full_name,
        email,
        phone,
        organization_name,
        organization_type,
        beneficiary_count,
        user_count,
        preferred_date,
        preferred_time,
        message,
      } = req.body;

      if (!full_name || !email || !organization_name) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Full name, email, and organization name are required.",
        });
      }

      const validDate = preferred_date && !isNaN(new Date(preferred_date).getTime()) 
        ? new Date(preferred_date) 
        : null;

      const result = await pool.query(
        `SELECT * FROM public.fn_demo_submit_request($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          full_name,
          email,
          phone || null,
          organization_name,
          organization_type || null,
          beneficiary_count || null,
          user_count || null,
          validDate,
          preferred_time || null,
          message || null,
        ]
      );

      const demo = result.rows[0];

      // Dispatch Super Admin In-App Notification
      createAdminNotification({
        type: "book_trial",
        title: "New Demo Booking Request",
        message: `${full_name} (${email}) submitted a demo request for "${organization_name}".`,
        metadata: { demo_id: demo.id, organization_name, email, full_name },
        link: "/admin/demos",
      });

      // Dispatch Confirmation Email to Requester
      sendDemoBookingConfirmationEmail({
        to: email,
        fullName: full_name,
        organizationName: organization_name,
        phone,
        organizationType: organization_type,
        preferredDate: validDate,
        preferredTime: preferred_time,
        beneficiaryCount: beneficiary_count,
        userCount: user_count,
        message,
      }).catch((emailErr) => {
        console.error("Failed to send demo booking confirmation email:", emailErr);
      });

      return res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: "Your demo request has been submitted successfully! Our team will contact you shortly.",
        data: demo,
      });
    } catch (err: any) {
      console.error("Error submitting demo request:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to submit demo request: " + (err.message || ""),
      });
    }
  },

  /**
   * List all demo requests (Super Admin) - via stored procedure fn_demo_get_requests
   */
  getDemoRequests: async (req: Request, res: Response) => {
    try {
      const { search, status, date_from, date_to } = req.query;

      const result = await pool.query(
        `SELECT * FROM public.fn_demo_get_requests($1, $2, $3, $4)`,
        [
          search ? String(search).trim() : null,
          status && status !== "All" ? String(status) : null,
          date_from ? new Date(String(date_from)) : null,
          date_to ? new Date(String(date_to)) : null,
        ]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows,
      });
    } catch (err: any) {
      console.error("Error fetching demo requests:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch demo requests",
      });
    }
  },

  /**
   * Suspend / Resume linked Trial Organization (Super Admin) - via stored procedure fn_demo_toggle_trial_status
   */
  toggleTrialStatus: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const result = await pool.query(
        `SELECT * FROM public.fn_demo_toggle_trial_status($1, $2)`,
        [Number(id), Boolean(status)]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Trial organization ${status ? "resumed/activated" : "suspended"} successfully`,
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error toggling trial status:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to update trial organization status: " + (err.message || ""),
      });
    }
  },

  /**
   * Update demo request status & notes (Super Admin) - via stored procedure fn_demo_update_status
   */
  updateDemoStatus: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      const result = await pool.query(
        `SELECT * FROM public.fn_demo_update_status($1, $2, $3)`,
        [Number(id), status || null, notes || null]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Demo request not found",
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Demo request updated successfully",
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error updating demo request:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to update demo request: " + (err.message || ""),
      });
    }
  },

  /**
   * Activate Custom Free Trial Organization from Demo Request (Super Admin) - via stored procedure fn_demo_activate_trial
   */
  activateTrial: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { admin_password = "Password@123", trial_days = 10 } = req.body;

      const days = Number(trial_days) > 0 ? Number(trial_days) : 10;

      // Lookup demo request info for slug generation and notification
      const demoCheck = await pool.query(
        "SELECT * FROM public.demo_requests WHERE id = $1",
        [Number(id)]
      );

      if (demoCheck.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Demo request not found",
        });
      }

      const demo = demoCheck.rows[0];
      if (demo.trial_org_id) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "A trial organization has already been activated for this demo request.",
        });
      }

      // Generate unique slug
      const baseSlug = generateSlug(demo.organization_name) || "ngo-trial";
      let slug = baseSlug;
      let counter = 1;
      while (true) {
        const slugExists = await pool.query(
          "SELECT public.fn_demo_check_slug_exists($1) AS exists",
          [slug]
        );
        if (!slugExists.rows[0]?.exists) break;
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      const passwordHash = await bcrypt.hash(admin_password, 10);

      // Execute trial activation inside PostgreSQL stored procedure
      const result = await pool.query(
        `SELECT * FROM public.fn_demo_activate_trial($1, $2, $3, $4)`,
        [Number(id), slug, passwordHash, days]
      );

      const row = result.rows[0];

      // Send Trial Activation & Subdomain Access Email asynchronously
      sendTrialActivationEmail({
        to: demo.email,
        adminName: demo.full_name,
        orgName: demo.organization_name,
        slug,
        password: admin_password,
        expiryDate: row.trial_expiry,
        trialDays: days,
        organizationId: Number(row.organization_id),
        req,
      }).catch((err) => {
        console.error("Failed to send trial activation email:", err);
      });

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "create_trial_org",
        title: "Trial Organization Activated",
        message: `Trial organization "${demo.organization_name}" (${slug}) was activated for ${days} days from demo booking #${id}.`,
        metadata: { organization_id: Number(row.organization_id), slug, demo_id: Number(id), days },
        link: "/admin/organizations",
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `${days}-Day Free Trial activated successfully for ${demo.organization_name}! Organization Slug: ${slug}`,
        data: {
          organization_id: row.organization_id,
          slug: row.organization_slug,
          admin_email: row.admin_email,
          temporary_password: admin_password,
          trial_expiry: row.trial_expiry,
        },
      });
    } catch (err: any) {
      console.error("Error activating trial from demo request:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to activate trial: " + (err.message || ""),
      });
    }
  },

  /**
   * Send Email Verification OTP (Public) - via stored procedure fn_demo_save_otp
   */
  sendVerificationOtp: async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      if (!email || !email.trim()) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Email address is required.",
        });
      }

      const cleanEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Please enter a valid email address.",
        });
      }

      // Check if user account with this email already exists via helper function
      const userExists = await pool.query(
        "SELECT public.fn_demo_check_email_exists($1) AS exists",
        [cleanEmail]
      );
      if (userExists.rows[0]?.exists) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "An account with this email address already exists. Please sign in or use another email.",
        });
      }

      // Generate 6-digit numeric OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes expiry

      // Save OTP via stored procedure
      await pool.query(
        "SELECT public.fn_demo_save_otp($1, $2, $3)",
        [cleanEmail, otp, expiresAt]
      );

      // Send OTP via email asynchronously
      sendOtpEmail({
        to: cleanEmail,
        otp,
        expiresInMinutes: 10,
      }).catch((err) => {
        console.error("Error sending OTP email:", err);
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `A 6-digit verification code has been sent to ${cleanEmail}. Please check your inbox.`,
      });
    } catch (err: any) {
      console.error("Error sending verification OTP:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to send verification code: " + (err.message || ""),
      });
    }
  },

  /**
   * Verify Email OTP (Public) - via stored procedure fn_demo_verify_otp
   */
  verifyEmailOtp: async (req: Request, res: Response) => {
    try {
      const { email, otp } = req.body;

      if (!email || !otp) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Email and OTP code are required.",
        });
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanOtp = otp.toString().trim();

      const verifyRes = await pool.query(
        "SELECT public.fn_demo_verify_otp($1, $2) AS verified",
        [cleanEmail, cleanOtp]
      );

      if (!verifyRes.rows[0]?.verified) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid or expired verification code. Please check and try again.",
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Email verified successfully! ✓",
      });
    } catch (err: any) {
      console.error("Error verifying OTP:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to verify OTP: " + (err.message || ""),
      });
    }
  },

  /**
   * Directly create a Free Trial Organization by user (Public Trial Registration)
   */
  startDirectTrial: async (req: Request, res: Response) => {
    const client = await pool.connect();
    try {
      const {
        organization_name,
        name,
        admin_name,
        email,
        admin_email,
        phone,
        password,
        admin_password,
        organization_type,
        ngo_type = "NGO / Non-Profit",
        ngo_objective,
        custom_slug,
        slug: requestedSlug,
        registration_no,
        registration_date,
        date_of_establishment,
        registered_under_act,
        website_url,
        social_media_links,
        org_email,
        org_phone,
        ceo_name,
        ceo_contact,
        chairperson_name,
        chairperson_contact,
        trial_days = 14,
        otp,
      } = req.body;

      const cleanOrgName = (organization_name || name || "").trim();
      const cleanAdminName = (admin_name || "").trim();
      const cleanEmail = (admin_email || email || "").trim().toLowerCase();
      const cleanPassword = (admin_password || password || "");
      const cleanPhone = (phone || org_phone || "").trim() || null;
      const cleanNgoType = (ngo_type || organization_type || "NGO / Non-Profit").trim();

      if (!cleanOrgName) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization name is required.",
        });
      }

      if (!cleanAdminName) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Admin full name is required.",
        });
      }

      if (!cleanEmail) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Official admin email is required.",
        });
      }

      if (!cleanPassword || cleanPassword.length < 6) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Password must be at least 6 characters long.",
        });
      }

      // Check if admin email already exists in users table
      const userExists = await client.query(
        "SELECT public.fn_demo_check_email_exists($1) AS exists",
        [cleanEmail]
      );
      if (userExists.rows[0]?.exists) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "An account with this email address already exists. Please sign in or use another email.",
        });
      }

      // If OTP is provided, verify it
      if (otp) {
        const verifyOtpRes = await client.query(
          "SELECT public.fn_demo_verify_otp($1, $2) AS verified",
          [cleanEmail, otp.toString().trim()]
        );
        if (!verifyOtpRes.rows[0]?.verified) {
          // Check if already verified earlier
          const verifiedCheck = await client.query(
            "SELECT 1 FROM public.email_verification_otps WHERE LOWER(email) = $1 AND verified = TRUE LIMIT 1",
            [cleanEmail]
          );
          if (verifiedCheck.rows.length === 0) {
            return res.status(HttpStatusCodes.BAD_REQUEST).json({
              success: false,
              message: "Please verify your email address with the 6-digit OTP code before proceeding.",
            });
          }
        }
      }

      await client.query("BEGIN");

      // Generate or sanitize unique slug
      const rawSlug = (custom_slug || requestedSlug || "").trim() || cleanOrgName;
      const baseSlug = generateSlug(rawSlug) || "ngo-workspace";
      let finalSlug = baseSlug;
      let counter = 1;
      while (true) {
        const slugCheck = await client.query(
          "SELECT public.fn_demo_check_slug_exists($1) AS exists",
          [finalSlug]
        );
        if (!slugCheck.rows[0]?.exists) break;
        finalSlug = `${baseSlug}-${counter}`;
        counter++;
      }

      // Trial dates
      const days = Number(trial_days) > 0 ? Number(trial_days) : 14;
      const startDate = new Date();
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + days);

      const passwordHash = await bcrypt.hash(cleanPassword, 10);

      const sanitizePhone = (val?: any): string | null => {
        if (!val) return null;
        const s = String(val).trim();
        if (s.includes("@") || s.length < 5) return null;
        return s;
      };

      const cleanOrgPhone = sanitizePhone(org_phone || phone);
      const cleanCeoName = ceo_name && String(ceo_name).trim() ? String(ceo_name).trim() : null;
      const cleanCeoContact = sanitizePhone(ceo_contact);
      const cleanChairpersonName = chairperson_name && String(chairperson_name).trim() ? String(chairperson_name).trim() : null;
      const cleanChairpersonContact = sanitizePhone(chairperson_contact);

      // Create Organization with Admin User via stored procedure
      const orgResult = await client.query(`
        SELECT * FROM public.fn_create_organization_with_admin(
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
        )
      `, [
        cleanOrgName,
        finalSlug,
        (org_email || cleanEmail).trim() || null,
        cleanOrgPhone,
        cleanAdminName,
        cleanEmail,
        passwordHash,
        cleanNgoType || null,
        (ngo_objective || "").trim() || null,
        (registration_no || "").trim() || null,
        registration_date || null,
        date_of_establishment || null,
        (registered_under_act || "").trim() || null,
        (website_url || "").trim() || null,
        (social_media_links || "").trim() || null,
        cleanCeoName,
        cleanCeoContact,
        cleanChairpersonName,
        cleanChairpersonContact,
        startDate,
        expiryDate,
      ]);

      const { organization_id } = orgResult.rows[0];

      // Update org plan to free_trial
      const trialPlan = await client.query(
        "SELECT id FROM public.subscription_plans WHERE code = 'free_trial' LIMIT 1"
      );
      const trialPlanId = trialPlan.rows[0]?.id || null;

      await client.query(`
        UPDATE public.organizations
        SET 
          plan_id = $1,
          plan_code = 'free_trial',
          subscription_status = 'Trial',
          updated_at = NOW()
        WHERE id = $2
      `, [trialPlanId, organization_id]);

      await client.query("COMMIT");

      // Construct URLs for tenant
      const host = (req.get && typeof req.get === "function" ? req.get("host") : null) || req.headers?.host || "localhost:5173";
      const protocol = req.protocol || "http";
      let loginUrl = "";
      let subscriptionUrl = "";

      if (host.includes("localhost") || host.includes("127.0.0.1")) {
        loginUrl = `http://${finalSlug}.localhost:5173/auth/login`;
        subscriptionUrl = `http://${finalSlug}.localhost:5173/subscription`;
      } else {
        const parts = host.split(".");
        const domain = parts.length > 2 ? parts.slice(1).join(".") : host;
        loginUrl = `${protocol}://${finalSlug}.${domain}/auth/login`;
        subscriptionUrl = `${protocol}://${finalSlug}.${domain}/subscription`;
      }

      // Send Welcome & Trial Activation Email asynchronously
      sendTrialActivationEmail({
        to: cleanEmail,
        adminName: cleanAdminName,
        orgName: cleanOrgName,
        slug: finalSlug,
        password: cleanPassword,
        expiryDate,
        trialDays: days,
        organizationId: Number(organization_id),
        req,
      }).catch((err) => {
        console.error("Failed to send direct trial email:", err);
      });

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "create_trial_org",
        title: "New Direct Trial Signup",
        message: `New self-service trial started for "${cleanOrgName}" (${finalSlug}) by ${cleanAdminName} (${cleanEmail}).`,
        metadata: { organization_id: Number(organization_id), slug: finalSlug, email: cleanEmail, days },
        link: "/admin/organizations",
      });

      return res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: `🎉 Congratulations! Your ${days}-day free trial organization workspace has been created.`,
        data: {
          organization_id,
          organization_name: cleanOrgName,
          slug: finalSlug,
          admin_name: cleanAdminName,
          admin_email: cleanEmail,
          trial_expiry: expiryDate,
          trial_days: days,
          login_url: loginUrl,
          subscription_url: subscriptionUrl,
        },
      });
    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Error creating direct trial organization:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to create trial organization: " + (err.message || "Unknown error"),
      });
    } finally {
      client.release();
    }
  },
};

export default demoService;

