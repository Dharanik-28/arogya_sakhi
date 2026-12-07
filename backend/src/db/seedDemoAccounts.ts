import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { createInterface } from 'readline/promises';
import { getSafeDatabaseErrorDetails } from '../config/databaseDiagnostics.ts';
import { DEMO_LOGIN_PASSWORD } from '../config/demoCredentials.ts';
import { env } from '../config/env.ts';

const confirmationPhrase = 'SEED-ONLY-FOUR-DEMO-ACCOUNTS';
const passwordHashCost = 10;

const demoAccounts = [
  {
    fullName: 'Demo Mother A',
    email: 'mothera@arogyasakhi.demo',
    role: 'beneficiary',
    workerType: null,
    areaCode: 'AP-ASR-01',
    language: 'te',
  },
  {
    fullName: 'Demo ASHA 1',
    email: 'asha1@arogyasakhi.demo',
    role: 'field_worker',
    workerType: 'ASHA',
    areaCode: 'AP-ASR-01',
    language: 'te',
  },
  {
    fullName: 'Demo Supervisor CDPO 1',
    email: 'supervisor@arogyasakhi.demo',
    role: 'supervisor',
    workerType: null,
    areaCode: 'AP-ASR-01',
    language: 'te',
  },
  {
    fullName: 'Demo Admin User',
    email: 'admin@arogyasakhi.demo',
    role: 'admin',
    workerType: null,
    areaCode: 'AP-ALL',
    language: 'en',
  },
] as const;

async function confirmSeed(): Promise<boolean> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Interactive confirmation is required to seed demo accounts.');
  }

  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await terminal.question(
      `This inserts only four synthetic demo profiles into the database selected by DATABASE_URL. ` +
        `Existing profiles will not be changed. Type ${confirmationPhrase} to continue: `
    );
    return answer.trim() === confirmationPhrase;
  } finally {
    terminal.close();
  }
}

async function seedDemoAccounts(): Promise<void> {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is required; no database connection was opened.');
  }

  if (!(await confirmSeed())) {
    console.log('Demo-account seed cancelled; no changes were made.');
    return;
  }

  const { pool } = await import('../config/db.ts');

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      try {
        let inserted = 0;
        for (const account of demoAccounts) {
          const passwordHash = await bcrypt.hash(DEMO_LOGIN_PASSWORD, passwordHashCost);
          const result = await client.query(
            `INSERT INTO profiles (
               id, full_name, email, password_hash, role, worker_type, area_code, language, status
             )
             SELECT $1, $2, $3, $4, $5, $6, $7, $8, 'active'
             WHERE NOT EXISTS (
               SELECT 1 FROM profiles WHERE lower(email) = lower($3)
             )
             ON CONFLICT DO NOTHING
             RETURNING id`,
            [
              randomUUID(),
              account.fullName,
              account.email,
              passwordHash,
              account.role,
              account.workerType,
              account.areaCode,
              account.language,
            ]
          );
          inserted += result.rowCount ?? 0;
        }

        await client.query('COMMIT');
        console.log(
          `Demo-account seed completed. Inserted: ${inserted}; skipped: ${demoAccounts.length - inserted}.`
        );
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          throw new AggregateError(
            [error, rollbackError],
            'Database operation failed and transaction rollback also failed.'
          );
        }
        throw error;
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

seedDemoAccounts().catch((error: unknown) => {
  const errors = error instanceof AggregateError ? [...error.errors] : [error];
  errors.forEach((cause, index) => {
    const details = getSafeDatabaseErrorDetails(cause, {
      connectionString: env.databaseUrl,
      connectionDetails: [
        env.pgHost,
        String(env.pgPort),
        env.pgUser,
        env.pgDatabase,
      ],
      sensitiveValues: [
        env.pgPassword,
        env.jwtSecret,
        env.geminiApiKey,
        DEMO_LOGIN_PASSWORD,
      ],
    });
    console.error(
      `Demo-account seed failed (cause=${index + 1}/${errors.length}, name=${details.name}, code=${details.code}): ${details.message}`
    );
  });
  process.exitCode = 1;
});
