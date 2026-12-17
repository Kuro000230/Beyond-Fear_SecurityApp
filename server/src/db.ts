import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from './generated/prisma/client';

export type Db = PrismaClient;

export function connect(connectionString: string, maxConnections = 5): Db {
  const adapter = new PrismaPg({
    connectionString,
    max: maxConnections,
    // Neon sleeps when unused and needs a moment to wake up.
    connectionTimeoutMillis: 15_000,
    // Opening a connection is slow, so keep it between requests. Neon sleeps after 5 quiet minutes.
    idleTimeoutMillis: 240_000,
    keepAlive: true,
  });
  return new PrismaClient({ adapter });
}

/** True when saving failed because the same value already exists. */
export const isDuplicate = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
