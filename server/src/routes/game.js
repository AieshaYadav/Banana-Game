// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { roundsCol, usersCol } from '../db.js';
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

function remainingSecondsOf(round, now = new Date()) {
  const ms = Math.max(0, round.expiresAt.getTime() - now.getTime());
  return Math.ceil(ms / 1000);
}

function fiftyFiftyPair(r) {
  return [r.solution, r.decoy].sort((a, b) => a - b);
}

// What the browser may see about an ACTIVE round. No solution, no decoy.
function view(r, now = new Date()) {
  const fiftyFiftyUsed = Boolean(r.fiftyFiftyUsed);
  return {
    id: r._id,
    image: r.image,
    attempts: r.attempts,
    maxAttempts: MAX_ATTEMPTS,
    hintsUsed: r.hintsUsed,
    hints: buildHints(r.hintsUsed, r.solution, r.decoy),
    fiftyFiftyUsed,
    fiftyFiftyOptions: fiftyFiftyUsed ? fiftyFiftyPair(r) : null,
    basePoints: basePoints(r.hintsUsed, r.attempts, fiftyFiftyUsed),
    remainingSeconds: remainingSecondsOf(r, now),
    totalSeconds: ROUND_SECONDS,
  };
}

function statsFromUser(u) {
  return {
    totalPoints: u.totalPoints,
    currentStreak: u.currentStreak,
    bestStreak: u.bestStreak,
    roundsPlayed: u.roundsPlayed,
    roundsWon: u.roundsWon,
  };
}

async function userStats(userId) {
  const u = await usersCol().findOne(
    { _id: userId },
    { projection: { totalPoints: 1, currentStreak: 1, bestStreak: 1, roundsPlayed: 1, roundsWon: 1 } }
  );
  return statsFromUser(u);
}

async function expireRound(roundId, userId, now) {
  const closed = await roundsCol().findOneAndUpdate(
    { _id: roundId, userId, status: 'active' },
    { $set: { status: 'expired', finishedAt: now } },
    { returnDocument: 'after' }
  );
  if (closed) {
    const updatedUser = await usersCol().findOneAndUpdate(
      { _id: userId },
      { $set: { currentStreak: 0 }, $inc: { roundsPlayed: 1 } },
      { returnDocument: 'after' }
    );
    return { status: 'expired', solution: closed.solution, user: statsFromUser(updatedUser) };
  }
  const existing = await roundsCol().findOne({ _id: roundId, userId });
  return { status: existing.status, solution: existing.solution, user: await userStats(userId) };
}

async function findOwnRound(id, userId) {
  const round = await roundsCol().findOne({ _id: id, userId });
  // 404 (not 403) so nobody can probe which round ids exist
  if (!round) throw new AppError(404, 'Round not found.');
  return round;
}

// Start a new puzzle, or resume the one in progress.
router.post('/rounds', asyncHandler(async (req, res) => {
  const now = new Date();
  const rounds = roundsCol();

  // Close any active round that already ran out of time.
  const stale = await rounds.findOne({ userId: req.userId, status: 'active', expiresAt: { $lte: now } });
  if (stale) {
    await expireRound(stale._id, req.userId, now);
  }

  // Resume live active round if one exists.
  const live = await rounds.findOne({ userId: req.userId, status: 'active', expiresAt: { $gt: now } });
  if (live) return res.json({ round: view(live, now) });

  const puzzle = await fetchPuzzle();
  const startedAt = new Date();
  const doc = {
    _id: randomUUID(),
    userId: req.userId,
    solution: puzzle.solution,
    decoy: pickDecoy(puzzle.solution),
    image: puzzle.image,
    status: 'active',
    attempts: 0,
    hintsUsed: 0,
    fiftyFiftyUsed: false,
    pointsAwarded: 0,
    startedAt,
    expiresAt: new Date(startedAt.getTime() + ROUND_SECONDS * 1000),
    finishedAt: null,
  };

  try {
    await rounds.insertOne(doc);
    return res.json({ round: view(doc, startedAt) });
  } catch (err) {
    // Partial unique index prevents two active rounds for the same user under concurrent requests.
    if (err.code === 11000) {
      const winner = await rounds.findOne({ userId: req.userId, status: 'active' });
      if (winner) return res.json({ round: view(winner, new Date()) });
    }
    throw err;
  }
}));

// Check on a round (used when the countdown reaches zero).
router.get('/rounds/:id', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const now = new Date();
  const r = await findOwnRound(req.params.id, req.userId);
  if (r.status === 'active' && r.expiresAt <= now) {
    return res.json(await expireRound(r._id, req.userId, now));
  }
  if (r.status === 'active') return res.json({ status: 'active', round: view(r, now) });
  res.json({ status: r.status, solution: r.solution });
}));

// Reveal the next hint (strictly in order: 1, 2, 3).
router.post('/rounds/:id/hint', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const now = new Date();
  const r = await findOwnRound(req.params.id, req.userId);
  if (r.status !== 'active') throw new AppError(409, 'This round is already finished.');
  if (r.expiresAt <= now) return res.json(await expireRound(r._id, req.userId, now));
  if (r.hintsUsed >= 3) throw new AppError(409, 'No hints left for this puzzle.');

  const updated = await roundsCol().findOneAndUpdate(
    { _id: r._id, userId: req.userId, status: 'active', expiresAt: { $gt: now }, hintsUsed: { $lt: 3 } },
    { $inc: { hintsUsed: 1 } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const latest = await findOwnRound(req.params.id, req.userId);
    if (latest.status === 'active' && latest.expiresAt <= now) {
      return res.json(await expireRound(latest._id, req.userId, now));
    }
    if (latest.status !== 'active') throw new AppError(409, 'This round is already finished.');
    throw new AppError(409, 'No hints left for this puzzle.');
  }

  res.json({
    status: 'active',
    level: updated.hintsUsed,
    hint: buildHint(updated.hintsUsed, updated.solution, updated.decoy),
    basePoints: basePoints(updated.hintsUsed, updated.attempts, Boolean(updated.fiftyFiftyUsed)),
  });
}));

// Narrow choices down to 2 digits (solution + decoy) once per round.
router.post('/rounds/:id/fifty-fifty', validate(idParams, 'params'), asyncHandler(async (req, res) => {
  const now = new Date();
  const r = await findOwnRound(req.params.id, req.userId);
  if (r.status !== 'active') throw new AppError(409, 'This round is already finished.');
  if (r.expiresAt <= now) return res.json(await expireRound(r._id, req.userId, now));
  if (r.fiftyFiftyUsed) throw new AppError(409, '50-50 has already been used for this puzzle.');

  const updated = await roundsCol().findOneAndUpdate(
    { _id: r._id, userId: req.userId, status: 'active', expiresAt: { $gt: now }, fiftyFiftyUsed: { $ne: true } },
    { $set: { fiftyFiftyUsed: true } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    const latest = await findOwnRound(req.params.id, req.userId);
    if (latest.status === 'active' && latest.expiresAt <= now) {
      return res.json(await expireRound(latest._id, req.userId, now));
    }
    if (latest.status !== 'active') throw new AppError(409, 'This round is already finished.');
    throw new AppError(409, '50-50 has already been used for this puzzle.');
  }

  res.json({
    status: 'active',
    fiftyFiftyUsed: true,
    fiftyFiftyOptions: fiftyFiftyPair(updated),
    basePoints: basePoints(updated.hintsUsed, updated.attempts, true),
  });
}));

// Submit a guess. The server decides if it is right and how many points it is worth.
router.post('/rounds/:id/answer', answerLimiter, validate(idParams, 'params'), validate(answerBody), asyncHandler(async (req, res) => {
  const { digit } = req.body;
  const now = new Date();
  const r = await findOwnRound(req.params.id, req.userId);
  if (r.status !== 'active') throw new AppError(409, 'This round is already finished.');
  if (r.expiresAt <= now) return res.json(await expireRound(r._id, req.userId, now));

  if (digit === r.solution) {
    // Atomically transition active -> won so double-scoring is impossible.
    const prev = await roundsCol().findOneAndUpdate(
      { _id: r._id, userId: req.userId, status: 'active', expiresAt: { $gt: now } },
      [{ $set: { status: 'won', attempts: { $add: ['$attempts', 1] }, finishedAt: now } }],
      { returnDocument: 'before' }
    );
    if (!prev) {
      const latest = await findOwnRound(req.params.id, req.userId);
      if (latest.status === 'active' && latest.expiresAt <= now) {
        return res.json(await expireRound(latest._id, req.userId, now));
      }
      throw new AppError(409, 'This round is already finished.');
    }

    const elapsedSeconds = Math.max(0, (now.getTime() - prev.startedAt.getTime()) / 1000);
    const streaked = await usersCol().findOneAndUpdate(
      { _id: req.userId },
      [
        {
          $set: {
            currentStreak: { $add: ['$currentStreak', 1] },
            bestStreak: { $max: ['$bestStreak', { $add: ['$currentStreak', 1] }] },
            roundsPlayed: { $add: ['$roundsPlayed', 1] },
            roundsWon: { $add: ['$roundsWon', 1] },
          },
        },
      ],
      { returnDocument: 'after' }
    );

    const points = scoreWin({
      hintsUsed: prev.hintsUsed,
      wrongAttempts: prev.attempts,
      fiftyFiftyUsed: Boolean(prev.fiftyFiftyUsed),
      elapsedSeconds,
      newStreak: streaked.currentStreak,
    });

    const finalUser = await usersCol().findOneAndUpdate(
      { _id: req.userId },
      { $inc: { totalPoints: points.total } },
      { returnDocument: 'after' }
    );
    await roundsCol().updateOne({ _id: r._id }, { $set: { pointsAwarded: points.total } });

    return res.json({
      status: 'won',
      solution: prev.solution,
      points,
      user: statsFromUser(finalUser),
    });
  }

  // Wrong answer: atomically increment attempts and transition to 'lost' on the final try.
  const updated = await roundsCol().findOneAndUpdate(
    { _id: r._id, userId: req.userId, status: 'active', expiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
    [
      { $set: { attempts: { $add: ['$attempts', 1] } } },
      {
        $set: {
          status: { $cond: [{ $gte: ['$attempts', MAX_ATTEMPTS] }, 'lost', 'active'] },
          finishedAt: { $cond: [{ $gte: ['$attempts', MAX_ATTEMPTS] }, now, null] },
        },
      },
    ],
    { returnDocument: 'after' }
  );

  if (!updated) {
    const latest = await findOwnRound(req.params.id, req.userId);
    if (latest.status === 'active' && latest.expiresAt <= now) {
      return res.json(await expireRound(latest._id, req.userId, now));
    }
    throw new AppError(409, 'This round is already finished.');
  }

  if (updated.status === 'lost') {
    const updatedUser = await usersCol().findOneAndUpdate(
      { _id: req.userId },
      { $set: { currentStreak: 0 }, $inc: { roundsPlayed: 1 } },
      { returnDocument: 'after' }
    );
    return res.json({ status: 'lost', solution: updated.solution, user: statsFromUser(updatedUser) });
  }

  res.json({
    status: 'wrong',
    attempts: updated.attempts,
    attemptsLeft: MAX_ATTEMPTS - updated.attempts,
    basePoints: basePoints(updated.hintsUsed, updated.attempts, Boolean(updated.fiftyFiftyUsed)),
  });
}));

export default router;
