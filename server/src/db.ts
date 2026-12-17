import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export type Db = PrismaClient;

export function connect(connectionString: string, maxConnections = 5): Db {
  const adapter = new PrismaPg({
    connectionString,
    max: maxConnections,
    // Neon sleeps when unused and needs a moment to wake up.
    connectionTimeoutMillis: 15_000,
  });
  return new PrismaClient({ adapter });
}
