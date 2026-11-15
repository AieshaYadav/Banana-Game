// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db.js';
import { AppError, asyncHandler } from '../errors.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/security.js';
import { COOKIE_NAME, cookieOptions, issueToken, optionalAuth } from '../middleware/auth.js';
import { toOwnUser } from '../services/users.js';

const router = Router();
const COST = 12;
// Used when the account does not exist, so response time does not reveal which usernames are real.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', COST);

const registerSchema = z.object({
  username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Username must be 3-20 letters, numbers or underscores.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(255),
  // bcrypt only reads the first 72 bytes, so cap there
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password is too long (max 72).'),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username or email.').max(255),
  password: z.string().min(1, 'Enter your password.').max(72),
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  const hash = await bcrypt.hash(password, COST);
  let id;
  try {
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)',
      [username, email, hash, username]
    );
    id = result.insertId;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError(409, 'That username or email is already taken.');
    throw err;
  }
  const [[row]] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
  issueToken(res, id);
  res.status(201).json({ user: toOwnUser(row) });
}));

router.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const [rows] = await pool.query('SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1', [identifier, identifier]);
  const row = rows[0];
  const ok = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  // Same message for "no such user" and "wrong password"
  if (!row || !ok) throw new AppError(401, 'Incorrect username/email or password.');
  issueToken(res, row.id);
  res.json({ user: toOwnUser(row) });
}));

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ ok: true });
});

router.get('/me', optionalAuth, asyncHandler(async (req, res) => {
  if (!req.userId) return res.json({ user: null });
  const [[row]] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
  res.json({ user: toOwnUser(row) });
}));

export default router;
