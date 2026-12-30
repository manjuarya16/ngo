import { Request, Response } from "express";
import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import jwt from "jsonwebtoken";
import { sendWelcomeEmail } from "@src/services/emailService";
import redisClient from "@src/config/redis";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { getDescendantRoleIds } from "../utils/roleHierarchy";

const getJwtSecret = async (): Promise<string> => {
  const jwtSecret = redisClient
    ? await redisClient.get("env_var:jwt_secret_key")
    : process.env.jwt_secret_key;

  if (!jwtSecret) {
    throw new Error("JWT secret not found");
  }
  return jwtSecret;
};

const adminUserService = {
  /**
   * Fetch all users across all organizations for Super Admin.
   */
  getGlobalUsers: async (req: Request, res: Response) => {
    try {
      const currentUser = (req as any).user;
      
      // Get Super Admin staff/users (users without an organization)
      const result = await pool.query(`SELECT * FROM public.fn_get_global_superadmin_users()`);
      let users = result.rows;

      // Identify if current user has an 'Admin' role dynamically
      const loggedInUserObj = users.find((u: any) => Number(u.id) === Number(currentUser?.id));
      const isDynamicAdmin = loggedInUserObj?.role_name?.toLowerCase().includes('admin') ?? false;

      // Root super admin: token has is_super_admin=true but NO id or id=0
      const isRootSuperAdmin = currentUser?.is_super_admin === true && !currentUser?.role_id;
      // DB super admin with Admin role
      const isFullAdmin = isRootSuperAdmin || isDynamicAdmin;

      console.log('DEBUG getGlobalUsers:', {
        currentUser,
        loggedInUserObj,
        isDynamicAdmin,
        isRootSuperAdmin,
        isFullAdmin,
        roleId: currentUser?.role_id
      });

      // Only apply hierarchy restriction to non-admin users
      if (!isFullAdmin && currentUser?.role_id) {
        const descendantRoles = await getDescendantRoleIds(pool, Number(currentUser.role_id));
        const allowedRoleIds = new Set(descendantRoles);
        users = users.filter((u: any) => {
          if (!u.role_id) return false; // Hide users without roles from restricted admins
          return allowedRoleIds.has(Number(u.role_id));
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        data: users,
      });
    } catch (err: any) {
      console.error("Error fetching global users:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to fetch global users: " + (err.message || ""),
      });
    }
  },

  /**
   * Impersonate any user directly by generating a JWT for them.
   */
  impersonateUser: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid user ID",
        });
      }

      // Fetch user details
      const userRes = await pool.query(
        `SELECT * FROM public.fn_get_user_for_impersonate($1::bigint)`,
        [numericId]
      );

      if (userRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
      }

      const user = userRes.rows[0];

      if (user.status === false || user.status === 0) {
         return res.status(HttpStatusCodes.FORBIDDEN).json({
            success: false,
            message: "Cannot impersonate a suspended user",
         });
      }

      // Generate JWT with impersonation claim
      const jwtSecret = await getJwtSecret();
      const isSuperAdminUser = !user.organization_id;
      const tokenPayload = {
        id: user.id,
        email: user.email,
        name: user.name,
        role_id: user.role_id,
        role_name: user.role_name,
        organization_id: user.organization_id,
        branch_id: user.branch_id,
        is_super_admin: isSuperAdminUser,
        is_impersonating: true,
        impersonated_user_id: user.id,
        impersonated_user_name: user.name,
        impersonated_org_name: user.org_name || "Super Admin",
        impersonated_org_slug: user.org_slug || "super-admin",
      };

      const token = jwt.sign(tokenPayload, jwtSecret, {
        expiresIn: "8h",
      });

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Impersonating ${user.name} (${user.email})`,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          organization_id: user.organization_id,
          branch_id: user.branch_id,
          role_id: user.role_id,
          role_name: user.role_name,
          is_super_admin: isSuperAdminUser,
        },
        organization: user.organization_id ? {
          id: user.organization_id,
          name: user.org_name,
          slug: user.org_slug,
        } : null,
        is_super_admin_user: isSuperAdminUser,
        is_impersonating: true,
      });
    } catch (err: any) {
      console.error("Error impersonating user:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Failed to impersonate user: " + (err.message || ""),
      });
    }
  },

  /**
   * Toggle user active/suspended status
   */
  updateUserStatus: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body; // expected boolean
      const numericId = Number(id);

      if (isNaN(numericId) || typeof status !== "boolean") {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid user ID or status payload",
        });
      }

      const result = await pool.query(
        `SELECT * FROM public.fn_update_user_status($1::bigint, $2::boolean)`,
        [numericId, status]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
      }

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `User ${status ? "activated" : "suspended"} successfully`,
        data: result.rows[0],
      });
    } catch (err: any) {
      console.error("Error toggling user status:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },

  /**
   * Manually trigger password reset for a user
   */
  sendPasswordReset: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid user ID",
        });
      }

      const userRes = await pool.query(
        "SELECT * FROM public.fn_get_user_summary_by_id($1::bigint)",
        [numericId]
      );

      if (userRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
      }

      const user = userRes.rows[0];

      // Generate a temporary password
      const tempPassword = crypto.randomBytes(4).toString("hex");
      const passwordHash = await bcrypt.hash(tempPassword, 10);

      // Update password in DB using stored DB function
      const updateRes = await pool.query(
        "SELECT * FROM public.fn_update_user_password($1::varchar, $2::varchar)",
        [user.email, passwordHash]
      );

      if (updateRes.rowCount === 0) {
        return res.status(500).json({
          success: false,
          message: "Failed to update password in database",
        });
      }

      // Send email with the new temporary password
      const { sendWelcomeEmail } = require("@src/services/emailService");
      await sendWelcomeEmail(
        user.email,
        user.name,
        "User",
        tempPassword,
        {
          organization_id: user.organization_id ? Number(user.organization_id) : null,
          req,
        }
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Temporary password generated and emailed to ${user.email}`,
      });
    } catch (err: any) {
      console.error("Error triggering password reset:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },

  /**
   * Manually set a new password for a user (Admin/Super Admin only)
   */
  adminChangeUserPassword: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { new_password } = req.body;
      const numericId = Number(id);

      if (isNaN(numericId)) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Invalid user ID",
        });
      }

      if (!new_password || new_password.length < 6) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "New password is required and must be at least 6 characters",
        });
      }

      const userRes = await pool.query(
        "SELECT * FROM public.fn_get_user_summary_by_id($1::bigint)",
        [numericId]
      );

      if (userRes.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
      }

      const user = userRes.rows[0];

      // Hash the manually typed new password
      const passwordHash = await bcrypt.hash(new_password, 10);

      // Update password in DB using stored DB function
      const updateRes = await pool.query(
        "SELECT * FROM public.fn_update_user_password($1::varchar, $2::varchar)",
        [user.email, passwordHash]
      );

      if (updateRes.rowCount === 0) {
        return res.status(500).json({
          success: false,
          message: "Failed to update password in database",
        });
      }

      // Send email with the new password
      const { sendWelcomeEmail } = require("@src/services/emailService");
      await sendWelcomeEmail(
        user.email,
        user.name,
        "User",
        new_password,
        {
          organization_id: user.organization_id ? Number(user.organization_id) : null,
          req,
        }
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: `Password changed successfully and emailed to ${user.email}`,
      });
    } catch (err: any) {
      console.error("Error changing user password:", err);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error: " + (err.message || ""),
      });
    }
  },
};

export default adminUserService;
