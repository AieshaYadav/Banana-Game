// Code generated with AI assistance (Claude, Anthropic / Gemini), declared per the CIS046-3 brief.
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { config } from '../config.js';
import { usersCol } from '../db.js';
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
  const token = jwt.sign({ sub: userId.toHexString() }, config.jwtSecret, { expiresIn: '7d', algorithm: 'HS256' });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS });
}

async function readUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || !ObjectId.isValid(payload.sub)) return null;
    const user = await usersCol().findOne(
      { _id: new ObjectId(payload.sub) },
      { projection: { _id: 1, role: 1, disabled: 1 } }
    );
    return user ?? null;
  } catch {
    return null;
  }
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const user = await readUser(req);
  if (!user) throw new AppError(401, 'Please log in to continue.');
  if (user.disabled) throw new AppError(403, 'Your account has been suspended.');
  req.userId = user._id;
  req.userRole = user.role ?? 'player';
  next();
});

export const requireAdmin = (req, _res, next) => {
  if (req.userRole !== 'admin') return next(new AppError(403, 'Admin access required.'));
  next();
};

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const user = await readUser(req);
  req.userId = user && !user.disabled ? user._id : null;
  req.userRole = user && !user.disabled ? (user.role ?? 'player') : null;
  next();
});
