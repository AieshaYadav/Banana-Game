// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
// One-command automated test runner: runs unit tests, then boots an isolated mock Banana API
// and Express server against a temporary MongoDB database to execute all 45 E2E checks.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';

const TEST_PORT = process.env.TEST_PORT || '4011';
const MOCK_PORT = process.env.MOCK_PORT || '5056';
const TEST_DB = process.env.TEST_DB_NAME || 'banana_quest_test';
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';

function run(cmd, args, env) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { env, stdio: 'inherit' });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

console.log('=== 1/2 Running unit tests ===');
const unitCode = await run('node', ['--test', 'test/unit.mjs'], process.env);
if (unitCode !== 0) process.exit(unitCode);

console.log('\n=== 2/2 Running end-to-end integration & security suite ===');
const client = new MongoClient(MONGO_URI);
await client.connect();
await client.db(TEST_DB).dropDatabase();

const env = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: TEST_PORT,
  MOCK_PORT,
  JWT_SECRET: process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : crypto.randomBytes(48).toString('hex'),
  MONGODB_URI: MONGO_URI,
  DB_NAME: TEST_DB,
  API_URL: `http://127.0.0.1:${TEST_PORT}/api`,
  MOCK_URL: `http://127.0.0.1:${MOCK_PORT}`,
  BANANA_API_URLS: `http://127.0.0.1:${MOCK_PORT}/api.php`,
  BANANA_IMAGE_HOSTS: '127.0.0.1',
};

const mock = spawn('node', ['test/mock-banana.mjs'], { env, stdio: 'inherit' });
const api = spawn('node', ['src/index.js'], { env, stdio: 'inherit' });

try {
  let healthy = false;
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${TEST_PORT}/api/health`);
      if (res.ok) { healthy = true; break; }
    } catch { /* wait for startup */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!healthy) {
    console.error('Test API server failed to become healthy in time.');
    process.exitCode = 1;
  } else {
    const e2eCode = await run('node', ['test/e2e.mjs'], env);
    if (e2eCode !== 0) {
      process.exitCode = e2eCode;
    } else {
      console.log('\n=== 3/3 Running admin RBAC & dashboard suite ===');
      const adminPass = 'admin pass 42';
      await client.db(TEST_DB).collection('users').insertOne({
        username: 'boss',
        email: 'boss@example.com',
        passwordHash: await bcrypt.hash(adminPass, 10),
        displayName: 'Admin Boss',
        avatar: 'sun',
        bio: 'Moderator',
        role: 'admin',
        disabled: false,
        totalPoints: 0,
        currentStreak: 0,
        bestStreak: 0,
        roundsPlayed: 0,
        roundsWon: 0,
        createdAt: new Date(),
      });
      const adminCode = await run('node', ['test/admin-e2e.mjs'], {
        ...env,
        TEST_ADMIN_USER: 'boss',
        TEST_ADMIN_PASS: adminPass,
      });
      process.exitCode = adminCode;
    }
  }
} finally {
  api.kill();
  mock.kill();
  await client.db(TEST_DB).dropDatabase().catch(() => {});
  await client.close().catch(() => {});
}
