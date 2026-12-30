/**
 * Decodes the super_admin_session token from sessionStorage natively.
 * Returns the decoded payload (containing role_id, id, email, etc.) or null.
 */
export function getSuperAdminTokenPayload(): Record<string, any> | null {
  const token = sessionStorage.getItem("super_admin_session");
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error("Error decoding super admin token manually:", e);
    return null;
  }
}

/**
 * Returns the effective user — either the logged-in org user or the decoded
 * super admin session token payload — whichever is available.
 */
export function getEffectiveUser(user: any): any {
  const superAdminPayload = getSuperAdminTokenPayload();
  if (superAdminPayload) return superAdminPayload;
  return user || null;
}
