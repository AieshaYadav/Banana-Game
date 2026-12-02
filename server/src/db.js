// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { MongoClient } from 'mongodb';
import { config } from './config.js';

const client = new MongoClient(config.mongo.uri, {
  maxPoolSize: 10,
});

let db;

export async function connectDb() {
  if (db) return db;
  await client.connect();
  db = client.db(config.mongo.dbName);

  // Ensure indexes for uniqueness, concurrency safety, and fast leaderboard queries.
  const users = db.collection('users');
  const rounds = db.collection('rounds');
  const announcements = db.collection('announcements');

  await Promise.all([
    users.createIndex({ username: 1 }, { unique: true }),
    users.createIndex({ email: 1 }, { unique: true }),
    users.createIndex({ totalPoints: -1, roundsWon: -1, _id: 1 }),
    rounds.createIndex({ userId: 1, status: 1 }),
    rounds.createIndex(
      { userId: 1 },
      { unique: true, partialFilterExpression: { status: 'active' } }
    ),
    rounds.createIndex({ status: 1, finishedAt: -1, userId: 1 }),
    announcements.createIndex({ active: 1, createdAt: -1 }),
  ]);

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not connected yet.');
  return db;
}

export const usersCol = () => getDb().collection('users');
export const roundsCol = () => getDb().collection('rounds');
export const announcementsCol = () => getDb().collection('announcements');

export async function closeDb() {
  await client.close();
  db = undefined;
}
