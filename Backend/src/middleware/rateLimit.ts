import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/http.js';

interface Hit {
  count: number;
  resetAt: number;
}

const hits = new Map<string, Hit>();
let cleanupCounter = 0;

function removeExpiredHits(now: number) {
  cleanupCounter += 1;
  if (cleanupCounter % 256 !== 0) return;

  for (const [key, hit] of hits) {
    if (hit.resetAt <= now) hits.delete(key);
  }
}

export function rateLimit(max: number, windowMs = 15 * 60 * 1000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    removeExpiredHits(now);
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const current = hits.get(key);
    const hit =
      !current || current.resetAt <= now
        ? { count: 0, resetAt: now + windowMs }
        : current;
    hit.count += 1;
    hits.set(key, hit);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader(
      'X-RateLimit-Remaining',
      String(Math.max(0, max - hit.count)),
    );
    if (hit.count > max) {
      next(
        new HttpError(
          429,
          'درخواست‌های شما بیش از حد مجاز است؛ لطفاً کمی بعد دوباره تلاش کنید',
          'RATE_LIMITED',
        ),
      );
      return;
    }
    next();
  };
}
