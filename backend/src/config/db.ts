import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../db/schema.ts';
import { getSafeDatabaseErrorDetails } from './databaseDiagnostics.ts';
import { env } from './env.ts';

declare global {
  var _arogyaSakhiPgPool: Pool | undefined;
}

export const createPgPool = (): Pool => {
  if (!global._arogyaSakhiPgPool) {
    if (env.nodeEnv === 'production' && !env.databaseUrl) {
      throw new Error('DATABASE_URL must be configured in production; local PostgreSQL is not used.');
    }

    global._arogyaSakhiPgPool = new Pool({
      ...(env.databaseUrl
        ? { connectionString: env.databaseUrl }
        : {
            host: env.pgHost,
            port: env.pgPort,
            user: env.pgUser,
            password: env.pgPassword,
            database: env.pgDatabase,
          }),
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 3000,
    });

    global._arogyaSakhiPgPool.on('error', (err) => {
      const details = getSafeDatabaseErrorDetails(err, {
        connectionString: env.databaseUrl,
        connectionDetails: [
          env.pgHost,
          String(env.pgPort),
          env.pgUser,
          env.pgDatabase,
        ],
        sensitiveValues: [env.pgPassword, env.jwtSecret, env.geminiApiKey],
      });
      console.error(
        `PostgreSQL pool error (name=${details.name}, code=${details.code}): ${details.message}`
      );
    });
  }
  return global._arogyaSakhiPgPool;
};

export const pool = createPgPool();
export const db = drizzle(pool, { schema });

let pgAvailableCache: boolean | null = null;
let lastCheckedAt = 0;

/**
 * Checks whether the configured PostgreSQL database is reachable.
 * Caches result briefly to avoid repeated timeout delays when running
 * in an isolated preview environment without a local PostgreSQL service.
 */
export async function isPostgresAvailable(): Promise<boolean> {
  const now = Date.now();
  if (pgAvailableCache !== null && now - lastCheckedAt < 15000) {
    return pgAvailableCache;
  }

  try {
    const client = await pool.connect();
    try {
      await client.query('SELECT 1');
      pgAvailableCache = true;
    } finally {
      client.release();
    }
  } catch {
    pgAvailableCache = false;
  }

  lastCheckedAt = now;
  return pgAvailableCache;
}
