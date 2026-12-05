import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { HttpError } from '../lib/http.js';
import { errorHandler } from './middleware/error.js';
import { securityHeaders } from './middleware/security.js';
import { publicRouter } from './routes/public.js';
import { trackRouter } from './routes/track.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

export function createApp({ serveStatic = true } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeaders);

  app.use('/api/track', trackRouter);
  app.use('/api', express.json({ limit: '32kb' }));
  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'NOT_FOUND', 'Unknown endpoint')));

  if (serveStatic && existsSync(distDir)) {
    app.use('/assets', express.static(path.join(distDir, 'assets'), {
      maxAge: '7d',
      setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400'),
    }));
    app.use('/locales', express.static(path.join(distDir, 'locales'), {
      maxAge: '5m',
      setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600'),
    }));
    app.use(express.static(distDir, { extensions: ['html'], index: 'index.html' }));

    app.get(['/', '/index', '/index.html'], (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
    app.get(['/login', '/login.html'], (_req, res) => {
      res.sendFile(path.join(distDir, 'login.html'));
    });
    app.get(['/admin', '/admin.html'], (_req, res) => {
      res.sendFile(path.join(distDir, 'admin.html'));
    });
  }

  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
