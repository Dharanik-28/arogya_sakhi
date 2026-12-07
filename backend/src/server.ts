import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import apiRouter from './routes/index.ts';

const developmentOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

function parseOrigins(values: string[]): string[] {
  return values
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Configured client origins must use HTTP or HTTPS.');
      }
      return url.origin;
    });
}

function isLoopbackOrigin(origin: string): boolean {
  const hostname = new URL(origin).hostname;
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

export function createApiApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const configuredOrigins = parseOrigins([env.clientOrigin, env.clientOrigins]);
  const allowedOrigins = new Set(
    env.nodeEnv === 'production'
      ? configuredOrigins.filter((origin) => !isLoopbackOrigin(origin))
      : [...developmentOrigins, ...configuredOrigins]
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Not allowed by CORS policy'));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter, apiRouter);
  app.use('/api', (req, res) => {
    const requestPath = req.originalUrl.split('?')[0];
    console.warn(`[api] route not found: ${req.method} ${requestPath}`);
    res.status(404).json({ error: `No API route matched ${req.method} ${requestPath}.` });
  });
  app.use(errorHandler);

  return app;
}

// Allow running backend/src/server.ts directly as a standalone API server on Windows / local dev
const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('backend/src/server.ts') ||
    process.argv[1].endsWith('backend\\src\\server.ts'));

if (isDirectExecution) {
  const app = createApiApp();
  const port = Number(process.env.BACKEND_PORT || process.env.PORT || 5000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Arogya Sakhi Express API listening on http://localhost:${port}`);
  });
}
