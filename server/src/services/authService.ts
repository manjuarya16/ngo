import jwt from "jsonwebtoken";
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import db from "@src/db/db";
import redisClient from "@src/config/redis";

import { LoginInterface, SignupInterface } from "@src/interfaces/authInterface";
import { PoolClient } from "pg";
import pool from "@src/db/db";
const logger = require("pino");

const getJwtSecret = async (): Promise<string> => {
  const jwtSecret = redisClient
    ? await redisClient.get("env_var:jwt_secret_key")
    : process.env.jwt_secret_key;

  if (!jwtSecret) {
    throw new Error("JWT secret not found");
  }
  return jwtSecret;
};

const authService = {
  /** * Login user with email/username and password*/
  login: async (req: Request, res: Response) => {
    try {
      let { username, password }: LoginInterface = req.body;

      password = (password || "").trim();
      username = (username || "").trim().toLowerCase();

      // Validation
      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required",
        });
      }

      // Query user by email
      try {
        const result = await db.query(
          `SELECT * FROM public.fn_user_login($1)`,
          [username]
        );
        const users = result.rows;
        if (!users || users.length === 0) {
          // Check if the user exists but is suspended
          const suspendedCheck = await db.query(
            "SELECT status FROM public.users WHERE LOWER(email) = LOWER($1) AND deleted_by IS NULL",
            [username]
          );
          
          if (suspendedCheck.rows.length > 0) {
            const u = suspendedCheck.rows[0];
            if (u.status === false || u.status === 0 || String(u.status) === "0" || String(u.status) === "false" || u.status === null) {
              return res.status(403).json({
                success: false,
                message: "This user is suspended.",
              });
            }
          }

          return res.status(200).json({
            success: false,
            message: "Invalid email or password",
          });
        }

        const user = users[0];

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

        // Check if the user's organization has expired or is suspended
        if (user.organization_id) {
          const orgRes = await db.query(
            "SELECT * FROM public.fn_get_organization_auth_status($1)",
            [user.organization_id]
          );
          if (orgRes.rows.length > 0) {
            const org = orgRes.rows[0];
            const isExpired = org.computed_status === "Expired" || (org.subscription_expiry_date && new Date(org.subscription_expiry_date) < new Date());

            if (org.status === false || org.subscription_status === "Suspended" || isExpired) {
              const isOrgAdmin = user.role_id === 1 || user.role_name === "Admin" || user.email === org.email;
              if (!isOrgAdmin) {
                return res.status(403).json({
                  success: false,
                  message: "Your organization account has expired or is suspended. Please contact your administrator to renew.",
                  subscription_expired: true,
                });
              }
            }
          }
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
        db.query(
          `SELECT public.fn_user_update_last_login($1)`,
          [user.id]
        ).catch((err: any) => console.error("Error updating last_login:", err));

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
      } catch (dbError: any) {
        console.error("Login DB error:", dbError?.message);
        return res.status(500).json({
          success: false,
          message: "Database error: " + (dbError?.message || "Internal server error"),
        });
      }
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },

  /** Logout user (client handles this, but keeping for completeness) */
  logout: async (req: Request, res: Response) => {
    try {
      return res.status(200).json({
        success: true,
        message: "Logout successful",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
  },
  /** Forgot password - initiate password reset*/
  forgotPassword: async (req: Request, res: Response) => {
    let connection: PoolClient | undefined;
    try {
      connection = await pool.connect();

      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required",
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const query = `
      SELECT public.update_password_by_email($1, $2) AS success
    `;

      const result = await connection.query(query, [email, passwordHash]);

      if (!result.rows[0].success) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Password updated successfully",
      });
    } catch (error: any) {
      logger().error(error);

      return res.status(500).json({
        success: false,
        message: error.message || "Internal server error",
      });
    } finally {
      if (connection) {
        connection.release();
      }
    }
  },
};

export default authService;
