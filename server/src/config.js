// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import 'dotenv/config';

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
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'banana_quest',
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
