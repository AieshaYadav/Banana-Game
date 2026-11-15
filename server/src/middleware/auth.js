// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db.js';
import { AppError, asyncHandler } from '../errors.js';

export const COOKIE_NAME = 'bq_token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true, // JavaScript in the browser can never read the token (blocks XSS theft)
  secure: config.cookieSecure, // HTTPS only in production
  sameSite: 'strict', // not sent on cross-site requests (blocks CSRF)
  path: '/',
};

export function issueToken(res, userId) {
  const token = jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d', algorithm: 'HS256' });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });
}

async function readUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    const [rows] = await pool.query('SELECT id FROM users WHERE id = ?', [payload.sub]);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const user = await readUser(req);
  if (!user) throw new AppError(401, 'Please log in to continue.');
  req.userId = user.id;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  req.userId = (await readUser(req))?.id ?? null;
  next();
});
