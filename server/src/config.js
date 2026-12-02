// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(serverDir, '.env');
const examplePath = path.join(serverDir, '.env.example');

// In development, bootstrap a local .env from .env.example on first launch so fresh clones/ZIPs run smoothly.
if (process.env.NODE_ENV !== 'production' && !fs.existsSync(envPath) && fs.existsSync(examplePath)) {
  const secret = crypto.randomBytes(48).toString('hex');
  const template = fs.readFileSync(examplePath, 'utf8').replace('JWT_SECRET=', `JWT_SECRET=${secret}`);
  fs.writeFileSync(envPath, template);
}

dotenv.config({ path: envPath });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters long');

const list = (value, fallback) =>
  (value || fallback).split(',').map((s) => s.trim()).filter(Boolean);

export const config = {
  isProd: process.env.NODE_ENV === 'production',
  // Cookie 'Secure' flag: on in production (HTTPS). Set COOKIE_SECURE=false only to demo over plain http://localhost.
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret,
  mongo: {
    uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
    dbName: process.env.DB_NAME || 'banana_quest',
  },
  banana: {
    apiUrls: list(
      process.env.BANANA_API_URLS,
      'https://marcconrad.com/uob/banana/api.php,http://marcconrad.com/uob/banana/api.php'
    ),
    imageHosts: list(
      process.env.BANANA_IMAGE_HOSTS,
      'marcconrad.com,www.marcconrad.com,sanfoh.com,www.sanfoh.com'
    ),
  },
};
