// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { withTransaction } from '../db.js';
import { AppError, asyncHandler } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { answerLimiter } from '../middleware/security.js';
import { validate } from '../middleware/validate.js';
import { fetchPuzzle } from '../services/banana.js';
import { buildHint, buildHints, pickDecoy } from '../services/hints.js';
import { MAX_ATTEMPTS, ROUND_SECONDS, basePoints, scoreWin } from '../services/scoring.js';

const router = Router();
router.use(requireAuth); // you must be logged in to play

const idParams = z.object({ id: z.string().uuid() });
const answerBody = z.object({ digit: z.number().int().min(0).max(9) });

// The database clock is the single source of truth for time.
const ROUND_SELECT = `
  SELECT *,
    TIMESTAMPDIFF(MICROSECOND, started_at, NOW(3)) / 1000000 AS elapsed,
    GREATEST(0, TIMESTAMPDIFF(MICROSECOND, NOW(3), expires_at) / 1000000) AS remaining
  FROM rounds`;

// What the browser may see about an ACTIVE round. No solution, no decoy.
function view(r) {
  return {
    id: r.id,
    image: r.image,
    attempts: r.attempts,
    maxAttempts: MAX_ATTEMPTS,
    hintsUsed: r.hints_used,
    hints: buildHints(r.hints_used, r.solution, r.decoy),
    basePoints: basePoints(r.hints_used, r.attempts),
    remainingSeconds: Math.ceil(Number(r.remaining)),
    totalSeconds: ROUND_SECONDS,
  };
}

async function userStats(conn, userId) {
  const [[u]] = await conn.query(
    'SELECT total_points, current_streak, best_streak, rounds_played, rounds_won FROM users WHERE id = ?',
    [userId]
  );
  return {
    totalPoints: u.total_points,
    currentStreak: u.current_streak,
    bestStreak: u.best_streak,
    roundsPlayed: u.rounds_played,
    roundsWon: u.rounds_won,
  };
}

async function closeAsExpired(conn, r) {
  await conn.query("UPDATE rounds SET status = 'expired', finished_at = NOW(3) WHERE id = ?", [r.id]);
  await conn.query('UPDATE users SET current_streak = 0, rounds_played = rounds_played + 1 WHERE id = ?', [r.user_id]);
}

async function lockRound(conn, id, userId) {
  const [rows] = await conn.query(`${ROUND_SELECT} WHERE id = ? AND user_id = ? FOR UPDATE`, [id, userId]);
  // 404 (not 403) so nobody can probe which round ids exist
  if (!rows[0]) throw new AppError(404, 'Round not found.');
  return rows[0];
}

// Start a new puzzle, or resume the one in progress.
router.post('/rounds', asyncHandler(async (req, res) => {
  const round = await withTransaction(async (conn) => {
    // Per-user lock: two quick requests cannot create two puzzles.
    await conn.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.userId]);
    const [rows] = await conn.query(`${ROUND_SELECT} WHERE user_id = ? AND status = 'active'`, [req.userId]);
    let live = null;
    for (const r of rows) {
      if (!live && Number(r.remaining) > 0) live = r;
      else await closeAsExpired(conn, r);
    }
    if (live) return live;

    const puzzle = await fetchPuzzle();
    const id = randomUUID();
    await conn.query(
      `INSERT INTO rounds (id, user_id, solution, decoy, image, started_at, expires_at)
       VALUES (?, ?, ?, ?, ?, NOW(3), DATE_ADD(NOW(3), INTERVAL ? SECOND))`,
      [id, req.userId, puzzle.solution, pickDecoy(puzzle.solution), puzzle.image, ROUND_SECONDS]
    );
    const [[fresh]] = await conn.query(`${ROUND_SELECT} WHERE id = ?`, [id]);
    return fresh;
  });
  res.json({ round: view(round) });
}));

// Check on a round (used when the countdown reaches zero).
router.get('/rounds/:id', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const out = await withTransaction(async (conn) => {
    const r = await lockRound(conn, req.params.id, req.userId);
    if (r.status === 'active' && Number(r.remaining) <= 0) {
      await closeAsExpired(conn, r);
      return { status: 'expired', solution: r.solution, user: await userStats(conn, req.userId) };
    }
    if (r.status === 'active') return { status: 'active', round: view(r) };
    return { status: r.status, solution: r.solution };
  });
  res.json(out);
}));

// Reveal the next hint (strictly in order: 1, 2, 3).
router.post('/rounds/:id/hint', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const out = await withTransaction(async (conn) => {
    const r = await lockRound(conn, req.params.id, req.userId);
    if (r.status !== 'active') throw new AppError(409, 'This round is already finished.');
    if (Number(r.remaining) <= 0) {
      await closeAsExpired(conn, r);
      return { status: 'expired', solution: r.solution, user: await userStats(conn, req.userId) };
    }
    if (r.hints_used >= 3) throw new AppError(409, 'No hints left for this puzzle.');
    const level = r.hints_used + 1;
    await conn.query('UPDATE rounds SET hints_used = ? WHERE id = ?', [level, r.id]);
    return {
      status: 'active',
      level,
      hint: buildHint(level, r.solution, r.decoy),
      basePoints: basePoints(level, r.attempts),
    };
  });
  res.json(out);
}));

// Submit a guess. The server decides if it is right and how many points it is worth.
router.post('/rounds/:id/answer', answerLimiter, validate(idParams, 'params'), validate(answerBody), asyncHandler(async (req, res) => {
  const { digit } = req.body;
  const out = await withTransaction(async (conn) => {
    const r = await lockRound(conn, req.params.id, req.userId);
    if (r.status !== 'active') throw new AppError(409, 'This round is already finished.');

    if (Number(r.remaining) <= 0) {
      await closeAsExpired(conn, r);
      return { status: 'expired', solution: r.solution, user: await userStats(conn, req.userId) };
    }

    const attempts = r.attempts + 1;

    if (digit === r.solution) {
      const [[u]] = await conn.query('SELECT current_streak FROM users WHERE id = ? FOR UPDATE', [req.userId]);
      const newStreak = u.current_streak + 1;
      const points = scoreWin({
        hintsUsed: r.hints_used,
        wrongAttempts: r.attempts,
        elapsedSeconds: Number(r.elapsed),
        newStreak,
      });
      await conn.query(
        "UPDATE rounds SET status = 'won', attempts = ?, points_awarded = ?, finished_at = NOW(3) WHERE id = ?",
        [attempts, points.total, r.id]
      );
      await conn.query(
        `UPDATE users SET total_points = total_points + ?, current_streak = ?,
           best_streak = GREATEST(best_streak, ?), rounds_played = rounds_played + 1,
           rounds_won = rounds_won + 1 WHERE id = ?`,
        [points.total, newStreak, newStreak, req.userId]
      );
      return { status: 'won', solution: r.solution, points, user: await userStats(conn, req.userId) };
    }

    if (attempts >= MAX_ATTEMPTS) {
      await conn.query(
        "UPDATE rounds SET status = 'lost', attempts = ?, finished_at = NOW(3) WHERE id = ?",
        [attempts, r.id]
      );
      await conn.query('UPDATE users SET current_streak = 0, rounds_played = rounds_played + 1 WHERE id = ?', [req.userId]);
      return { status: 'lost', solution: r.solution, user: await userStats(conn, req.userId) };
    }

    await conn.query('UPDATE rounds SET attempts = ? WHERE id = ?', [attempts, r.id]);
    return {
      status: 'wrong',
      attempts,
      attemptsLeft: MAX_ATTEMPTS - attempts,
      basePoints: basePoints(r.hints_used, attempts),
    };
  });
  res.json(out);
}));

export default router;
