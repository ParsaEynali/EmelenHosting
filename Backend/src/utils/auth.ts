import { createHash } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { HttpError } from './http.js';
import type { Role, TokenUser } from '../types/auth.js';

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user: TokenUser) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtAccessExpiresSeconds,
  });
}

export function verifyAccessToken(token: string): TokenUser {
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      throw new Error('Invalid token payload');
    }
    const role: Role = payload.role === 'ADMIN' ? 'ADMIN' : 'USER';
    return { id: payload.sub, role };
  } catch {
    throw new HttpError(401, 'نشانه احراز هویت معتبر نیست', 'INVALID_TOKEN');
  }
}
