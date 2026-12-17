import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Not env(): that throws when the value is missing, and generating the client needs no database.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED ?? '' },
});
