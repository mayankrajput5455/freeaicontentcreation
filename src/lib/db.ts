import { neon } from '@neondatabase/serverless';
import { getServerEnv } from './env';

function getSql() {
  const databaseUrl = getServerEnv('DATABASE_URL');
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured');
  }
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
  email: string | null;
  email_verified: boolean;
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
        ALTER TABLE creator_accounts
        ADD COLUMN IF NOT EXISTS email VARCHAR(254);
      `;
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_creator_accounts_email_lower
        ON creator_accounts (LOWER(email))
        WHERE email IS NOT NULL;
      `;
      // Grandfather accounts that existed before email verification was
      // introduced: adding the column with DEFAULT TRUE marks them verified.
      // The default is then switched to FALSE so new rows start unverified.
      await sql`
        ALTER TABLE creator_accounts
        ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
      `;
      await sql`
        ALTER TABLE creator_accounts
        ALTER COLUMN email_verified SET DEFAULT FALSE;
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS email_verification_tokens (
          id SERIAL PRIMARY KEY,
          username VARCHAR(64) NOT NULL,
          email VARCHAR(254),
          token_hash VARCHAR(128) UNIQUE NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `;
      await sql`
        ALTER TABLE email_verification_tokens
        ADD COLUMN IF NOT EXISTS email VARCHAR(254);
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_username
        ON email_verification_tokens (username, created_at DESC);
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_token_hash
        ON email_verification_tokens (token_hash);
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
          id SERIAL PRIMARY KEY,
          username VARCHAR(64) NOT NULL,
          token_hash VARCHAR(128) UNIQUE NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_username
        ON password_reset_tokens (username, created_at DESC);
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash
        ON password_reset_tokens (token_hash);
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
    SELECT id, username, email, email_verified, password_hash, created_at
    FROM creator_accounts
    WHERE username = ${username}
    LIMIT 1;
  `;
  return (rows[0] as CreatorAccount) || null;
}

export async function getCreatorAccountByEmail(email: string): Promise<CreatorAccount | null> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, email, email_verified, password_hash, created_at
    FROM creator_accounts
    WHERE LOWER(email) = LOWER(${email})
    LIMIT 1;
  `;
  return (rows[0] as CreatorAccount) || null;
}

export async function createCreatorAccount(
  username: string,
  passwordHash: string,
  email: string
): Promise<{ id: number; username: string }> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO creator_accounts (username, password_hash, email, email_verified)
    VALUES (${username}, ${passwordHash}, ${email}, FALSE)
    RETURNING id, username;
  `;
  return rows[0] as { id: number; username: string };
}

export async function updateCreatorPassword(
  username: string,
  passwordHash: string
): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE creator_accounts
    SET password_hash = ${passwordHash}
    WHERE username = ${username}
    RETURNING id;
  `;
  return rows.length > 0;
}

export async function updateCreatorEmail(username: string, email: string): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE creator_accounts
    SET email = ${email}, email_verified = FALSE
    WHERE username = ${username}
    RETURNING id;
  `;
  return rows.length > 0;
}

export async function setCreatorEmailVerified(username: string): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE creator_accounts
    SET email_verified = TRUE
    WHERE username = ${username}
    RETURNING id;
  `;
  return rows.length > 0;
}

export async function createEmailVerificationToken(
  username: string,
  email: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  await ensureDatabaseSchema();
  const sql = getSql();
  await sql`
    DELETE FROM email_verification_tokens
    WHERE username = ${username}
      AND (used_at IS NOT NULL OR expires_at < NOW());
  `;
  await sql`
    UPDATE email_verification_tokens
    SET used_at = NOW()
    WHERE username = ${username}
      AND used_at IS NULL;
  `;
  await sql`
    INSERT INTO email_verification_tokens (username, email, token_hash, expires_at)
    VALUES (${username}, ${email}, ${tokenHash}, ${expiresAt.toISOString()});
  `;
}

export async function hasRecentEmailVerificationToken(
  username: string,
  withinSeconds = 60
): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id
    FROM email_verification_tokens
    WHERE username = ${username}
      AND used_at IS NULL
      AND expires_at > NOW()
      AND created_at > NOW() - make_interval(secs => ${withinSeconds})
    LIMIT 1;
  `;
  return rows.length > 0;
}

export async function consumeEmailVerificationToken(
  tokenHash: string
): Promise<{ username: string; email: string | null } | null> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE email_verification_tokens
    SET used_at = NOW()
    WHERE token_hash = ${tokenHash}
      AND used_at IS NULL
      AND expires_at > NOW()
    RETURNING username, email;
  `;
  const row = rows[0] as { username: string; email: string | null } | undefined;
  return row || null;
}

export async function invalidateEmailVerificationTokens(username: string): Promise<void> {
  await ensureDatabaseSchema();
  const sql = getSql();
  await sql`
    UPDATE email_verification_tokens
    SET used_at = NOW()
    WHERE username = ${username}
      AND used_at IS NULL;
  `;
}

export async function createPasswordResetToken(
  username: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  await ensureDatabaseSchema();
  const sql = getSql();
  await sql`
    DELETE FROM password_reset_tokens
    WHERE username = ${username}
      AND (used_at IS NOT NULL OR expires_at < NOW());
  `;
  await sql`
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE username = ${username}
      AND used_at IS NULL;
  `;
  await sql`
    INSERT INTO password_reset_tokens (username, token_hash, expires_at)
    VALUES (${username}, ${tokenHash}, ${expiresAt.toISOString()});
  `;
}

export async function hasRecentPasswordResetToken(
  username: string,
  withinSeconds = 60
): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id
    FROM password_reset_tokens
    WHERE username = ${username}
      AND created_at > NOW() - make_interval(secs => ${withinSeconds})
    LIMIT 1;
  `;
  return rows.length > 0;
}

export async function isPasswordResetTokenValid(tokenHash: string): Promise<boolean> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id
    FROM password_reset_tokens
    WHERE token_hash = ${tokenHash}
      AND used_at IS NULL
      AND expires_at > NOW()
    LIMIT 1;
  `;
  return rows.length > 0;
}

export async function consumePasswordResetToken(tokenHash: string): Promise<string | null> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE token_hash = ${tokenHash}
      AND used_at IS NULL
      AND expires_at > NOW()
    RETURNING username;
  `;
  return (rows[0] as { username: string } | undefined)?.username || null;
}

export async function invalidatePasswordResetTokens(username: string): Promise<void> {
  await ensureDatabaseSchema();
  const sql = getSql();
  await sql`
    UPDATE password_reset_tokens
    SET used_at = NOW()
    WHERE username = ${username}
      AND used_at IS NULL;
  `;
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
