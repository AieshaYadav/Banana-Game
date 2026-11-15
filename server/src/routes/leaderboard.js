// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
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
    [rows] = await pool.query(
      `SELECT id, display_name, avatar, total_points AS points, best_streak, rounds_won AS wins
       FROM users WHERE total_points > 0
       ORDER BY total_points DESC, rounds_won DESC, id ASC LIMIT ?`,
      [limit]
    );
    if (req.userId) {
      const [[mine]] = await pool.query('SELECT total_points AS points FROM users WHERE id = ?', [req.userId]);
      if (mine.points > 0) {
        const [[r]] = await pool.query('SELECT COUNT(*) + 1 AS `rank` FROM users WHERE total_points > ?', [mine.points]);
        me = { rank: Number(r.rank), points: mine.points };
      }
    }
  } else {
    [rows] = await pool.query(
      `SELECT u.id, u.display_name, u.avatar, SUM(r.points_awarded) AS points,
              u.best_streak, COUNT(*) AS wins
       FROM rounds r JOIN users u ON u.id = r.user_id
       WHERE r.status = 'won' AND r.finished_at >= NOW() - INTERVAL 7 DAY
       GROUP BY u.id ORDER BY points DESC, wins DESC, u.id ASC LIMIT ?`,
      [limit]
    );
    if (req.userId) {
      const [[mine]] = await pool.query(
        `SELECT COALESCE(SUM(points_awarded), 0) AS points FROM rounds
         WHERE user_id = ? AND status = 'won' AND finished_at >= NOW() - INTERVAL 7 DAY`,
        [req.userId]
      );
      const pts = Number(mine.points);
      if (pts > 0) {
        const [[r]] = await pool.query(
          `SELECT COUNT(*) + 1 AS \`rank\` FROM (
             SELECT user_id FROM rounds
             WHERE status = 'won' AND finished_at >= NOW() - INTERVAL 7 DAY
             GROUP BY user_id HAVING SUM(points_awarded) > ?) t`,
          [pts]
        );
        me = { rank: Number(r.rank), points: pts };
      }
    }
  }

  res.json({
    period,
    entries: rows.map((r, i) => ({
      rank: i + 1,
      displayName: r.display_name,
      avatar: r.avatar,
      points: Number(r.points),
      wins: Number(r.wins),
      bestStreak: r.best_streak,
      isYou: req.userId === r.id,
    })),
    me,
  });
}));

export default router;
