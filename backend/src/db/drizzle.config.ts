import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !databaseUrl) {
  throw new Error('DATABASE_URL must be configured in production; local PostgreSQL is not used.');
}

export default defineConfig({
  schema: './backend/src/db/schema.ts',
  out: './backend/src/db/migrations',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: databaseUrl
    ? { url: databaseUrl }
    : {
        host: process.env.PGHOST || 'localhost',
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || '',
        database: process.env.PGDATABASE || 'arogya_sakhi',
        ssl: false,
      },
  verbose: true,
});
