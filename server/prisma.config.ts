import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Creating tables needs Neon's direct address, which is the pooled one without "-pooler".
const direct = (process.env.DATABASE_URL ?? '').replace('-pooler.', '.');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // May be empty: generating the client needs no database.
  datasource: { url: direct },
});
