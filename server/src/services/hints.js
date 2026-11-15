// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { randomInt } from 'node:crypto';

// Pick a wrong digit that is consistent with hints 1 and 2
// (same parity, same half), so hint 3 never contradicts the earlier ones.
export function pickDecoy(solution) {
  const parity = solution % 2;
  const low = solution < 5;
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
    (d) => d !== solution && d % 2 === parity && (d < 5) === low
  );
  return pool[randomInt(pool.length)];
}

export function buildHint(level, solution, decoy) {
  if (level === 1) return `The missing digit is ${solution % 2 === 0 ? 'even' : 'odd'}.`;
  if (level === 2) return `It sits ${solution < 5 ? 'between 0 and 4' : 'between 5 and 9'}.`;
  const [a, b] = [solution, decoy].sort((x, y) => x - y);
  return `It is either ${a} or ${b}.`;
}

export function buildHints(upTo, solution, decoy) {
  return Array.from({ length: upTo }, (_, i) => buildHint(i + 1, solution, decoy));
}
