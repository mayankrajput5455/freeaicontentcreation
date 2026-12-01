import { neon } from '@neondatabase/serverless';
import { getServerEnv } from './env';

const FALLBACK_DATABASE_URL =
  'postgresql://neondb_owner:npg_igYOFcuh4l7x@ep-sparkling-pine-ay4nt8sr.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require';

function getSql() {
  const databaseUrl = getServerEnv('DATABASE_URL') || FALLBACK_DATABASE_URL;
  return neon(databaseUrl);
}

interface SavedGeneration {
  id: number;
  username?: string | null;
  type: string;
  format: string;
  topic: string;
  payload: any;
  created_at: string;
}

interface CreatorAccount {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
}

let schemaReadyPromise: Promise<void> | null = null;

async function ensureDatabaseSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    const sql = getSql();
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS creator_accounts (
          id SERIAL PRIMARY KEY,
          username VARCHAR(64) UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS generations (
          id SERIAL PRIMARY KEY,
          username VARCHAR(64),
          type VARCHAR(50) NOT NULL,
          format VARCHAR(20) DEFAULT 'long',
          topic TEXT NOT NULL,
          payload JSONB NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `;
      await sql`
        ALTER TABLE generations
        ADD COLUMN IF NOT EXISTS username VARCHAR(64);
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_generations_username_created
        ON generations (username, created_at DESC);
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export async function getCreatorAccount(username: string): Promise<CreatorAccount | null> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, password_hash, created_at
    FROM creator_accounts
    WHERE username = ${username}
    LIMIT 1;
  `;
  return (rows[0] as CreatorAccount) || null;
}

export async function createCreatorAccount(
  username: string,
  passwordHash: string
): Promise<{ id: number; username: string }> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO creator_accounts (username, password_hash)
    VALUES (${username}, ${passwordHash})
    RETURNING id, username;
  `;
  return rows[0] as { id: number; username: string };
}

export async function saveGeneration(
  type: 'script' | 'title' | 'description' | 'thumbnail' | 'all-in-one',
  format: 'long' | 'shorts',
  topic: string,
  payload: any,
  username?: string | null
): Promise<number | null> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO generations (username, type, format, topic, payload)
      VALUES (${username || null}, ${type}, ${format}, ${topic}, ${JSON.stringify(payload)})
      RETURNING id;
    `;
    return rows[0]?.id || null;
  } catch (err) {
    console.error('Failed to save generation to database:', err);
    return null;
  }
}

export async function getRecentGenerations(
  limit = 10,
  type?: string,
  username?: string | null
): Promise<SavedGeneration[]> {
  try {
    await ensureDatabaseSchema();
    if (!username) {
      return [];
    }

    const sql = getSql();
    if (type) {
      const rows = await sql`
        SELECT id, username, type, format, topic, payload, created_at
        FROM generations
        WHERE username = ${username} AND type = ${type}
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
      return rows as SavedGeneration[];
    }

    const rows = await sql`
      SELECT id, username, type, format, topic, payload, created_at
      FROM generations
      WHERE username = ${username}
      ORDER BY created_at DESC
      LIMIT ${limit};
    `;
    return rows as SavedGeneration[];
  } catch (err) {
    console.error('Failed to fetch recent generations from database:', err);
    return [];
  }
}

export async function deleteUserGeneration(
  id: number,
  username: string
): Promise<boolean> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const rows = await sql`
      DELETE FROM generations
      WHERE id = ${id} AND username = ${username}
      RETURNING id;
    `;
    return rows.length > 0;
  } catch (err) {
    console.error('Failed to delete generation:', err);
    return false;
  }
}
