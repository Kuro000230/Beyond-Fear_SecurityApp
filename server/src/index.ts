import 'dotenv/config';
import { z } from 'zod';
import { connect } from './db';
import { serve } from './serve';

const env = z
  .object({
    DATABASE_URL: z.string({ error: 'DATABASE_URL is missing' }).startsWith('postgres', 'DATABASE_URL is missing'),
    PORT: z.coerce.number().int().default(4000),
  })
  .safeParse(process.env);

if (!env.success) {
  console.error(`${env.error.issues.map((i) => i.message).join('. ')}. Copy .env.example to .env and fill it in.`);
  process.exit(1);
}

serve(connect(env.data.DATABASE_URL), env.data.PORT);
