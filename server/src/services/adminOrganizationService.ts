import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import pool from "@src/db/db";
import redisClient from "@src/config/redis";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { sendTrialActivationEmail, sendTrialUpdatedEmail, sendPaymentLinkEmail } from "@src/services/emailService";
import { createAdminNotification } from "@src/services/adminNotificationService";

const getJwtSecret = async (): Promise<string> => {
  const jwtSecret = redisClient
    ? await redisClient.get("env_var:jwt_secret_key")
    : process.env.jwt_secret_key;

  if (!jwtSecret) {
    throw new Error("JWT secret not found");
  }
  return jwtSecret;
};

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const adminOrganizationService = {
  /**
   * Create a new organization and its first admin user - via fn_create_organization_with_admin
   */
  createOrganization: async (req: Request, res: Response) => {
    try {
      const {
        name,
        email,
        phone,
        admin_name,
        admin_email,
        admin_password,
        ngo_type,
        ngo_objective,
        registration_no,
        registration_date,
        date_of_establishment,
        registered_under_act,
        website_url,
        social_media_links,
        ceo_name,
        ceo_contact,
        chairperson_name,
        chairperson_contact,
        subscription_start_date,
        subscription_expiry_date,
        plan_code = "starter",
        is_trial = false,
        street,
        address,
        state_id,
        city_id,
        postal_code,
        pincode,
        country,
        address_type
      } = req.body;
      let { slug } = req.body;

      // 1. Validation
      if (!name || !admin_name || !admin_email || !admin_password) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization name, admin name, admin email, and admin password are required",
        });
      }

      if (admin_password.length < 6 || admin_password.length > 50) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Password must be between 6 and 50 characters",
        });
      }

      const finalOrgEmail = (email && String(email).trim()) ? String(email).trim() : String(admin_email).trim();

      // Auto-generate slug if omitted
      if (!slug || slug.trim() === "") {
        slug = generateSlug(name);
      } else {
        slug = slug.trim();
      }

      // Validate slug length and format
      if (slug.length > 100) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Slug length cannot exceed 100 characters",
        });
      }

      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(slug)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid slug format. Slug must be lowercase, alphanumeric + hyphens only, with no leading or trailing hyphens.",
        });
      }

      // Check for unique slug in database via helper function
      const slugCheck = await pool.query(
        "SELECT public.fn_demo_check_slug_exists($1) AS exists",
        [slug]
      );
      if (slugCheck.rows[0]?.exists) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization slug is already taken. Please choose a different slug.",
        });
      }

      // Check for unique registration_no in database (if provided)
      const regNo = registration_no && String(registration_no).trim() ? String(registration_no).trim() : null;
      if (regNo) {
        const regDup = await pool.query(
          "SELECT id, name FROM public.organizations WHERE LOWER(registration_no) = LOWER($1) LIMIT 1",
          [regNo]
        );
        if (regDup.rows.length > 0) {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `Registration number "${regNo}" is already registered with organization "${regDup.rows[0].name}".`,
          });
        }
      }

      // Set subscription dates
      const effectiveStartDate = subscription_start_date ? new Date(subscription_start_date) : new Date();
      let effectiveExpiryDate = subscription_expiry_date ? new Date(subscription_expiry_date) : null;

      if (!effectiveExpiryDate) {
        effectiveExpiryDate = new Date(effectiveStartDate);
        if (is_trial || plan_code === "free_trial") {
          effectiveExpiryDate.setDate(effectiveExpiryDate.getDate() + 10);
        } else {
          effectiveExpiryDate.setFullYear(effectiveExpiryDate.getFullYear() + 1);
        }
      }

      // Hash admin password
      const passwordHash = await bcrypt.hash(admin_password, 10);

      const sanitizePhone = (val?: any): string | null => {
        if (!val) return null;
        const s = String(val).trim();
        if (s.includes("@") || s.length < 5) return null;
        return s;
      };

      const finalPhone = sanitizePhone(phone);
      const finalCeoName = ceo_name && String(ceo_name).trim() ? String(ceo_name).trim() : null;
      const finalCeoContact = sanitizePhone(ceo_contact);
      const finalChairpersonName = chairperson_name && String(chairperson_name).trim() ? String(chairperson_name).trim() : null;
      const finalChairpersonContact = sanitizePhone(chairperson_contact);

      // Call PL/pgSQL function to create org, role, and user in a single transaction
      const result = await pool.query(
        `SELECT * FROM public.fn_create_organization_with_admin(
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21
        )`,
        [
          name,
          slug,
          finalOrgEmail,
          finalPhone,
          admin_name,
          admin_email,
          passwordHash,
          ngo_type || null,
          ngo_objective || null,
          regNo,
          registration_date ? new Date(registration_date) : null,
          date_of_establishment ? new Date(date_of_establishment) : null,
          registered_under_act || null,
          website_url || null,
          social_media_links || null,
          finalCeoName,
          finalCeoContact,
          finalChairpersonName,
          finalChairpersonContact,
          effectiveStartDate,
          effectiveExpiryDate
        ]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
          success: false,
          message: "Failed to create organization",
        });
      }

      const { organization_id, organization_slug, admin_user_id } = result.rows[0];

      // Save Organization Address if provided
      const finalAddress = (address || street) ? String(address || street).trim() : null;
      const finalPincode = (postal_code || pincode) ? String(postal_code || pincode).trim() : null;
      const finalStateId = state_id ? Number(state_id) : null;
      const finalCityId = city_id ? Number(city_id) : null;
      const finalCountry = country ? String(country).trim() : "India";
      const finalAddrType = address_type ? String(address_type).trim() : "Registered Office";

      if (finalAddress || finalStateId || finalCityId || finalPincode) {
        try {
          const addrRes = await pool.query(
            `SELECT public.fn_address_create($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) AS address_id`,
            [
              finalStateId,
              finalCityId,
              finalAddress,
              finalCountry,
              finalPincode,
              finalAddrType,
              "organization",
              Number(admin_user_id),
              Number(organization_id),
              Number(organization_id)
            ]
          );
          if (addrRes.rows.length > 0 && addrRes.rows[0].address_id) {
            await pool.query(
              `UPDATE public.organizations SET address_id = $1 WHERE id = $2`,
              [addrRes.rows[0].address_id, organization_id]
            );
          }
        } catch (addrErr) {
          console.error("Error creating address for organization:", addrErr);
        }
      }

      // Assign selected plan
      const planRes = await pool.query(
        "SELECT id, code FROM public.subscription_plans WHERE code = $1",
        [is_trial ? "free_trial" : plan_code]
      );
      if (planRes.rows.length > 0) {
        await pool.query(`
          UPDATE public.organizations
          SET plan_id = $1, plan_code = $2, subscription_status = $3
          WHERE id = $4
        `, [planRes.rows[0].id, planRes.rows[0].code, is_trial ? "Trial" : "Active", organization_id]);
      }

      // If created from a demo booking request, link and update demo status
      if (req.body.demo_id) {
        await pool.query(`
          UPDATE public.demo_requests
          SET trial_org_id = $1, status = CASE WHEN $2 = true THEN 'Converted' ELSE status END, updated_at = NOW()
          WHERE id = $3
        `, [organization_id, !is_trial, req.body.demo_id]);
      }

      // Send organization provisioning / trial email to admin user
      sendTrialActivationEmail({
        to: admin_email,
        adminName: admin_name,
        orgName: name,
        slug: organization_slug,
        password: admin_password,
        expiryDate: effectiveExpiryDate,
        trialDays: is_trial || plan_code === "free_trial" ? 10 : 365,
        organizationId: Number(organization_id),
        req,
        isPaid: !(is_trial || plan_code === "free_trial"),
        planName: plan_code,
      }).catch((err) => {
        console.error("Failed to send organization welcome email:", err);
      });

      // Dispatch Super Admin Notification
      if (is_trial || plan_code === "free_trial") {
        createAdminNotification({
          type: "create_trial_org",
          title: "New Trial Organization Created",
          message: `Trial organization "${name}" (${organization_slug}) was created with validity until ${effectiveExpiryDate.toLocaleDateString()}.`,
          metadata: { organization_id: Number(organization_id), slug: organization_slug, plan_code, is_trial: true },
          link: "/admin/organizations"
        });
      } else {
        createAdminNotification({
          type: "create_organization",
          title: "New Organization Created",
          message: `Organization "${name}" (${organization_slug}) was created with plan "${plan_code}".`,
          metadata: { organization_id: Number(organization_id), slug: organization_slug, plan_code, is_trial: false },
          link: "/admin/organizations"
        });
      }

      return res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: "Organization and admin user created successfully",
        data: {
          organization_id: Number(organization_id),
          slug: organization_slug,
          admin_user_id: Number(admin_user_id),
          subscription_expiry_date: effectiveExpiryDate,
        },
      });
    } catch (err: any) {
      console.error("Error creating organization with admin:", err);
      if (err.code === "23505") {
        let errorMsg = "Database conflict: duplicate record found.";
        if (err.constraint === "organizations_slug_key" || err.detail?.includes("slug")) {
          errorMsg = "Organization slug is already taken. Please enter a different unique slug.";
        } else if (err.constraint === "organizations_registration_no_key" || err.detail?.includes("registration_no")) {
          errorMsg = "Registration number is already registered with another organization.";
        } else if (err.constraint === "users_organization_email_key" || err.detail?.includes("email")) {
          errorMsg = "Admin email is already registered.";
        } else if (err.detail) {
          errorMsg = `Database conflict: ${err.detail}`;
        }

        return res.status(HttpStatusCodes.CONFLICT).json({
          success: false,
          message: errorMsg,
        });
      }
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },

  /**
   * List all organizations with dynamic status, user count & date range filter - via stored procedure fn_admin_get_organizations
   */
  getOrganizations: async (req: Request, res: Response) => {
    try {
      const { search, status, payment_status, date_from, date_to, date_field = "expiry" } = req.query;

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_get_organizations($1, $2, $3, $4, $5)`,
        [
          search ? String(search) : null,
          status ? String(status) : null,
          date_from ? new Date(String(date_from)) : null,
          date_to ? new Date(String(date_to)) : null,
          date_field ? String(date_field) : "expiry",
        ]
      );

      let rows = result.rows;
      if (payment_status && payment_status !== "All") {
        rows = rows.filter((r: any) => r.payment_status?.toLowerCase() === String(payment_status).toLowerCase());
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: rows,
      });
    } catch (err: any) {
      console.error("Error listing organizations:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Get single organization details - via stored procedure fn_admin_get_organization_by_id
   */
  getOrganizationById: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid organization ID",
        });
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_get_organization_by_id($1)`,
        [numericId]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error fetching organization details:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Suspend/Activate organization status
   */
  toggleOrganizationStatus: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const numericId = Number(id);

      if (isNaN(numericId) || typeof status !== "boolean") {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid organization ID or status payload",
        });
      }

      const result = await pool.query(
        `UPDATE public.organizations 
         SET status = $1,
             subscription_status = public.fn_calculate_org_subscription_status($1, subscription_start_date, subscription_expiry_date, plan_code),
             updated_at = NOW() 
         WHERE id = $2 RETURNING *`,
        [status, numericId]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Organization ${status ? "activated" : "suspended"} successfully`,
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error toggling organization status:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Manually update organization expiry date / custom trial days - via stored procedure fn_admin_update_org_expiry
   */
  updateOrganizationExpiry: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { expiry_date, custom_days, send_email = true } = req.body;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Valid organization ID is required",
        });
      }

      let targetDate: Date | null = null;
      if (expiry_date) {
        targetDate = new Date(expiry_date);
        targetDate.setHours(23, 59, 59, 999);
      } else if (custom_days !== undefined && custom_days !== null && !isNaN(Number(custom_days))) {
        targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + Number(custom_days));
        targetDate.setHours(23, 59, 59, 999);
      }

      if (!targetDate || isNaN(targetDate.getTime())) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Valid expiry date or custom trial days are required",
        });
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_update_org_expiry($1, $2)`,
        [numericId, targetDate]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      const updated = result.rows[0];

      // Fetch admin user info to send trial update email notification
      let emailSent = false;
      if (send_email) {
        try {
          const userRes = await pool.query(`
            SELECT u.email, u.name, o.name as org_name, o.slug
            FROM public.organizations o
            LEFT JOIN public.users u ON u.organization_id = o.id
            WHERE o.id = $1
            ORDER BY u.id ASC
            LIMIT 1
          `, [numericId]);

          if (userRes.rows.length > 0) {
            const row = userRes.rows[0];
            const recipientEmail = row.email || updated.email;
            if (recipientEmail) {
              const now = new Date();
              const diffMs = targetDate.getTime() - now.getTime();
              const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

              await sendTrialUpdatedEmail({
                to: recipientEmail,
                adminName: row.name || "Administrator",
                orgName: row.org_name || updated.name,
                slug: row.slug || updated.slug,
                expiryDate: targetDate,
                trialDaysRemaining: daysRemaining,
                organizationId: numericId,
                req,
              });
              emailSent = true;
            }
          }
        } catch (mailErr) {
          console.error("Failed to send trial update notification email:", mailErr);
        }
      }

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "subscription_updated",
        title: "Subscription Expiry Updated",
        message: `Subscription expiry for "${updated.name || 'Organization #' + numericId}" was updated to ${targetDate.toLocaleDateString()}. Status: ${updated.computed_status}.`,
        metadata: { organization_id: numericId, expiry_date: targetDate, status: updated.computed_status },
        link: "/admin/subscriptions"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Trial validity updated successfully! Status is now ${updated.computed_status}.${emailSent ? " Notification email sent to admin." : ""}`,
        data: updated,
        email_sent: emailSent,
      });
    } catch (err: any) {
      console.error("Error updating organization expiry date:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },

  /**
   * Impersonate Organization Admin Login - via stored procedure fn_admin_get_impersonation_target
   */
  impersonateOrganization: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid organization ID",
        });
      }

      const userRes = await pool.query(
        `SELECT * FROM public.fn_admin_get_impersonation_target($1)`,
        [numericId]
      );

      if (userRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "No user found for this organization to impersonate.",
        });
      }

      const user = userRes.rows[0];

      // Generate Tenant JWT with impersonation claim
      const jwtSecret = await getJwtSecret();
      const tokenPayload = {
        id: user.user_id,
        email: user.user_email,
        name: user.user_name,
        role_id: user.role_id,
        organization_id: user.org_id,
        branch_id: user.branch_id,
        is_impersonating: true,
        impersonated_org_name: user.org_name,
        impersonated_org_slug: user.org_slug,
      };

      const token = jwt.sign(tokenPayload, jwtSecret, {
        expiresIn: "8h",
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Impersonating ${user.org_name} (${user.user_email})`,
        token,
        user: {
          id: user.user_id,
          email: user.user_email,
          name: user.user_name,
          organization_id: user.org_id,
          branch_id: user.branch_id,
          role_id: user.role_id,
          role_name: user.role_name,
        },
        organization: {
          id: user.org_id,
          name: user.org_name,
          slug: user.org_slug,
        },
        is_impersonating: true,
      });
    } catch (err: any) {
      console.error("Error impersonating organization user:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to impersonate organization: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Subscriptions listing by tab status & date range - via stored procedure fn_admin_get_subscriptions
   */
  getSubscriptions: async (req: Request, res: Response) => {
    try {
      const { search, status, date_from, date_to } = req.query;

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_get_subscriptions($1, $2, $3, $4)`,
        [
          search ? String(search) : null,
          status ? String(status) : null,
          date_from ? new Date(String(date_from)) : null,
          date_to ? new Date(String(date_to)) : null,
        ]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows,
      });
    } catch (err: any) {
      console.error("Error listing subscriptions:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Super Admin: Payment history filterable by org, search, status, date - via stored procedure fn_admin_get_payments
   */
  getPayments: async (req: Request, res: Response) => {
    try {
      const { org_id, search, status, date_from, date_to } = req.query;
      const numericOrgId = org_id ? Number(org_id) : null;

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_get_payments($1, $2, $3, $4, $5)`,
        [
          numericOrgId && !isNaN(numericOrgId) ? numericOrgId : null,
          search ? String(search) : null,
          status ? String(status) : null,
          date_from ? new Date(String(date_from)) : null,
          date_to ? new Date(String(date_to)) : null,
        ]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: result.rows,
      });
    } catch (err: any) {
      console.error("Error listing payments:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Super Admin: Update Pricing Tier Details - via stored procedure fn_admin_update_pricing_tier
   */
  updatePricingTier: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const {
        name,
        tagline,
        price_inr,
        price_usd,
        billing_period,
        max_users,
        max_branches,
        description,
        features,
        modules,
        is_popular,
        is_active,
      } = req.body;

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_update_pricing_tier($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          Number(id),
          name || null,
          tagline || null,
          price_inr !== undefined ? price_inr : null,
          price_usd !== undefined ? price_usd : null,
          billing_period || null,
          max_users !== undefined ? max_users : null,
          max_branches !== undefined ? max_branches : null,
          description || null,
          features ? JSON.stringify(features) : null,
          modules ? JSON.stringify(modules) : null,
          is_popular !== undefined ? is_popular : null,
          is_active !== undefined ? is_active : null,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Pricing plan not found",
        });
      }

      const plan = result.rows[0];

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "pricing_tier_updated",
        title: "Pricing Tier Updated",
        message: `Pricing tier "${plan.name}" (${plan.code}) was updated with new parameters.`,
        metadata: { plan_id: plan.id, plan_name: plan.name, plan_code: plan.code },
        link: "/admin/pricing-tiers"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Pricing tier updated successfully",
        data: plan,
      });
    } catch (err: any) {
      console.error("Error updating pricing tier:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },

  /**
   * Update organization details - via stored procedure fn_super_admin_update_organization
   */
  updateOrganization: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const {
        name,
        slug,
        email,
        phone,
        ngo_type,
        ngo_objective,
        registration_no,
        registration_date,
        date_of_establishment,
        registered_under_act,
        website_url,
        social_media_links,
        ceo_name,
        ceo_contact,
        chairperson_name,
        chairperson_contact,
        subscription_start_date,
        subscription_expiry_date,
        street,
        address,
        state_id,
        city_id,
        postal_code,
        pincode,
        country,
        address_type
      } = req.body;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid organization ID",
        });
      }

      if (!name) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization name is required",
        });
      }

      // Check unique slug if slug is provided
      if (slug) {
        const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
        if (!slugRegex.test(slug)) {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Invalid slug format",
          });
        }

        const slugDup = await pool.query(
          "SELECT id FROM public.organizations WHERE slug = $1 AND id <> $2 LIMIT 1",
          [slug, numericId]
        );
        if (slugDup.rows.length > 0) {
          return res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Slug is already taken",
          });
        }
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_super_admin_update_organization(
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
        )`,
        [
          numericId,
          name,
          slug || generateSlug(name),
          email || null,
          phone || null,
          ngo_type || null,
          ngo_objective || null,
          registration_no || null,
          registration_date ? new Date(registration_date) : null,
          date_of_establishment ? new Date(date_of_establishment) : null,
          registered_under_act || null,
          website_url || null,
          social_media_links || null,
          ceo_name || null,
          ceo_contact || null,
          chairperson_name || null,
          chairperson_contact || null,
          subscription_start_date ? new Date(subscription_start_date) : null,
          subscription_expiry_date ? new Date(subscription_expiry_date) : null
        ]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      // Handle address update / creation
      const finalAddress = (address !== undefined ? address : street);
      const finalPincode = (postal_code !== undefined ? postal_code : pincode);
      const finalStateId = state_id !== undefined ? (state_id ? Number(state_id) : null) : undefined;
      const finalCityId = city_id !== undefined ? (city_id ? Number(city_id) : null) : undefined;
      const finalCountry = country !== undefined ? (country || "India") : undefined;
      const finalAddrType = address_type !== undefined ? (address_type || "Registered Office") : undefined;

      const orgCheck = await pool.query("SELECT address_id FROM public.organizations WHERE id = $1", [numericId]);
      const currentAddressId = orgCheck.rows[0]?.address_id;

      if (currentAddressId) {
        try {
          await pool.query(
            `SELECT public.fn_address_update($1, $2, $3, $4, $5, $6, $7)`,
            [
              finalStateId !== undefined ? finalStateId : null,
              finalCityId !== undefined ? finalCityId : null,
              finalAddress !== undefined ? finalAddress : null,
              finalCountry !== undefined ? finalCountry : "India",
              finalPincode !== undefined ? finalPincode : null,
              finalAddrType !== undefined ? finalAddrType : "Registered Office",
              currentAddressId
            ]
          );
        } catch (addrErr) {
          console.error("Error updating organization address:", addrErr);
        }
      } else if (finalAddress || finalStateId || finalCityId || finalPincode) {
        try {
          const addrRes = await pool.query(
            `SELECT public.fn_address_create($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) AS address_id`,
            [
              finalStateId || null,
              finalCityId || null,
              finalAddress || null,
              finalCountry || "India",
              finalPincode || null,
              finalAddrType || "Registered Office",
              "organization",
              1,
              numericId,
              numericId
            ]
          );
          if (addrRes.rows.length > 0 && addrRes.rows[0].address_id) {
            await pool.query(
              `UPDATE public.organizations SET address_id = $1 WHERE id = $2`,
              [addrRes.rows[0].address_id, numericId]
            );
          }
        } catch (addrErr) {
          console.error("Error creating address on organization update:", addrErr);
        }
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Organization updated successfully",
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error updating organization details:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Super Admin: Permanently Delete Organization and all associated tenant records
   */
  deleteOrganization: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId) || numericId <= 0) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Valid organization ID is required",
        });
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_super_admin_delete_organization($1)`,
        [numericId]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found or already deleted",
        });
      }

      const deleted = result.rows[0];

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Organization "${deleted.deleted_org_name || '#' + numericId}" and all associated records have been permanently deleted.`,
        data: deleted,
      });
    } catch (err: any) {
      console.error("Error deleting organization:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to delete organization: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Record an offline / manual payment and activate subscription - via stored procedure fn_admin_record_offline_payment
   */
  recordOfflinePayment: async (req: Request, res: Response) => {
    try {
      const {
        organization_id,
        plan_code = "starter",
        amount,
        currency = "INR",
        payment_method = "Bank Transfer",
        transaction_reference,
        duration_months = 12,
        notes
      } = req.body;

      const orgId = Number(organization_id);
      if (!orgId) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Organization ID is required",
        });
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_admin_record_offline_payment($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orgId,
          plan_code,
          Number(amount || 0),
          currency,
          payment_method,
          transaction_reference || null,
          Number(duration_months || 12),
          notes || null,
        ]
      );

      const paymentRecord = result.rows[0];

      // Dispatch Super Admin Notification
      createAdminNotification({
        type: "payment_received",
        title: "Offline Payment Recorded",
        message: `Offline payment of ${currency} ${amount} recorded for organization #${orgId}. Subscription extended to ${new Date(paymentRecord.subscription_expiry_date).toLocaleDateString()}.`,
        metadata: { organization_id: orgId, amount, currency, payment_method, payment_id: paymentRecord.payment_id },
        link: "/admin/payments"
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Offline payment of ${currency} ${amount} recorded successfully. Organization is now Active until ${new Date(paymentRecord.subscription_expiry_date).toLocaleDateString()}.`,
        data: {
          payment_id: paymentRecord.payment_id,
          subscription_expiry_date: paymentRecord.subscription_expiry_date,
        },
      });
    } catch (err: any) {
      console.error("Error recording offline payment:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to record offline payment: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Send direct payment/upgrade link email to a particular organization
   */
  sendOrganizationPaymentLink: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { custom_message } = req.body;

      if (!id || isNaN(Number(id))) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Valid organization ID is required",
        });
      }

      // Fetch organization and primary admin details via stored procedure
      const orgRes = await pool.query(
        `SELECT * FROM public.fn_admin_get_organization_by_id($1)`,
        [Number(id)]
      );

      if (orgRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found",
        });
      }

      const org = orgRes.rows[0];

      // Get primary admin contact email
      const targetUser = await pool.query(
        `SELECT user_email, user_name FROM public.fn_admin_get_impersonation_target($1)`,
        [Number(id)]
      );
      const adminEmail = targetUser.rows[0]?.user_email || org.email;
      const adminName = targetUser.rows[0]?.user_name || org.name;

      let recipientEmail = req.body.recipient_email ? String(req.body.recipient_email).trim() : "";
      
      if (!recipientEmail) {
        const orgEmail = org.email?.trim() || "";
        // If admin email is dummy @example.com or @demo.com, prioritize org_email if available
        if (adminEmail && !adminEmail.includes("@example.com") && !adminEmail.includes("@demo.com")) {
          recipientEmail = adminEmail;
        } else if (orgEmail && !orgEmail.includes("@example.com") && !orgEmail.includes("@demo.com")) {
          recipientEmail = orgEmail;
        } else {
          recipientEmail = adminEmail || orgEmail;
        }
      }

      if (!recipientEmail) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "No valid admin email or contact email found for this organization",
        });
      }

      const isTrial =
        org.plan_code === "free_trial" ||
        org.plan_code === "trial" ||
        org.computed_status === "Trial";

      const expiryDate = org.subscription_expiry_date ? new Date(org.subscription_expiry_date) : null;
      const daysRemaining = expiryDate ? Math.max(0, Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

      // Send the payment link email
      const emailResult = await sendPaymentLinkEmail({
        to: recipientEmail,
        adminName: adminName || "Administrator",
        orgName: org.name,
        slug: org.slug,
        isTrial,
        planName: org.plan_name,
        expiryDate: org.subscription_expiry_date,
        daysRemaining,
        organizationId: Number(org.id),
        customMessage: custom_message,
        req,
      });

      if (!emailResult || emailResult.success === false) {
        return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
          success: false,
          message: "Failed to dispatch payment link email. Please verify SMTP settings.",
        });
      }

      // Dispatch super admin audit notification
      createAdminNotification({
        type: "payment_done",
        title: "Payment Link Dispatched",
        message: `Direct payment link for "${org.name}" (${org.slug}) was sent to ${recipientEmail}.`,
        metadata: {
          organization_id: Number(org.id),
          slug: org.slug,
          recipient: recipientEmail,
          is_trial: isTrial,
        },
        link: "/admin/subscriptions",
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Payment link successfully sent to ${recipientEmail}`,
        data: {
          organization_id: Number(org.id),
          recipient: recipientEmail,
          paymentUrl: emailResult.paymentUrl,
        },
      });
    } catch (err: any) {
      console.error("Error sending organization payment link:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to send payment link: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Manually trigger check & dispatch of daily expiry reminder emails (<= 4 days left)
   */
  triggerExpiryReminders: async (_req: Request, res: Response) => {
    try {
      const { checkAndSendDailyExpiryReminders } = await import("./subscriptionWorkerService");
      const summary = await checkAndSendDailyExpiryReminders();
      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Processed ${summary.checked} organization(s) expiring within 4 days. Dispatched ${summary.sent} email(s).`,
        data: summary,
      });
    } catch (err: any) {
      console.error("Error triggering expiry reminders:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to trigger expiry reminders: " + (err.message || ""),
      });
    }
  },

  /**
   * Super Admin: Platform Dashboard Summary Aggregations - via stored procedure fn_admin_get_dashboard_summary
   */
  getAdminDashboardSummary: async (req: Request, res: Response) => {
    try {
      const result = await pool.query(`SELECT public.fn_admin_get_dashboard_summary() AS summary`);
      const summary = result.rows[0]?.summary || {};

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: summary,
      });
    } catch (err: any) {
      console.error("Error fetching admin dashboard summary:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch admin dashboard summary: " + (err.message || ""),
      });
    }
  },
};

export default adminOrganizationService;

