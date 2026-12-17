import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { connect } from './db';

const migrations = new URL('../prisma/migrations/', import.meta.url);

/**
 * Postgres running inside Node, for tests and for trying the app before Neon is
 * connected. It runs the same migration files as Neon. Leave out dataDir to keep
 * everything in memory.
 */
export async function startLocalDb(dataDir?: string) {
  const pg = await PGlite.create(dataDir);
  await pg.exec('create table if not exists _local_migrations (name text primary key)');
  const done = new Set((await pg.query<{ name: string }>('select name from _local_migrations')).rows.map((r) => r.name));

  const folders = (await readdir(migrations, { withFileTypes: true })).filter((f) => f.isDirectory()).map((f) => f.name);
  for (const name of folders.sort()) {
    if (done.has(name)) continue;
    const sql = await readFile(new URL(`${name}/migration.sql`, migrations), 'utf8');
    await pg.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query('insert into _local_migrations values ($1)', [name]);
    });
  }

  // After a failed query Prisma opens a new connection before the old one has
  // closed, and the default limit of 1 would refuse it.
  const socket = new PGLiteSocketServer({ db: pg, host: '127.0.0.1', port: 0, maxConnections: 10 });
  await socket.start();
  const port = socket.getServerConn().split(':').pop();
  // One connection: this database handles one at a time.
  const db = connect(`postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`, 1);

  return {
    db,
    async stop() {
      await db.$disconnect();
      await socket.stop();
      await pg.close();
    },
  };
}
