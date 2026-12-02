// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import { z } from 'zod';
import { roundsCol, usersCol } from '../db.js';
import { asyncHandler } from '../errors.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const querySchema = z.object({
  period: z.enum(['all', 'week']).default('all'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

// Public data only: display name, avatar, points. No email, no username, no ids.
router.get('/', optionalAuth, validate(querySchema, 'query'), asyncHandler(async (req, res) => {
  const { period, limit } = req.query;
  let rows;
  let me = null;

  if (period === 'all') {
    rows = await usersCol()
      .find({ totalPoints: { $gt: 0 }, disabled: { $ne: true } })
      .project({ displayName: 1, avatar: 1, totalPoints: 1, bestStreak: 1, roundsWon: 1 })
      .sort({ totalPoints: -1, roundsWon: -1, _id: 1 })
      .limit(limit)
      .toArray();

    rows = rows.map((u) => ({
      _id: u._id,
      displayName: u.displayName,
      avatar: u.avatar,
      points: u.totalPoints,
      wins: u.roundsWon,
      bestStreak: u.bestStreak,
    }));

    if (req.userId) {
      const mine = await usersCol().findOne({ _id: req.userId }, { projection: { totalPoints: 1 } });
      if (mine && mine.totalPoints > 0) {
        const higher = await usersCol().countDocuments({ totalPoints: { $gt: mine.totalPoints } });
        me = { rank: higher + 1, points: mine.totalPoints };
      }
    }
  } else {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    rows = await roundsCol().aggregate([
      { $match: { status: 'won', finishedAt: { $gte: weekAgo } } },
      { $group: { _id: '$userId', points: { $sum: '$pointsAwarded' }, wins: { $sum: 1 } } },
      { $sort: { points: -1, wins: -1, _id: 1 } },
      { $limit: limit },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $match: { 'user.disabled': { $ne: true } } },
      {
        $project: {
          _id: '$user._id',
          displayName: '$user.displayName',
          avatar: '$user.avatar',
          bestStreak: '$user.bestStreak',
          points: 1,
          wins: 1,
        },
      },
    ]).toArray();

    if (req.userId) {
      const [mine] = await roundsCol().aggregate([
        { $match: { userId: req.userId, status: 'won', finishedAt: { $gte: weekAgo } } },
        { $group: { _id: null, points: { $sum: '$pointsAwarded' } } },
      ]).toArray();
      const pts = Number(mine?.points ?? 0);
      if (pts > 0) {
        const [higher] = await roundsCol().aggregate([
          { $match: { status: 'won', finishedAt: { $gte: weekAgo } } },
          { $group: { _id: '$userId', points: { $sum: '$pointsAwarded' } } },
          { $match: { points: { $gt: pts } } },
          { $count: 'count' },
        ]).toArray();
        me = { rank: (higher?.count ?? 0) + 1, points: pts };
      }
    }
  }

  res.json({
    period,
    entries: rows.map((r, i) => ({
      rank: i + 1,
      displayName: r.displayName,
      avatar: r.avatar,
      points: Number(r.points),
      wins: Number(r.wins),
      bestStreak: r.bestStreak,
      isYou: Boolean(req.userId && r._id.equals(req.userId)),
    })),
    me,
  });
}));

export default router;
