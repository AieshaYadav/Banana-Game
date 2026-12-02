// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// All scoring happens on the SERVER so players cannot award themselves points.
export const MAX_ATTEMPTS = 3;
export const ROUND_SECONDS = 90;

const BASE_POINTS = 100;
const HINT_COST = 15;
const FIFTY_FIFTY_COST = 25;
const WRONG_COST = 10;
const FLOOR = 10;

export function basePoints(hintsUsed, wrongAttempts, fiftyFiftyUsed = false) {
  const deduction = HINT_COST * hintsUsed + WRONG_COST * wrongAttempts + (fiftyFiftyUsed ? FIFTY_FIFTY_COST : 0);
  return Math.max(FLOOR, BASE_POINTS - deduction);
}

// +25 if solved within 10s, fading to 0 at 40s.
export function speedBonus(elapsedSeconds) {
  if (elapsedSeconds <= 10) return 25;
  if (elapsedSeconds >= 40) return 0;
  return Math.round((25 * (40 - elapsedSeconds)) / 30);
}

// +5 per previous win in a row, capped at +25.
export function streakBonus(newStreak) {
  return Math.min(25, 5 * Math.max(0, newStreak - 1));
}

export function scoreWin({ hintsUsed, wrongAttempts, fiftyFiftyUsed = false, elapsedSeconds, newStreak }) {
  const base = basePoints(hintsUsed, wrongAttempts, fiftyFiftyUsed);
  const speed = speedBonus(elapsedSeconds);
  const streak = streakBonus(newStreak);
  return { base, speed, streak, total: base + speed + streak };
}
