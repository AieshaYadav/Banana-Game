// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
import { Router } from 'express';
import { announcementsCol } from '../db.js';
import { asyncHandler } from '../errors.js';

const router = Router();

// Publicly visible active announcements for landing page and signed-in players.
router.get('/', asyncHandler(async (_req, res) => {
  const rows = await announcementsCol()
    .find({ active: true })
    .sort({ createdAt: -1 })
    .limit(5)
    .toArray();

  res.json({
    announcements: rows.map((a) => ({
      id: a._id.toHexString(),
      title: a.title,
      body: a.body,
      level: a.level,
      createdAt: a.createdAt,
    })),
  });
}));

export default router;
