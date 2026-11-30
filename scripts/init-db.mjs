import { neon } from '@neondatabase/serverless';

const dbUrl = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_igYOFcuh4l7x@ep-sparkling-pine-ay4nt8sr.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require';

const sql = neon(dbUrl);

async function init() {
  try {
    console.log('Testing Neon DB connection...');
    const result = await sql`SELECT NOW() as current_time;`;
    console.log('Connected! Current DB time:', result[0].current_time);

    console.log('Creating generations table if not exists...');
    await sql`
      CREATE TABLE IF NOT EXISTS generations (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        format VARCHAR(20) DEFAULT 'long',
        topic TEXT NOT NULL,
        payload JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    console.log('Table generations initialized successfully!');

    // Check count
    const count = await sql`SELECT COUNT(*) FROM generations;`;
    console.log('Current rows in generations:', count[0].count);
  } catch (err) {
    console.error('Database connection error:', err);
    process.exit(1);
  }
}

init();
