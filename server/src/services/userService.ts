import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import pool from "@src/db/db";
import { getActiveOrganizationId } from "../common/util/tenantHelper";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { UserInterface } from "@src/interfaces/userInterface";
import redisClient from "@src/config/redis";

import { LoginInterface, SignupInterface } from "@src/interfaces/authInterface";
import { sendWelcomeEmail } from "./emailService";
const logger = pino();

// Helper to coerce numeric request params to number or null
const toNumberParam = (v: any) => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const getSubdomainFromHost = (host: string): string | null => {
  if (!host) return null;
  const cleanHost = host.split(":")[0] || "";
  const parts = cleanHost.split(".");
  if (parts.length <= 1 || (parts.length === 2 && parts[1] === "localhost")) {
    if (parts.length === 2 && parts[1] === "localhost") {
      return parts[0] || null;
    }
    return null;
  }
  return parts[0] || null;
};

const updateUserDepartment = async (
  connection: PoolClient,
  department_id: any,
  userId: any,
) => {
  if (
    department_id !== undefined &&
    department_id !== null &&
    department_id !== ""
  ) {
    await connection.query(`SELECT fn_update_user_department($1, $2)`, [
      toNumberParam(department_id),
      userId,
    ]);
  }
};

const getJwtSecret = async (): Promise<string> => {
  const jwtSecret = redisClient
    ? await redisClient.get("env_var:jwt_secret_key")
    : process.env.jwt_secret_key;
  if (!jwtSecret) {
    throw new Error("JWT secret not found");
  }
  return jwtSecret;
};

const userService = {
  /*** Login user with email/username and password*/
  login: async (req: Request, res: Response) => {
    try {
      const { username, password }: LoginInterface = req.body;

      // Validation is handled by validateLogin middleware

      const result = await pool.query(
        "SELECT * FROM public.fn_user_login_lookup($1::varchar)",
        [username],
      );

      const users = result.rows;

        if (!users || users.length === 0) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password",
          });
        }

        const user = users[0];

        // Check if user is active
        if (user.status === false || user.status === 0 || String(user.status) === "0" || String(user.status) === "false" || user.status === null) {
          return res.status(403).json({
            success: false,
            message: "This user is suspended.",
          });
        }

        if (user.organization_id !== null && user.organization_id !== undefined) {
          const organizationResult = await pool.query(
            "SELECT * FROM public.fn_get_organization_status($1::bigint)",
            [user.organization_id],
          );
          const organization = organizationResult.rows[0];
          if (!organization || organization.status === false) {
            return res.status(403).json({
              success: false,
              message: "Organization is suspended",
            });
          }
        }

        // Tenant Subdomain Validation Check
        const reqSlug = req.body.slug || getSubdomainFromHost(req.headers.host || "");
        if (reqSlug) {
          const orgResult = await pool.query(
            "SELECT * FROM public.fn_get_organization_by_slug($1::varchar)",
            [reqSlug]
          );
          if (orgResult.rows.length === 0) {
            return res.status(401).json({
              success: false,
              message: "Organization not found"
            });
          }
          const org = orgResult.rows[0];
          if (org.status === false) {
            return res.status(403).json({
              success: false,
              message: "Organization is suspended"
            });
          }
          if (Number(user.organization_id) !== Number(org.id)) {
            return res.status(401).json({
              success: false,
              message: "User does not belong to this organization"
            });
          }
        }

        // Compare password with hashed password using bcrypt
        const isPasswordValid = await bcrypt.compare(
          password,
          user.password_hash,
        );
        if (!isPasswordValid) {
          return res.status(401).json({
            success: false,
            message: "Invalid email or password",
          });
        }

        // Generate JWT token
        const jwtSecret = await getJwtSecret();
        const tokenPayload = {
          id: user.id,
          email: user.email,
          name: user.name,
          role_id: user.role_id,
          organization_id: user.organization_id,
          branch_id: user.branch_id,
        };

        const token = jwt.sign(tokenPayload, jwtSecret, {
          expiresIn: "24h",
        });

        // Update last login
        pool
          .query(`SELECT fn_user_update_last_login($1)`, [user.id])
          .catch((err: any) =>
            logger.error(`Error updating last_login: ${err}`),
          );

        return res.status(200).json({
          success: true,
          message: "Login successful",
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role_id: user.role_id,
            organization_id: user.organization_id,
            branch_id: user.branch_id,
          },
        });
    } catch (error) {
      logger.error(`Login error: ${error}`);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /** Logout user (client handles this, but keeping for completeness)
   */
  logout: async (req: Request, res: Response) => {
    try {
      return res.status(200).json({
        success: true,
        message: "Logout successful",
      });
    } catch (error) {
      logger.error(`Logout error: ${error}`);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Forgot password - initiate password reset
   */
  forgotPassword: async (req: Request, res: Response) => {
    try {
      const { email } = req.body;

      try {
        const result = await pool.query(
          `SELECT * FROM public.fn_user_get_by_email($1::varchar)`,
          [email],
        );

        if (!result.rows || result.rows.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Email not found. Please check and try again.",
          });
        }

        return res.status(200).json({
          success: true,
          message: "Email verified. You may proceed to reset your password.",
        });
      } catch (dbError: any) {
        logger.error(`Database error: ${dbError}`);
        return res.status(500).json({
          success: false,
          message: dbError.message || "Internal server error",
        });
      }
    } catch (error) {
      logger.error(`Forgot password error: ${error}`);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Verify email with verification code
   */
  verifyEmail: async (req: Request, res: Response) => {
    try {
      const { email, verification_code } = req.body;

      // Validation is handled by validateVerifyEmail middleware

      try {
        // Use database function to find verified user by email
        const query = `SELECT * FROM public.fn_user_get_by_email($1::varchar)`;
        const result = await pool.query(query, [email]);
        const users = result.rows;

        if (!users || users.length === 0) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // For now, return success if user exists
        return res.status(200).json({
          success: true,
          message: "Email verified successfully",
          user: {
            id: users[0].id,
            email: users[0].email,
          },
        });
      } catch (dbError) {
        logger.error(`Database error: ${dbError}`);
        return res.status(500).json({
          success: false,
          message: "Internal server error",
        });
      }
    } catch (error) {
      logger.error(`Email verification error: ${error}`);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Reset password with verification code
   */
  resetPassword: async (req: Request, res: Response) => {
    try {
      const { email, new_password } = req.body;

      try {
        // Find user by email
        const userResult = await pool.query(
          `SELECT * FROM public.fn_user_get_by_email($1::varchar)`,
          [email],
        );

        if (!userResult.rows || userResult.rows.length === 0) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        const user = userResult.rows[0];

        // Hash new password
        const hashedPassword = await bcrypt.hash(new_password, 10);

        // Update password using DB function
        await pool.query(
          `SELECT * FROM public.fn_user_update_password($1::bigint, $2::text)`,
          [user.id, hashedPassword],
        );

        return res.status(200).json({
          success: true,
          message: "Password reset successfully",
        });
      } catch (dbError: any) {
        logger.error(`Database error: ${dbError}`);
        return res.status(500).json({
          success: false,
          message: dbError.message || "Internal server error",
        });
      }
    } catch (error) {
      logger.error(`Password reset error: ${error}`);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /**
   * Get all users
   */
  getUsers: async (req: Request, res: Response): Promise<void> => {
    let connection: PoolClient | undefined;

    try {
      connection = await pool.connect();

      const currentUser = (req as any).user;
      const isVolunteerRole = Number(currentUser?.role_id) === 10;
      const userBranchId = toNumberParam(currentUser?.branch_id);

      const result = await connection.query(
        "SELECT * FROM public.get_all_users()",
      );

      let rows = result.rows || [];

      let orgId = getActiveOrganizationId(req);
      if (orgId === null && currentUser?.id) {
        const orgLookup = await connection.query(
          "SELECT public.fn_get_user_organization_id($1::bigint) AS organization_id",
          [currentUser.id],
        );
        if (orgLookup.rows[0]?.organization_id !== null && orgLookup.rows[0]?.organization_id !== undefined) {
          orgId = Number(orgLookup.rows[0].organization_id);
        }
      }

      if (req.query.superadmin === 'true') {
        rows = rows.filter((r: any) => r.organization_id === null || r.organization_id === undefined);
      } else if (orgId !== null) {
        // Enforce strict tenant isolation: only users belonging to this tenant organization
        rows = rows.filter(
          (r: any) => Number(r.organization_id) === orgId,
        );
      }

      // ================= BRANCH & HIERARCHY FILTERING =================
      let isFullAdmin = false;
      if (currentUser?.is_super_admin === true && !currentUser?.role_id) {
        isFullAdmin = true;
      } else if (currentUser?.role_id) {
        try {
          const roleLookup = await connection.query(
            "SELECT public.get_role_name_by_id($1::integer) AS name",
            [Number(currentUser.role_id)],
          );
          if (roleLookup.rows.length > 0) {
            const roleName = String(roleLookup.rows[0].name || '').toLowerCase();
            if (roleName.includes('admin') || roleName.includes('super admin')) {
              isFullAdmin = true;
            }
          }
        } catch (err) {
          logger.warn(`Failed to lookup role name for user ${currentUser.id}: ${err}`);
        }
      }

      // Check if logged-in user is assigned to a main branch or has organization-wide scope
      let isMainBranch = false;
      if (userBranchId) {
        try {
          const branchRes = await connection.query(
            "SELECT public.fn_is_main_branch($1::bigint) AS is_main",
            [userBranchId],
          );
          if (branchRes.rows.length > 0 && (branchRes.rows[0].is_main === true || branchRes.rows[0].is_main === "true")) {
            isMainBranch = true;
          }
        } catch (err) {
          logger.warn(`Failed to check branch is_main for user ${currentUser.id}: ${err}`);
        }
      }

      // Branch restriction: If user is restricted to a specific branch (not full admin and not on main branch)
      if (!isFullAdmin && !isMainBranch && userBranchId) {
        rows = rows.filter((u: any) => toNumberParam(u.branch_id) === userBranchId);
      } else if (req.query.branch_id && req.query.branch_id !== "all") {
        // Admin / Main branch user filtering by specific branch query param
        const filterBranchId = toNumberParam(req.query.branch_id);
        if (filterBranchId) {
          rows = rows.filter((u: any) => toNumberParam(u.branch_id) === filterBranchId);
        }
      }

      // Role hierarchy restriction: Non-admin users only see themselves and their descendant roles
      if (!isFullAdmin && currentUser?.role_id) {
        try {
          const roleTreeRes = await connection.query(
            "SELECT id FROM public.fn_get_descendant_role_ids($1::bigint)",
            [currentUser.role_id],
          );
          const allowedRoleIds = new Set(roleTreeRes.rows.map(r => Number(r.id)));
          
          rows = rows.filter((u: any) => {
            if (!u.role_id) return false;
            return allowedRoleIds.has(Number(u.role_id));
          });
        } catch (err) {
          logger.warn(`Failed to fetch descendant roles for user ${currentUser.id}: ${err}`);
        }
      }
      // =======================================================

      // Support basic server-side pagination via query params
      const page = req.query.page ? Math.max(1, Number(req.query.page)) : 1;
      const perPage = req.query.per_page
        ? Math.max(1, Number(req.query.per_page))
        : 10;

      if (isVolunteerRole) {
        // Volunteer: only their own entry
        rows = rows.filter(
          (r: any) => Number(r.id) === Number(currentUser?.id),
        );
      }

      // Exclude volunteer roles if explicitly requested via query param (e.g. exclude_volunteers=true)
      if (req.query.exclude_volunteers === "true") {
        try {
          const volunteerRolesRes = await connection.query(
            "SELECT id FROM public.fn_get_volunteer_role_ids()",
          );
          const volunteerRoleIds = new Set(
            volunteerRolesRes.rows.map((r: any) => String(r.id)),
          );

          rows = rows.filter((r: any) => !volunteerRoleIds.has(String(r.role_id)));
        } catch (err) {
          logger.warn(`Failed to filter volunteer roles in getUsers: ${err}`);
        }
      }

      // Exclude specific role_ids if requested (e.g. exclude_role=10 to hide volunteers)
      if (req.query.exclude_role) {
        const excludeRoles = String(req.query.exclude_role).split(",").map(String);
        rows = rows.filter((r: any) => !excludeRoles.includes(String(r.role_id)));
      }
      // All other roles: show all users

      try {
        const ids = rows.map((r: any) => r.id).filter(Boolean);
        if (ids.length > 0) {
          const uidRes = await connection.query(
            `SELECT * FROM public.fn_get_user_ids($1::bigint[])`,
            [ids],
          );
          const map = new Map();
          (uidRes.rows || []).forEach((u: any) =>
            map.set(Number(u.id), u.user_id),
          );
          rows.forEach((r: any) => {
            if (
              (r.user_id === undefined || r.user_id === null) &&
              map.has(Number(r.id))
            ) {
              r.user_id = map.get(Number(r.id));
            }
          });
        }
      } catch (e) {
        logger.warn(`Failed to merge user_id into get_all_users result: ${e}`);
      }

      // After filtering and enrichment, return paginated result and metadata
      const total = rows.length;
      const start = (page - 1) * perPage;
      const paged = rows.slice(start, start + perPage);

      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          rows: paged,
          total,
          page,
          per_page: perPage,
        },
      });
    } catch (error: any) {
      logger.error(error);
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message,
      });
    } finally {
      connection?.release();
    }
  },
  /**
   * Return a server-generated unique user_id (does not create user)
   */
  getNextUserId: async (req: Request, res: Response): Promise<void> => {
    let connection: PoolClient | undefined;
    try {
      connection = await pool.connect();

      const nextRes = await connection.query(
        `SELECT public.get_next_user_id() AS next_id`,
      );
      const nextId = Number(nextRes.rows[0].next_id);

      res
        .status(HttpStatusCodes.OK)
        .json({ success: true, data: { user_id: nextId } });
    } catch (err: any) {
      logger.error(`getNextUserId error: ${err}`);
      res
        .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
        .json({ success: false, message: err.message });
    } finally {
      connection?.release();
    }
  },

  /**
   * Get user by ID
   */
  getUserById: async (req: Request, res: Response): Promise<void> => {
    let connection: PoolClient | undefined;

    try {
      connection = await pool.connect();

      const result = await connection.query(
        `SELECT * FROM public.fn_get_user_by_id($1::bigint)`,
        [Number(req.params.id)],
      );

      const val = result.rows[0] || null;
      // Debug: log the actual DB response to check field names
      logger.info(
        `[getUserById] raw DB row keys: ${val ? Object.keys(val).join(", ") : "null"}`,
      );
      logger.info(
        `[getUserById] role_id=${val?.role_id}, branch_id=${val?.branch_id}, department_id=${val?.department_id}`,
      );
      // Ensure `user_id` is included by reading directly from users table
      if (val && (val.user_id === undefined || val.user_id === null)) {
        try {
          // Use DB wrapper function to fetch user_id by id
          const uidRes = await connection.query(
            `SELECT user_id FROM public.fn_get_user_ids($1::bigint[]) LIMIT 1`,
            [[Number(req.params.id)]],
          );
          if (uidRes.rows && uidRes.rows.length > 0) {
            val.user_id = uidRes.rows[0].user_id;
          }
        } catch (e) {
          logger.warn(`Failed to fetch user_id from fn_get_user_ids: ${e}`);
        }
      }
      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: val,
      });
      return;
    } catch (error: any) {
      logger.error(error);

      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message,
      });
    } finally {
      connection?.release();
    }
  },

  /**
   * Add new user (admin operation) with address in address_master table
   */
  addUser: async (req: Request, res: Response): Promise<any> => {
    let connection: PoolClient | undefined;
    try {
      // Validation is handled by validateCreateUser middleware

      connection = await pool.connect();

      const {
        user_id,
        organization_id,
        branch_id,
        department_id,
        role_id,
        name,
        profile_img,
        email,
        address,
        phone,
        password_hash,
        user_type_id,
        address_id,
        created_by,
        street,
        city,
        state,
        postal_code,
        country,
        address_type = "home",
      }: UserInterface & {
        department_id?: number;
        street?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
        address_type?: string;
      } = req.body;

      // Hash password if provided
      let finalPassword = password_hash;
      if (password_hash) {
        finalPassword = await bcrypt.hash(password_hash, 10);
      }

      const createdByParam = toNumberParam(created_by);
      let userIdParam = toNumberParam(user_id);

      // If user_id not provided, auto-increment from MAX(user_id) starting at 10001
      if (userIdParam === null) {
        const result = await connection.query(
          `SELECT public.get_next_user_id() AS next_id`,
        );
        userIdParam = Number(result.rows[0].next_id);
      }
      // Always stamp the active organization from token; fall back to body value only if token has no org
      const activeOrgId = getActiveOrganizationId(req);
      const orgIdParam = activeOrgId ?? toNumberParam(organization_id);
      const branchIdParam = toNumberParam(branch_id);
      const departmentIdParam = toNumberParam(department_id);
      const roleIdParam = toNumberParam(role_id);
      const userTypeIdParam = toNumberParam(user_type_id);
      const addressIdParam = toNumberParam(address_id);

      // Duplicate email validation is organization-scoped in the database function.
      const existing = await connection.query(
        `SELECT public.fn_user_email_exists_in_organization(
           $1::varchar, $2::bigint, NULL::bigint
         ) AS exists`,
        [email, orgIdParam],
      );
      if (existing.rows[0]?.exists === true) {
        return res.status(HttpStatusCodes.CONFLICT).json({
          success: false,
          message: "Email already registered",
        });
      }

      // Prepare address fields
      let finalAddressId: number | null = null;
      // Coerce incoming state_id/city_id to numeric or null. Prefer explicit *_id fields.
      const stateIdParam = toNumberParam(req.body.state_id ?? req.body.state);
      const cityIdParam = toNumberParam(req.body.city_id ?? req.body.city);

      const address_line1 =
        street || (req.body.address_line1 as string) || null;
      const address_line2 = (req.body.address_line2 as string) || null;
      const landmark = (req.body.landmark as string) || null;
      const district = (req.body.district as string) || null;
      const city_val =
        city ||
        (req.body.city_name as string) ||
        (req.body.city as string) ||
        null;
      const state_val =
        state ||
        (req.body.state_name as string) ||
        (req.body.state as string) ||
        null;
      const pincode = postal_code || (req.body.pincode as string) || null;

      // If address provided, insert address first with NULL user_id (requires user_id nullable)
      if (address_line1 || stateIdParam || cityIdParam || pincode || country) {
        // Create address via DB function `fn_address_create`
        const insertAddr = await connection.query(
          `SELECT public.fn_address_create(
             $1::bigint, $2::bigint, $3::text, $4::varchar, $5::varchar,
             $6::varchar, $7::varchar, $8::bigint, $9::bigint, $10::bigint
           ) AS address_id`,
          [
            stateIdParam,
            cityIdParam,
            address_line1,
            country,
            pincode,
            address_type,
            req.body.module_name || "user",
            createdByParam,
            req.body.reference_id || null,
            orgIdParam,
          ],
        );

        finalAddressId = insertAddr.rows[0].address_id;
      }

      // Create the user
      let createResult;
      try {
        createResult = await connection.query(
          `SELECT public.create_user(
              $1::bigint,
              $2::bigint,
              $3::bigint,
              $4::bigint,
              $5::bigint,
              $6::bigint,
              $7::varchar,
              $8::varchar,
              $9::varchar,
              $10::varchar,
              $11::text,
              $12::varchar,
              $13::bigint
            ) AS create_user
            `,
          [
            userIdParam,
            orgIdParam,
            branchIdParam,
            roleIdParam,
            userTypeIdParam,
            finalAddressId,
            name,
            email,
            phone,
            address,
            profile_img,
            finalPassword,
            createdByParam,
          ],
        );
      } catch (err: any) {
        if (err.code === "23505") {
          return res.status(HttpStatusCodes.CONFLICT).json({
            success: false,
            message: "Email already registered",
          });
        }

        throw err;
      }

      const created = createResult.rows[0]?.create_user ?? createResult.rows[0];

      // Patch department_id directly — avoids DB function signature conflicts
      if (departmentIdParam && created) {
        const newUserId =
          typeof created === "object" ? (created.id ?? created) : created;
        await updateUserDepartment(connection, departmentIdParam, newUserId);
      }

      // Send Welcome Email
      if (email) {
        let roleName = "User";
        if (roleIdParam) {
          try {
            const roleQuery = await connection.query(`SELECT get_role_name_by_id($1) as name`, [roleIdParam]);
            if (roleQuery.rows.length > 0) {
              roleName = roleQuery.rows[0].name;
            }
          } catch (e) {
            logger.warn("Could not fetch role name for email");
          }
        }
        sendWelcomeEmail(email, name || roleName, roleName, password_hash, {
          req,
          organization_id: orgIdParam ? Number(orgIdParam) : undefined,
        });
      }

      res.status(HttpStatusCodes.CREATED).json({
        success: true,
        message: "User created successfully",
        data: created,
      });
    } catch (error: any) {
      logger.error(error);

      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message,
      });
    } finally {
      connection?.release();
    }
  },

  updateUser: async (req: Request, res: Response): Promise<void> => {
    let connection: PoolClient | undefined;
    try {
      // Validation is handled by validateUpdateUser middleware
      connection = await pool.connect();

      const {
        id,
        name,
        profile_img,
        email,
        address,
        phone,
        role_id,
        branch_id,
        department_id,
        status,
        updated_by,
        address_id,
        street,
        city,
        state,
        postal_code,
        country,
        address_type = "home",
      } = req.body;

      let finalAddressId: any = address_id;

      // Same logic as addUser — prefer explicit *_id fields
      let stateIdParam = toNumberParam(
        req.body.state_id ?? state ?? req.body.state,
      );
      let cityIdParam = toNumberParam(
        req.body.city_id ?? city ?? req.body.city,
      );

      const addressLine = street || req.body.address_line1 || null;

      const pincode = postal_code || req.body.pincode || null;

      // Get address_id from users table if not supplied
      if (!finalAddressId && id) {
        // Use DB wrapper to fetch user JSON (stable shape)
        const userResult = await connection.query(
          "SELECT fn_user_get_by_id_json($1) AS user_data",
          [Number(id)],
        );
        const userData = userResult.rows[0]?.user_data || null;

        finalAddressId = userData?.address_id ?? null;
      }

      // If IDs missing but names provided, attempt to resolve via DB
      if (
        (!stateIdParam || !cityIdParam) &&
        (state ||
          req.body.state_name ||
          req.body.state ||
          city ||
          req.body.city_name ||
          req.body.city)
      ) {
        try {
          if (
            !stateIdParam &&
            (state || req.body.state_name || req.body.state)
          ) {
            const stateName = (state || req.body.state_name || req.body.state)
              .toString()
              .trim()
              .toLowerCase();
            const statesRes = await connection.query(
              `SELECT * FROM get_states()`,
            );
            const states = statesRes.rows || [];
            const match = states.find(
              (s: any) =>
                ((s.name || s.state || "") + "")
                  .toString()
                  .trim()
                  .toLowerCase() === stateName,
            );
            if (match)
              stateIdParam = Number(match.id ?? match.state_id ?? null);
          }

          if (!cityIdParam && (city || req.body.city_name || req.body.city)) {
            const cityName = (city || req.body.city_name || req.body.city)
              .toString()
              .trim()
              .toLowerCase();
            let cities: any[] = [];
            if (stateIdParam) {
              const citiesRes = await connection.query(
                `SELECT * FROM get_cities($1)`,
                [stateIdParam],
              );
              cities = citiesRes.rows || [];
            } else {
              const allRes = await connection.query(
                `SELECT get_state_cities()`,
              );
              const data = allRes.rows[0]?.get_state_cities || null;
              if (data && Array.isArray((data as any).states)) {
                const rawStates: any[] = (data as any).states || [];
                rawStates.forEach((s: any) => {
                  const cs = Array.isArray(s.cities) ? s.cities : [];
                  cs.forEach((c: any) =>
                    cities.push({ ...c, state_id: s.id ?? s.state_id }),
                  );
                });
              }
            }

            const cityMatch = cities.find(
              (c: any) =>
                ((c.name || c.city || c.city_name || c.value || "") + "")
                  .toString()
                  .trim()
                  .toLowerCase() === cityName,
            );
            if (cityMatch)
              cityIdParam = Number(
                cityMatch.id ?? cityMatch.city_id ?? cityMatch.value ?? null,
              );
          }
        } catch (err) {
          logger.warn(
            `Failed to resolve state/city names to ids during update: ${err}`,
          );
        }
      }

      if (addressLine || stateIdParam || cityIdParam || pincode || country) {
        if (finalAddressId) {
          // Update existing address
          await connection.query(
            "SELECT fn_address_update($1,$2,$3,$4,$5,$6,$7)",
            [
              stateIdParam,
              cityIdParam,
              addressLine,
              country,
              pincode,
              address_type,
              finalAddressId,
            ],
          );
        } else {
          // Create new address
          const addressResult = await connection.query(
            `SELECT public.fn_address_create(
               $1::bigint, $2::bigint, $3::text, $4::text, $5::text,
               $6::text, $7::text, $8::bigint, $9::bigint
             ) AS address_id`,
            [
              stateIdParam,
              cityIdParam,
              addressLine,
              country,
              pincode,
              address_type,
              req.body.module_name || "user",
              updated_by || null,
              req.body.reference_id || null,
            ],
          );
          const finalAddressId = addressResult.rows[0].address_id;

          await connection.query(`SELECT fn_user_update_address($1, $2)`, [
            finalAddressId,
            id,
          ]);
        }
      }

      // Fetch existing user record to preserve unspecified fields
      const existingUserRes = await connection.query(
        "SELECT * FROM public.get_user_by_id($1::bigint)",
        [Number(id)],
      );
      if (existingUserRes.rowCount === 0) {
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
        return;
      }
      const existingUser = existingUserRes.rows[0];

      const finalName = name !== undefined ? name : existingUser.name;
      const finalProfileImg = profile_img !== undefined ? profile_img : existingUser.profile_img;
      const finalEmail = email !== undefined ? email : existingUser.email;
      const finalPhone = phone !== undefined ? phone : existingUser.phone;
      const finalAddress = address !== undefined ? address : existingUser.address;
      const finalRoleId = role_id !== undefined ? role_id : existingUser.role_id;
      const finalStatus = status !== undefined ? status : existingUser.status;
      const finalUpdatedBy = updated_by !== undefined ? updated_by : ((req as any).user?.id || existingUser.updated_by);

      // Update user data
      await connection.query(
        "SELECT public.update_user($1,$2,$3,$4,$5,$6,$7,$8,$9) AS success",
        [
          id,
          finalName,
          finalProfileImg,
          finalEmail,
          finalPhone || null,
          finalAddress,
          finalRoleId,
          finalStatus,
          finalUpdatedBy,
        ],
      );

      // Explicitly update contact & address fields via DB function
      try {
        await connection.query(
          "SELECT public.fn_update_user_contact_and_address($1, $2, $3, $4, $5)",
          [
            id,
            phone !== undefined ? (phone || null) : null,
            finalAddressId || null,
            addressLine !== undefined ? (addressLine || null) : null,
            pincode !== undefined ? (pincode || null) : null,
          ],
        );
      } catch (contactErr) {
        logger.warn(`Failed to update contact/address fields via function: ${contactErr}`);
      }

      // Sync volunteer table if this user is a volunteer (role_id = 10)
      try {
        const volRes = await connection.query(
          "SELECT * FROM public.fn_volunteer_get_by_id(public.fn_get_volunteer_id_by_user_id($1::bigint))",
          [Number(id)],
        );
        if (volRes.rows.length > 0) {
          const v = volRes.rows[0];
          const nameParts = (name || "").trim().split(" ");
          const firstName = nameParts[0] || v.first_name;
          const lastName = nameParts.slice(1).join(" ") || v.last_name;
          await connection.query(
            `SELECT public.fn_volunteer_update(
              $1::integer, $2::integer, $3::integer, $4::varchar, $5::varchar, $6::varchar, $7::varchar, $8::date, $9::varchar, $10::varchar,
              $11::varchar, $12::varchar, $13::varchar, $14::varchar, $15::integer, $16::varchar, $17::varchar, $18::varchar, $19::varchar, $20::varchar,
              $21::varchar, $22::varchar, $23::date, $24::varchar, $25::varchar, $26::varchar, $27::date, $28::integer, $29::varchar, $30::varchar,
              $31::text, $32::varchar, $33::varchar, $34::varchar, $35::boolean, $36::varchar, $37::varchar, $38::varchar, $39::varchar, $40::integer,
              $41::varchar, $42::varchar, $43::varchar, $44::text, $45::varchar, $46::varchar, $47::integer, $48::text, $49::integer, $50::varchar,
              $51::varchar, $52::varchar, $53::varchar, $54::varchar, $55::varchar, $56::varchar, $57::integer, $58::varchar, $59::varchar, $60::varchar,
              $61::date, $62::varchar, $63::date, $64::varchar, $65::varchar, $66::varchar
            )`,
            [
              v.id,                                    // 1
              v.branch_id ?? null,                     // 2
              v.department_id ?? null,                 // 3
              v.volunteer_type || null,                // 4
              v.referral_source || null,               // 5
              firstName,                               // 6
              lastName,                                // 7
              v.date_of_birth || null,                 // 8
              v.gender || null,                        // 9
              v.blood_group || null,                   // 10
              v.languages_known || null,               // 11
              phone || v.mobile || null,               // 12
              email || v.email || null,                // 13
              v.whatsapp_number || null,               // 14
              v.travel_radius_km ?? null,              // 15
              v.occupation || null,                    // 16
              v.organisation_institution || null,      // 17
              v.highest_qualification || null,         // 18
              v.emergency_contact_name || null,        // 19
              v.emergency_contact_relation || null,    // 20
              v.emergency_contact_phone || null,       // 21
              v.agreement_signed || null,              // 22
              v.agreement_date || null,                // 23
              v.police_verification || null,           // 24
              v.photo_media_consent || null,           // 25
              v.pocso_training || null,                // 26
              v.joining_date || null,                  // 27
              v.coordinator_user_id ?? null,           // 28
              v.status || null,                        // 29
              v.exit_reason || null,                   // 30
              v.coordinator_notes || null,             // 31
              v.primary_skill_area || null,            // 32
              v.specific_skills || null,               // 33
              v.proficiency_level || null,             // 34
              v.can_train_others ?? null,              // 35
              v.first_aid_certified || null,           // 36
              v.driving_licence || null,               // 37
              v.available_days || null,                // 38
              v.preferred_shift || null,               // 39
              v.max_hours_per_week ?? null,            // 40
              v.willing_to_travel_outstation || null,  // 41
              v.available_for_emergencies || null,     // 42
              v.can_work_remotely || null,             // 43
              v.unavailable_periods || null,           // 44
              v.preferred_work_type || null,           // 45
              v.preferred_cause_area || null,          // 46
              v.preferred_project_id ?? null,          // 47
              v.motivation || null,                    // 48
              updated_by || null,                      // 49
              v.id_number || null,                     // 50
              v.id_proof_file || null,                 // 51
              v.nationality || null,                   // 52
              v.mother_tongue || null,                 // 53
              v.religion || null,                      // 54
              v.designation_year_of_study || null,     // 55
              v.has_own_vehicle ?? null,               // 56
              v.years_of_experience ?? null,           // 57
              v.professional_licence_no || null,       // 58
              v.agreement_document || null,            // 59
              v.police_verification_file || null,      // 60
              v.police_verification_date || null,      // 61
              v.nda_confidentiality_signed ?? null,    // 62
              v.exit_date || null,                     // 63
              v.software_digital_tools || null,        // 64
              v.any_professional_registration || null, // 65
              v.id_proof_type || null,                 // 66
            ],
          );
        }
      } catch (syncErr) {
        logger.warn(`Failed to sync volunteer table after user update: ${syncErr}`);
      }

      // Persist branch change if provided (allow explicit null to unset branch)
      if (Object.prototype.hasOwnProperty.call(req.body, "branch_id")) {
        const branchIdParam = toNumberParam(req.body.branch_id);
        // Use DB procedural function to persist branch changes
        await connection.query(
          "SELECT public.fn_update_user_branch($1::bigint, $2::bigint) AS success",
          [Number(id), branchIdParam],
        );
      }
      // Patch department_id directly — avoids DB function signature conflicts
      await updateUserDepartment(connection, department_id, id);

      res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "User updated successfully",
      });
    } catch (error: any) {
      logger.error(error);

      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message,
      });
    } finally {
      connection?.release();
    }
  },

  /**
   * Delete user
   */
  deleteUser: async (req: Request, res: Response): Promise<void> => {
    let connection: PoolClient | undefined;

    try {
      connection = await pool.connect();

      // Prefer id from URL params (validated by middleware). Fall back to body.
      const idParam = toNumberParam(req.params?.id ?? req.body?.id);
      const deletedByParam = toNumberParam(req.body?.deleted_by ?? null);

      // Prefer using DB function to perform soft-delete and keep DB-side logic
      const fnRes = await connection.query(
        "SELECT public.delete_user($1::bigint, $2::bigint) AS success",
        [idParam, deletedByParam],
      );

      const deleted =
        (fnRes.rows && fnRes.rows[0] && fnRes.rows[0].success) === true;

      if (!deleted) {
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (error: any) {
      logger.error(error);

      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: error.message,
      });
    } finally {
      connection?.release();
    }
  },

  /**
   * Change password for logged-in user
   */
  changePassword: async (req: Request, res: Response) => {
    try {
      const userReq = req.user as any;
      if (!userReq || !userReq.id) {
        return res.status(HttpStatusCodes.UNAUTHORIZED).json({
          success: false,
          message: "Unauthorized access",
        });
      }

      const { old_password, new_password } = req.body;
      if (!old_password || !new_password) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Old and new password are required",
        });
      }

      // Fetch user from DB
      const result = await pool.query(
        "SELECT password_hash FROM public.fn_get_user_auth_by_id($1::bigint)",
        [userReq.id]
      );

      if (result.rows.length === 0) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "User not found",
        });
      }

      const user = result.rows[0];

      // Validate old password
      const isPasswordValid = await bcrypt.compare(old_password, user.password_hash);
      if (!isPasswordValid) {
        return res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Incorrect old password",
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(new_password, 10);

      // Update password
      await pool.query(
        "SELECT public.fn_update_user_password_by_id($1::bigint, $2::varchar)",
        [userReq.id, hashedPassword]
      );

      return res.status(HttpStatusCodes.OK).json({
        success: true,
        message: "Password changed successfully",
      });
    } catch (error: any) {
      logger.error(`Change password error: ${error}`);
      return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "Internal server error",
      });
    }
  },
};

export default userService;
