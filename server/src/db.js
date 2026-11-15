// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z',
  // multipleStatements stays OFF so injected "; DROP TABLE" can never run
});

// All times are stored and compared in UTC, using the database clock.
pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"));

export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
