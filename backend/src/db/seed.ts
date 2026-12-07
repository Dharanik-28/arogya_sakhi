import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Non-destructive synthetic seed runner executing database/seed.sql against local PostgreSQL.
 * Uses ON CONFLICT DO NOTHING so existing records are never overwritten or deleted.
 */
async function runSeed() {
  const seedPath = path.resolve(__dirname, '../../../database/seed.sql');
  const sqlContent = fs.readFileSync(seedPath, 'utf8');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sqlContent);
    await client.query('COMMIT');
    console.log('Synthetic demo seed data loaded safely into local PostgreSQL (arogya_sakhi).');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('Seeding failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
