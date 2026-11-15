// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import rateLimit from 'express-rate-limit';
import { AppError } from '../errors.js';

const limiter = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => next(new AppError(429, message)),
  });

export const globalLimiter = limiter(15 * 60_000, 600, 'Too many requests. Please slow down.');
export const authLimiter = limiter(15 * 60_000, 20, 'Too many login attempts. Try again in a few minutes.');
export const answerLimiter = limiter(60_000, 40, 'Too many guesses. Take a breath and try again.');

// Extra CSRF layer on top of SameSite=Strict cookies: browsers will not let
// another website add this custom header without our permission (CORS).
export function requireCustomHeader(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'banana-quest') return next(new AppError(403, 'Request blocked.'));
  next();
}
