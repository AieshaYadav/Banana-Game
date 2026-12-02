// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { roundsCol, usersCol } from '../db.js';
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
  const user = await usersCol().findOne({ _id: req.userId });
  if (!user) throw new AppError(404, 'User not found.');

  const [higherCount, history] = await Promise.all([
    user.totalPoints > 0 ? usersCol().countDocuments({ totalPoints: { $gt: user.totalPoints } }) : Promise.resolve(0),
    roundsCol()
      .find({ userId: req.userId, status: { $ne: 'active' } })
      .project({ status: 1, pointsAwarded: 1, hintsUsed: 1, attempts: 1, finishedAt: 1 })
      .sort({ finishedAt: -1 })
      .limit(10)
      .toArray(),
  ]);

  res.json({
    user: toOwnUser(user),
    rank: user.totalPoints > 0 ? higherCount + 1 : null,
    history: history.map((h) => ({
      result: h.status,
      points: h.pointsAwarded,
      hintsUsed: h.hintsUsed,
      attempts: h.attempts,
      finishedAt: h.finishedAt,
    })),
  });
}));

router.patch('/', validate(updateSchema), asyncHandler(async (req, res) => {
  const { displayName, bio, avatar } = req.body;
  const updated = await usersCol().findOneAndUpdate(
    { _id: req.userId },
    { $set: { displayName, bio, avatar } },
    { returnDocument: 'after' }
  );
  res.json({ user: toOwnUser(updated) });
}));

router.post('/password', authLimiter, validate(passwordSchema), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await usersCol().findOne({ _id: req.userId }, { projection: { passwordHash: 1 } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'Current password is incorrect.');
  }
  await usersCol().updateOne(
    { _id: req.userId },
    { $set: { passwordHash: await bcrypt.hash(newPassword, 12) } }
  );
  res.json({ ok: true });
}));

export default router;
