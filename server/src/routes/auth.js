// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { usersCol } from '../db.js';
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
  portal: z.enum(['player', 'admin']).optional(),
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, COST);
  const doc = {
    username,
    email,
    passwordHash,
    displayName: username,
    avatar: 'banana',
    bio: '',
    role: 'player',
    disabled: false,
    totalPoints: 0,
    currentStreak: 0,
    bestStreak: 0,
    roundsPlayed: 0,
    roundsWon: 0,
    createdAt: new Date(),
  };
  try {
    const result = await usersCol().insertOne(doc);
    doc._id = result.insertedId;
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'That username or email is already taken.');
    throw err;
  }
  issueToken(res, doc._id);
  res.status(201).json({ user: toOwnUser(doc) });
}));

router.post('/login', authLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const { identifier, password, portal } = req.body;
  const user = await usersCol().findOne({
    $or: [{ username: identifier }, { email: identifier.toLowerCase() }],
  });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  // Same message for "no such user" and "wrong password"
  if (!user || !ok) throw new AppError(401, 'Incorrect username/email or password.');
  if (user.disabled) throw new AppError(403, 'Your account has been suspended.');
  if (portal === 'admin' && user.role !== 'admin') {
    throw new AppError(403, 'Admin privileges are required to sign in through the Admin portal.');
  }
  issueToken(res, user._id);
  res.json({ user: toOwnUser(user) });
}));

router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ ok: true });
});

router.get('/me', optionalAuth, asyncHandler(async (req, res) => {
  if (!req.userId) return res.json({ user: null });
  const user = await usersCol().findOne({ _id: req.userId });
  res.json({ user: user ? toOwnUser(user) : null });
}));

export default router;
