import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  clientOrigins: process.env.CLIENT_ORIGINS || '',
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  pgHost: process.env.PGHOST || (process.env.NODE_ENV === 'production' ? '' : 'localhost'),
  pgPort: Number(process.env.PGPORT || 5432),
  pgUser: process.env.PGUSER || 'postgres',
  pgPassword: process.env.PGPASSWORD || '',
  pgDatabase: process.env.PGDATABASE || 'arogya_sakhi',
  jwtSecret: process.env.JWT_SECRET && process.env.JWT_SECRET !== 'replace_with_a_long_random_secret_min_32_chars'
    ? process.env.JWT_SECRET
    : ephemeralJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30m',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  allowSyntheticFallback:
    process.env.NODE_ENV !== 'production' && process.env.ALLOW_SYNTHETIC_FALLBACK !== 'false',
};
