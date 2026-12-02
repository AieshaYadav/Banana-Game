// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// THIRD-PARTY SOFTWARE USED (referenced as required by the CIS046-3 brief):
//   Banana API by Marc Conrad (https://marcconrad.com/uob/banana/doc.php) - puzzle images + solutions
//   express, cors, cookie-parser, helmet, express-rate-limit, zod, dotenv, cross-env (npm, MIT licence)
//   mongodb (official MongoDB Node.js driver), bcryptjs (password hashing), jsonwebtoken (signed login tokens) (npm)
//   MongoDB (database), Node.js (runtime)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { connectDb } from './db.js';
import { AppError } from './errors.js';
import { globalLimiter, requireCustomHeader } from './middleware/security.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import announcementRoutes from './routes/announcements.js';
import gameRoutes from './routes/game.js';
import leaderboardRoutes from './routes/leaderboard.js';
import profileRoutes from './routes/profile.js';

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY)); // needed behind nginx/Heroku for correct rate limiting

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'], // puzzle images arrive as data: URIs
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  })
);
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '10kb' })); // tiny bodies only
app.use(cookieParser());
app.use('/api', globalLimiter, requireCustomHeader);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api', (_req, _res, next) => next(new AppError(404, 'Not found.')));

// Production: serve the built React app from the same origin
if (config.isProd) {
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Central error handler: details go to the server log, never to the browser.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err.expose) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

await connectDb();
app.listen(config.port, () => console.log(`Banana Quest API listening on :${config.port} (MongoDB: ${config.mongo.dbName})`));
