import { neon } from '@neondatabase/serverless';

const databaseUrl =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_igYOFcuh4l7x@ep-sparkling-pine-ay4nt8sr.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require';

export const sql = neon(databaseUrl);

export interface SavedGeneration {
  id: number;
  type: string;
  format: string;
  topic: string;
  payload: any;
  created_at: string;
}

/**
 * Save a generated package or item into Neon PostgreSQL.
 */
export async function saveGeneration(
  type: 'script' | 'title' | 'description' | 'thumbnail' | 'all-in-one',
  format: 'long' | 'shorts',
  topic: string,
  payload: any
): Promise<number | null> {
  try {
    const rows = await sql`
      INSERT INTO generations (type, format, topic, payload)
      VALUES (${type}, ${format}, ${topic}, ${JSON.stringify(payload)})
      RETURNING id;
    `;
    return rows[0]?.id || null;
  } catch (err) {
    console.error('Failed to save generation to database:', err);
    return null;
  }
}

/**
 * Retrieve the most recent creations from Neon PostgreSQL.
 */
export async function getRecentGenerations(
  limit = 8,
  type?: string
): Promise<SavedGeneration[]> {
  try {
    if (type) {
      const rows = await sql`
        SELECT id, type, format, topic, payload, created_at
        FROM generations
        WHERE type = ${type}
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
      return rows as SavedGeneration[];
    } else {
      const rows = await sql`
        SELECT id, type, format, topic, payload, created_at
        FROM generations
        ORDER BY created_at DESC
        LIMIT ${limit};
      `;
      return rows as SavedGeneration[];
    }
  } catch (err) {
    console.error('Failed to fetch recent generations from database:', err);
    return [];
  }
}
