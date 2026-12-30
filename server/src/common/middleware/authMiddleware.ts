import type { Request, Response, NextFunction } from 'express';
import pool from '../../db/db';

function getSubdomainFromHost(host: string | undefined): string | null {
  if (!host) return null;
  // Strip protocol
  let cleanHost = host.replace(/^(https?:\/\/)?(www\.)?/, "");
  // Strip port
  const hostParts = cleanHost.split(":");
  cleanHost = hostParts[0] || "";

  const parts = cleanHost.split(".");
  if (parts.length <= 1) {
    return null;
  }

  const domainPart = parts[1];
  if (domainPart && domainPart.startsWith("localhost")) {
    return parts[0] || null;
  }

  if (parts.length === 2) {
    return null;
  }

  return parts[0] || null;
}

export async function checkAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Resolve organization slug from header, host, origin, or referer
    let slug: string | null = null;
    const headerSlug = req.headers["x-organization-slug"];
    if (typeof headerSlug === "string" && headerSlug) {
      slug = headerSlug;
    } else {
      slug = getSubdomainFromHost(req.headers.host) ||
        getSubdomainFromHost(req.headers.origin as string | undefined) ||
        getSubdomainFromHost(req.headers.referer);
    }

    if (slug) {
      // Find organization matching this slug
      const orgRes = await pool.query(
        "SELECT * FROM public.fn_get_organization_by_slug($1::varchar)",
        [slug]
      );

      if (orgRes.rows.length > 0) {
        const org = orgRes.rows[0];
        (req as any).organization_id = Number(org.id);
        (req as any).organization = org;

        const now = new Date();
        const isExpired = org.subscription_expiry_date && new Date(org.subscription_expiry_date) < now;

        // Auto-suspend expired organization in DB
        if (isExpired && (org.status === true || org.subscription_status !== "Expired")) {
          await pool.query(
            "UPDATE public.organizations SET status = false, subscription_status = 'Expired', updated_at = NOW() WHERE id = $1",
            [org.id]
          );
          org.status = false;
          org.subscription_status = "Expired";
        }

        // Block operational API access if organization is suspended/expired (except Super Admin and /subscription routes)
        const reqPath = req.originalUrl || req.path || "";
        const isSubscriptionRoute = reqPath.includes("/subscription") || reqPath.includes("/logout");

        if ((org.status === false || isExpired) && !user.is_super_admin && !isSubscriptionRoute) {
          return res.status(403).json({
            success: false,
            message: "Organization subscription has expired or is suspended. Please upgrade or renew your plan to continue.",
            subscription_expired: true,
          });
        }
      } else if (!user.is_super_admin) {
        return res.status(404).json({
          success: false,
          message: "Organization not found on this subdomain",
        });
      }
    }

    // Bypass remaining user-organization matching checks for Super Admin
    if (user.is_super_admin) {
      return next();
    }

    // Verify user is still active in database
    const userRes = await pool.query(
      "SELECT status FROM public.users WHERE id = $1 LIMIT 1",
      [user.id]
    );
    if (userRes.rows.length === 0 || userRes.rows[0].status === false) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Please contact your administrator.",
      });
    }

    // Check if user belongs to this organization (exclude Super Admin)
    const org = (req as any).organization;
    if (org && user.organization_id && Number(user.organization_id) !== Number(org.id)) {
      return res.status(403).json({
        success: false,
        message: "Access Denied: You do not belong to this organization",
      });
    }

    next();
  } catch (err: any) {
    console.error("Error in checkAuth tenant validation middleware:", err);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
}
