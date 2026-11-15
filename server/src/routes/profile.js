// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db.js';
import { AVATARS } from '../constants.js';
import { AppError, asyncHandler } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { toOwnUser } from '../services/users.js';

const router = Router();
router.use(requireAuth);

const noMarkup = /^[^\u0000-\u001F\u007F<>]*$/;
const updateSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name needs at least 2 characters.').max(30).regex(noMarkup, 'Display name contains characters that are not allowed.'),
  bio: z.string().trim().max(160, 'Bio can be at most 160 characters.').regex(noMarkup, 'Bio contains characters that are not allowed.'),
  avatar: z.enum(AVATARS),
});
const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(72),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(72),
});

router.get('/', asyncHandler(async (req, res) => {
  const [[row]] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
  const [[rank]] = await pool.query('SELECT COUNT(*) + 1 AS `rank` FROM users WHERE total_points > ?', [row.total_points]);
  const [history] = await pool.query(
    `SELECT status, points_awarded, hints_used, attempts, finished_at FROM rounds
     WHERE user_id = ? AND status <> 'active' ORDER BY finished_at DESC LIMIT 10`,
    [req.userId]
  );
  res.json({
    user: toOwnUser(row),
    rank: row.total_points > 0 ? Number(rank.rank) : null,
    history: history.map((h) => ({
      result: h.status,
      points: h.points_awarded,
      hintsUsed: h.hints_used,
      attempts: h.attempts,
      finishedAt: h.finished_at,
    })),
  });
}));

router.patch('/', validate(updateSchema), asyncHandler(async (req, res) => {
  const { displayName, bio, avatar } = req.body;
  await pool.query('UPDATE users SET display_name = ?, bio = ?, avatar = ? WHERE id = ?', [displayName, bio, avatar, req.userId]);
  const [[row]] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
  res.json({ user: toOwnUser(row) });
}));

router.post('/password', authLimiter, validate(passwordSchema), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.userId]);
  if (!(await bcrypt.compare(currentPassword, row.password_hash))) {
    throw new AppError(400, 'Current password is incorrect.');
  }
  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(newPassword, 12), req.userId]);
  res.json({ ok: true });
}));

export default router;
