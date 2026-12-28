import type { NextFunction, Request, Response } from 'express';
import { query } from '../database/pool.js';
import type { Role } from '../types/auth.js';
import { verifyAccessToken } from '../utils/auth.js';
import { HttpError } from '../utils/http.js';

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new HttpError(
        401,
        'برای دسترسی به این بخش وارد حساب شوید',
        'AUTH_REQUIRED',
      );
    }
    const payload = verifyAccessToken(authorization.slice(7));
    const result = await query<UserRow>(
      `SELECT u.id, u.email, u.full_name, r.name AS role, u.is_active
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`,
      [payload.id],
    );
    const user = result.rows[0];
    if (!user || !user.is_active) {
      throw new HttpError(401, 'حساب کاربری غیرفعال است', 'ACCOUNT_INACTIVE');
    }
    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(
        new HttpError(
          403,
          'دسترسی کافی برای این عملیات وجود ندارد',
          'FORBIDDEN',
        ),
      );
      return;
    }
    next();
  };
}
