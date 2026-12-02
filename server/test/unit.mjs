// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHint, buildHints, pickDecoy } from '../src/services/hints.js';
import { basePoints, scoreWin, speedBonus, streakBonus } from '../src/services/scoring.js';
import { toAdminUser, toOwnUser } from '../src/services/users.js';

test('basePoints deducts hints, 50-50, and wrong attempts with a floor of 10', () => {
  assert.equal(basePoints(0, 0), 100);
  assert.equal(basePoints(1, 0), 85);
  assert.equal(basePoints(0, 0, true), 75);
  assert.equal(basePoints(1, 1, true), 50);
  assert.equal(basePoints(3, 1), 45);
  assert.equal(basePoints(3, 5, true), 10);
});

test('speedBonus awards +25 within 10s, 0 at 40s+, and interpolates in between', () => {
  assert.equal(speedBonus(0), 25);
  assert.equal(speedBonus(10), 25);
  assert.equal(speedBonus(25), 13);
  assert.equal(speedBonus(40), 0);
  assert.equal(speedBonus(80), 0);
});

test('streakBonus awards +5 per consecutive prior win capped at +25', () => {
  assert.equal(streakBonus(1), 0);
  assert.equal(streakBonus(2), 5);
  assert.equal(streakBonus(6), 25);
  assert.equal(streakBonus(12), 25);
});

test('scoreWin totals base, speed, and streak bonuses', () => {
  const out = scoreWin({ hintsUsed: 1, wrongAttempts: 1, elapsedSeconds: 5, newStreak: 3 });
  assert.deepEqual(out, { base: 75, speed: 25, streak: 10, total: 110 });
});

test('pickDecoy always matches parity and half for every digit 0-9', () => {
  for (let sol = 0; sol <= 9; sol += 1) {
    for (let i = 0; i < 15; i += 1) {
      const decoy = pickDecoy(sol);
      assert.notEqual(decoy, sol);
      assert.equal(decoy % 2, sol % 2);
      assert.equal(decoy < 5, sol < 5);
    }
  }
});

test('buildHint and buildHints format levels 1-3 in order', () => {
  assert.equal(buildHint(1, 4, 2), 'The missing digit is even.');
  assert.equal(buildHint(2, 4, 2), 'It sits between 0 and 4.');
  assert.equal(buildHint(3, 4, 2), 'It is either 2 or 4.');
  assert.deepEqual(buildHints(2, 7, 9), [
    'The missing digit is odd.',
    'It sits between 5 and 9.',
  ]);
});

test('toOwnUser strips sensitive internal fields like passwordHash and _id', () => {
  const created = new Date('2026-12-01T00:00:00Z');
  const dto = toOwnUser({
    _id: 'secret-object-id',
    passwordHash: '$2a$12$secret',
    username: 'aiesha',
    email: 'aiesha@example.com',
    displayName: 'Aiesha',
    avatar: 'banana',
    bio: 'hi',
    totalPoints: 120,
    currentStreak: 2,
    bestStreak: 4,
    roundsPlayed: 5,
    roundsWon: 4,
    createdAt: created,
  });
  assert.equal('passwordHash' in dto, false);
  assert.equal('_id' in dto, false);
  assert.equal(dto.username, 'aiesha');
  assert.equal(dto.role, 'player');
  assert.equal(dto.totalPoints, 120);
  assert.equal(dto.createdAt, created);
});

test('toAdminUser includes id, role, disabled and strips passwordHash', () => {
  const adminDto = toAdminUser({
    _id: { toHexString: () => '507f1f77bcf86cd799439011' },
    passwordHash: '$2a$12$secret',
    username: 'mod',
    email: 'mod@example.com',
    displayName: 'Moderator',
    avatar: 'sun',
    bio: '',
    role: 'admin',
    disabled: true,
    totalPoints: 0,
    currentStreak: 0,
    bestStreak: 0,
    roundsPlayed: 0,
    roundsWon: 0,
    createdAt: new Date('2026-12-01T00:00:00Z'),
  });
  assert.equal('passwordHash' in adminDto, false);
  assert.equal(adminDto.id, '507f1f77bcf86cd799439011');
  assert.equal(adminDto.role, 'admin');
  assert.equal(adminDto.disabled, true);
});
