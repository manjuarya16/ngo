import type { Request } from "express";

/**
 * Resolves the active organization ID scope for the request.
 * - Standard users: Locked to their token's organization_id.
 * - Super Admins: Returns the value of X-Selected-Organization-Id header (or null for all).
 */
export function getActiveOrganizationId(req: Request): number | null {
  const user = (req as any).user;

  // 1. Direct explicit organization_id on req (e.g. from checkAuth middleware)
  if ((req as any).organization_id) {
    return Number((req as any).organization_id);
  }

  // 2. Organization header (X-Organization-Id)
  const orgHeader = req.headers["x-organization-id"];
  if (orgHeader && orgHeader !== "" && !isNaN(Number(orgHeader))) {
    return Number(orgHeader);
  }

  if (!user) return null;

  // Super Admin: determined by is_super_admin flag, not absence of organization_id
  const isSuperAdmin =
    user.is_super_admin === true ||
    user.is_super_admin === "true" ||
    user.role === "super_admin";

  if (isSuperAdmin) {
    // Super Admin: read filter header
    const selectedOrgHeader = req.headers["x-selected-organization-id"];
    if (
      selectedOrgHeader &&
      selectedOrgHeader !== "all" &&
      selectedOrgHeader !== ""
    ) {
      const parsed = Number(selectedOrgHeader);
      if (!isNaN(parsed)) return parsed;
    }
    return null; // Super Admin with no filter = all orgs
  }

  // Standard tenant user: use their organization_id from token
  if (user.organization_id) {
    return Number(user.organization_id);
  }

  // Stale token with null org_id - return null so all users are shown
  // (user should re-login to get a fresh token with org_id populated)
  return null;
}
