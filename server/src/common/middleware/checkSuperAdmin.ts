import type { Request, Response, NextFunction } from 'express';

/**
 * Middleware to restrict route access to Super Admins only
 */
export function checkSuperAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user;
  if (!user || user.is_super_admin !== true) {
    return res.status(403).json({ 
      success: false, 
      message: 'Forbidden: Super Admin access required' 
    });
  }

  next();
}
