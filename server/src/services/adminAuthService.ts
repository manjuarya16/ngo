import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import redisClient from "@src/config/redis";
import pool from "@src/db/db";

const getJwtSecret = async (): Promise<string> => {
  let jwtSecret: string | null = null;
  try {
    jwtSecret = redisClient
      ? await redisClient.get("env_var:jwt_secret_key")
      : null;
  } catch (e) {
    // Redis unavailable fallback
  }

  jwtSecret = jwtSecret || process.env.jwt_secret_key || process.env.JWT_SECRET || "secret";
  return jwtSecret;
};

const adminAuthService = {
  login: async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      let { password } = req.body;
      
      // Trim password to avoid copy-paste spaces from emails
      password = (password || "").trim();

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required",
        });
      }

      const expectedEmail = process.env.SUPER_ADMIN_EMAIL;
      const expectedHash = process.env.SUPER_ADMIN_PASSWORD_HASH;

      let isPasswordValid = false;
      let tokenPayload: any = null;
      let userObj: any = null;

      // 1. Try ROOT Super Admin from .env
      if (
        expectedEmail &&
        expectedHash &&
        email.toLowerCase() === expectedEmail.toLowerCase()
      ) {
        isPasswordValid = await bcrypt.compare(password, expectedHash);
        if (isPasswordValid) {
          tokenPayload = {
            is_super_admin: true,
            id: 0,
            role_id: 1,
            email: expectedEmail,
            name: "Root Super Admin",
            role_name: "Super Admin",
          };
          userObj = {
            id: 0,
            name: "Root Super Admin",
            email: expectedEmail,
            role_id: 1,
            role_name: "Super Admin",
          };
        }
      }

      // 2. Try DB Super Admin (organization_id IS NULL)
      if (!isPasswordValid) {
        const result = await pool.query(
          `SELECT * FROM public.fn_get_super_admin_by_email($1::varchar)`,
          [email]
        );

        if (result.rows.length > 0) {
          const user = result.rows[0];

          if (user.status === false || user.status === 0 || String(user.status) === "0" || String(user.status) === "false" || user.status === null) {
            return res.status(403).json({
              success: false,
              message: "This user is suspended.",
            });
          }
          isPasswordValid = await bcrypt.compare(password, user.password_hash);
          if (isPasswordValid) {
            tokenPayload = {
              is_super_admin: true,
              id: user.id,
              email: user.email,
              name: user.name,
              role_id: user.role_id,
              role_name: user.role_name || "Admin",
            };
            userObj = {
              id: user.id,
              name: user.name,
              email: user.email,
              role_id: user.role_id,
              role_name: user.role_name || "Admin",
            };
            
            // Update last login if possible
            pool.query(`SELECT public.fn_user_update_last_login($1)`, [user.id]).catch(() => {});
          }
        }
      }

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password",
        });
      }

      // Generate Super Admin JWT
      const jwtSecret = await getJwtSecret();
      const token = jwt.sign(tokenPayload, jwtSecret, {
        expiresIn: "24h",
      });

      return res.status(200).json({
        success: true,
        message: "Super Admin login successful",
        token,
        user: userObj,
      });
    } catch (error: any) {
      console.error("Super Admin Login error:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error: " + (error?.message || ""),
      });
    }
  },
};

export default adminAuthService;
