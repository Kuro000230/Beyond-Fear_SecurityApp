import { mkdir } from 'node:fs/promises';
import { startLocalDb } from './local-db';
import { serve } from './serve';

await mkdir('.data', { recursive: true });
const { db } = await startLocalDb('.data/postgres');
console.log('Using a practice database on this PC, not Neon.');
serve(db, Number(process.env.PORT ?? 4000));
