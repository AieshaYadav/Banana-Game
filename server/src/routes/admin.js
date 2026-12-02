// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { z } from 'zod';
import { announcementsCol, roundsCol, usersCol } from '../db.js';
import { AppError, asyncHandler } from '../errors.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { toAdminUser } from '../services/users.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const noMarkup = /^[^\u0000-\u001F\u007F<>]*$/;

const usersQuerySchema = z.object({
  search: z.string().trim().max(60).default(''),
  role: z.enum(['all', 'player', 'admin']).default('all'),
  status: z.enum(['all', 'active', 'suspended']).default('all'),
  sort: z.enum(['newest', 'points', 'wins', 'username']).default('newest'),
});

const patchUserSchema = z.object({
  role: z.enum(['player', 'admin']).optional(),
  disabled: z.boolean().optional(),
  displayName: z.string().trim().min(2).max(30).regex(noMarkup, 'Display name contains disallowed characters.').optional(),
  bio: z.string().trim().max(160).regex(noMarkup, 'Bio contains disallowed characters.').optional(),
}).refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update.' });

const announcementSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(80).regex(noMarkup, 'Title contains disallowed characters.'),
  body: z.string().trim().min(5, 'Message must be at least 5 characters.').max(280).regex(noMarkup, 'Message contains disallowed characters.'),
  level: z.enum(['info', 'event', 'warning']).default('info'),
  active: z.boolean().default(true),
});

const patchAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(80).regex(noMarkup, 'Title contains disallowed characters.').optional(),
  body: z.string().trim().min(5).max(280).regex(noMarkup, 'Message contains disallowed characters.').optional(),
  level: z.enum(['info', 'event', 'warning']).optional(),
  active: z.boolean().optional(),
}).refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update.' });

function parseObjectId(raw) {
  if (!ObjectId.isValid(raw)) throw new AppError(400, 'Invalid record id.');
  return new ObjectId(raw);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toAnnouncement(doc) {
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    body: doc.body,
    level: doc.level,
    active: Boolean(doc.active),
    createdAt: doc.createdAt,
  };
}

// Platform KPI summary + recent player activity (never reveals active round solutions).
router.get('/overview', asyncHandler(async (_req, res) => {
  const users = usersCol();
  const rounds = roundsCol();
  const announcements = announcementsCol();
  const now = new Date();

  const [
    totalUsers,
    suspendedUsers,
    adminUsers,
    totalRounds,
    activeRounds,
    wonRounds,
    activeAnnouncements,
    pointsAgg,
    recentRounds,
  ] = await Promise.all([
    users.countDocuments(),
    users.countDocuments({ disabled: true }),
    users.countDocuments({ role: 'admin' }),
    rounds.countDocuments(),
    rounds.countDocuments({ status: 'active', expiresAt: { $gt: now } }),
    rounds.countDocuments({ status: 'won' }),
    announcements.countDocuments({ active: true }),
    users.aggregate([{ $group: { _id: null, total: { $sum: '$totalPoints' } } }]).toArray(),
    rounds.aggregate([
      { $sort: { startedAt: -1 } },
      { $limit: 15 },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          status: 1,
          attempts: 1,
          hintsUsed: 1,
          pointsAwarded: 1,
          startedAt: 1,
          finishedAt: 1,
          displayName: { $ifNull: ['$user.displayName', 'Deleted user'] },
          username: { $ifNull: ['$user.username', 'deleted'] },
        },
      },
    ]).toArray(),
  ]);

  const finishedRounds = await rounds.countDocuments({ status: { $ne: 'active' } });
  const winRate = finishedRounds > 0 ? Math.round((wonRounds / finishedRounds) * 100) : 0;

  res.json({
    stats: {
      totalUsers,
      activeUsers: totalUsers - suspendedUsers,
      suspendedUsers,
      adminUsers,
      totalRounds,
      activeRounds,
      wonRounds,
      winRate,
      totalPointsAwarded: pointsAgg[0]?.total ?? 0,
      activeAnnouncements,
    },
    activity: recentRounds.map((r) => ({
      id: r._id,
      displayName: r.displayName,
      username: r.username,
      status: r.status,
      attempts: r.attempts,
      hintsUsed: r.hintsUsed,
      pointsAwarded: r.pointsAwarded,
      startedAt: r.startedAt,
      finishedAt: r.finishedAt,
    })),
  });
}));

// List, search, filter, and sort user accounts.
router.get('/users', validate(usersQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const { search, role, status, sort } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ username: rx }, { email: rx }, { displayName: rx }];
  }
  if (role === 'admin') filter.role = 'admin';
  else if (role === 'player') filter.role = { $ne: 'admin' };

  if (status === 'suspended') filter.disabled = true;
  else if (status === 'active') filter.disabled = { $ne: true };

  const sortMap = {
    newest: { createdAt: -1 },
    points: { totalPoints: -1, roundsWon: -1 },
    wins: { roundsWon: -1, totalPoints: -1 },
    username: { username: 1 },
  };

  const rows = await usersCol()
    .find(filter)
    .sort(sortMap[sort])
    .limit(100)
    .toArray();

  res.json({ users: rows.map(toAdminUser) });
}));

// Manage user role, suspension status, or display profile.
router.patch('/users/:id', validate(patchUserSchema), asyncHandler(async (req, res) => {
  const targetId = parseObjectId(req.params.id);
  const isSelf = targetId.equals(req.userId);
  if (isSelf && (req.body.role === 'player' || req.body.disabled === true)) {
    throw new AppError(400, 'You cannot demote or suspend your own admin account.');
  }

  const updated = await usersCol().findOneAndUpdate(
    { _id: targetId },
    { $set: req.body },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(404, 'User not found.');
  res.json({ user: toAdminUser(updated) });
}));

// Delete a user account and their rounds (self-deletion blocked).
router.delete('/users/:id', asyncHandler(async (req, res) => {
  const targetId = parseObjectId(req.params.id);
  if (targetId.equals(req.userId)) {
    throw new AppError(400, 'You cannot delete your own admin account.');
  }
  const deleted = await usersCol().findOneAndDelete({ _id: targetId });
  if (!deleted) throw new AppError(404, 'User not found.');
  await roundsCol().deleteMany({ userId: targetId });
  res.json({ ok: true });
}));

// Manage system announcements.
router.get('/announcements', asyncHandler(async (_req, res) => {
  const rows = await announcementsCol().find().sort({ createdAt: -1 }).limit(50).toArray();
  res.json({ announcements: rows.map(toAnnouncement) });
}));

router.post('/announcements', validate(announcementSchema), asyncHandler(async (req, res) => {
  const doc = {
    ...req.body,
    createdBy: req.userId,
    createdAt: new Date(),
  };
  const result = await announcementsCol().insertOne(doc);
  doc._id = result.insertedId;
  res.status(201).json({ announcement: toAnnouncement(doc) });
}));

router.patch('/announcements/:id', validate(patchAnnouncementSchema), asyncHandler(async (req, res) => {
  const id = parseObjectId(req.params.id);
  const updated = await announcementsCol().findOneAndUpdate(
    { _id: id },
    { $set: req.body },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(404, 'Announcement not found.');
  res.json({ announcement: toAnnouncement(updated) });
}));

router.delete('/announcements/:id', asyncHandler(async (req, res) => {
  const id = parseObjectId(req.params.id);
  const deleted = await announcementsCol().findOneAndDelete({ _id: id });
  if (!deleted) throw new AppError(404, 'Announcement not found.');
  res.json({ ok: true });
}));

export default router;
