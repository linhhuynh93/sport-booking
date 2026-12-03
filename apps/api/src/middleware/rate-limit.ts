import type { RequestHandler } from 'express';
import { tooManyRequests } from '../lib/errors.js';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message: string;
  /** Khoá phân biệt người gọi, mặc định theo IP */
  key?: (ip: string, body: unknown) => string;
}

/** Giới hạn tần suất đơn giản trong bộ nhớ (đủ cho 1 tiến trình) */
export function rateLimit({ windowMs, max, message, key }: RateLimitOptions): RequestHandler {
  const hits = new Map<string, number[]>();
  return (req, _res, next) => {
    const ip = req.ip ?? 'unknown';
    const id = key ? key(ip, req.body) : ip;
    const now = Date.now();
    const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) tooManyRequests(message);
    recent.push(now);
    hits.set(id, recent);
    next();
  };
}
