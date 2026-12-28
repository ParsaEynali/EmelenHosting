import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { config } from '../config/env.js';
import { query } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { authenticate } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import type { Role } from '../types/auth.js';
import {
  hashPassword,
  hashToken,
  signAccessToken,
  verifyPassword,
} from '../utils/auth.js';
import { HttpError } from '../utils/http.js';
import {
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
  validate,
} from '../validators/schemas.js';

export const authRouter = Router();

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  password_hash?: string;
  is_active?: boolean;
}

function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
  };
}

async function issueTokens(user: { id: string; role: Role }) {
  const accessToken = signAccessToken(user);
  const refreshToken = randomBytes(48).toString('hex');
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [
      user.id,
      hashToken(refreshToken),
      new Date(Date.now() + config.jwtRefreshExpiresSeconds * 1000),
    ],
  );
  return {
    accessToken,
    refreshToken,
    expiresIn: config.jwtAccessExpiresSeconds,
  };
}

authRouter.post('/register', rateLimit(10), async (req, res) => {
  const input = validate(registerSchema, req.body);
  const passwordHash = await hashPassword(input.password);
  try {
    const result = await query<UserRow>(
      `WITH new_user AS (
         INSERT INTO users (email, password_hash, full_name, role_id)
         VALUES ($1, $2, $3, (SELECT id FROM roles WHERE name = 'USER'))
         RETURNING *
       )
       SELECT u.id, u.email, u.full_name, r.name AS role
       FROM new_user u JOIN roles r ON r.id = u.role_id`,
      [input.email, passwordHash, input.fullName],
    );
    const user = result.rows[0];
    const tokens = await issueTokens(user);
    res.status(201).json({ user: publicUser(user), ...tokens });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new HttpError(
        409,
        'کاربری با این ایمیل ثبت شده است',
        'EMAIL_EXISTS',
      );
    }
    throw error;
  }
});

authRouter.post('/login', rateLimit(10), async (req, res) => {
  const input = validate(loginSchema, req.body);
  const result = await query<UserRow>(
    `SELECT u.id, u.email, u.full_name, u.password_hash, r.name AS role, u.is_active
     FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = $1`,
    [input.email],
  );
  const user = result.rows[0];
  if (
    !user ||
    !user.is_active ||
    !(await verifyPassword(input.password, user.password_hash ?? ''))
  ) {
    throw new HttpError(
      401,
      'ایمیل یا رمز عبور نادرست است',
      'INVALID_CREDENTIALS',
    );
  }
  const tokens = await issueTokens(user);
  res.json({ user: publicUser(user), ...tokens });
});

authRouter.post('/refresh', rateLimit(20), async (req, res) => {
  const input = validate(refreshSchema, req.body);
  const rotated = await withTransaction(async (client) => {
    const result = await client.query<UserRow & { refresh_token_id: string }>(
      `SELECT rt.id AS refresh_token_id, u.id, u.email, u.full_name, r.name AS role
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE rt.token_hash = $1
         AND rt.revoked_at IS NULL
         AND rt.expires_at > NOW()
         AND u.is_active = TRUE
       FOR UPDATE OF rt, u`,
      [hashToken(input.refreshToken)],
    );
    const user = result.rows[0];
    if (!user) {
      throw new HttpError(
        401,
        'نشانه بازیابی معتبر نیست',
        'INVALID_REFRESH_TOKEN',
      );
    }

    const revoked = await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1 AND revoked_at IS NULL',
      [user.refresh_token_id],
    );
    if (revoked.rowCount !== 1) {
      throw new HttpError(
        401,
        'نشانه بازیابی معتبر نیست',
        'INVALID_REFRESH_TOKEN',
      );
    }

    const accessToken = signAccessToken(user);
    const refreshToken = randomBytes(48).toString('hex');
    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [
        user.id,
        hashToken(refreshToken),
        new Date(Date.now() + config.jwtRefreshExpiresSeconds * 1000),
      ],
    );

    return {
      user,
      accessToken,
      refreshToken,
      expiresIn: config.jwtAccessExpiresSeconds,
    };
  });

  res.json({
    user: publicUser(rotated.user),
    accessToken: rotated.accessToken,
    refreshToken: rotated.refreshToken,
    expiresIn: rotated.expiresIn,
  });
});

authRouter.post('/logout', rateLimit(20), async (req, res) => {
  const input = validate(refreshSchema, req.body);
  await query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1',
    [hashToken(input.refreshToken)],
  );
  res.json({ message: 'از حساب خارج شدید' });
});

authRouter.post('/forgot-password', rateLimit(5), async (req, res) => {
  const input = validate(forgotPasswordSchema, req.body);
  const result = await query<{ id: string }>(
    'SELECT id FROM users WHERE email = $1',
    [input.email],
  );
  const user = result.rows[0];
  const token = randomBytes(32).toString('hex');
  if (user) {
    await query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, hashToken(token), new Date(Date.now() + 60 * 60 * 1000)],
    );
  }
  const response: { message: string; devResetToken?: string } = {
    message: 'اگر حساب با این ایمیل وجود داشته باشد، دستور بازیابی ثبت شد',
  };
  if (config.nodeEnv !== 'production') {
    response.devResetToken = token;
  }
  res.json(response);
});

authRouter.post('/reset-password', rateLimit(5), async (req, res) => {
  const input = validate(resetPasswordSchema, req.body);
  const passwordHash = await hashPassword(input.password);

  await withTransaction(async (client) => {
    const result = await client.query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       FOR UPDATE`,
      [hashToken(input.token)],
    );
    const reset = result.rows[0];
    if (!reset) {
      throw new HttpError(
        400,
        'نشانه بازیابی معتبر یا منقضی شده است',
        'INVALID_RESET_TOKEN',
      );
    }

    const consumed = await client.query(
      'UPDATE password_resets SET used_at = NOW() WHERE id = $1 AND used_at IS NULL',
      [reset.id],
    );
    if (consumed.rowCount !== 1) {
      throw new HttpError(
        400,
        'نشانه بازیابی معتبر یا منقضی شده است',
        'INVALID_RESET_TOKEN',
      );
    }

    const updatedUser = await client.query(
      'UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1',
      [reset.user_id, passwordHash],
    );
    if (updatedUser.rowCount !== 1) {
      throw new HttpError(400, 'حساب کاربری پیدا نشد', 'USER_NOT_FOUND');
    }

    await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
      [reset.user_id],
    );
  });

  res.json({ message: 'رمز عبور به‌روزرسانی شد' });
});

authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

authRouter.patch('/profile', authenticate, async (req, res) => {
  const input = validate(profileSchema, req.body);
  try {
    const result = await query<UserRow>(
      `UPDATE users SET email = $2, full_name = $3, updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, full_name, (SELECT name FROM roles WHERE id = role_id) AS role`,
      [req.user!.id, input.email, input.fullName],
    );
    res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new HttpError(
        409,
        'این ایمیل قبلاً استفاده شده است',
        'EMAIL_EXISTS',
      );
    }
    throw error;
  }
});
