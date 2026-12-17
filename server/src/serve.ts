import { networkInterfaces } from 'node:os';
import { createApp } from './app';
import type { Db } from './db';

/** This PC's addresses on the local network, so a phone can be pointed at one. */
function lanAddresses() {
  return Object.entries(networkInterfaces()).flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      .map((a) => ({ name, address: a.address })),
  );
}

export function serve(db: Db, port: number) {
  const server = createApp(db).listen(port, '0.0.0.0', (error) => {
    if (error) {
      console.error(`Could not start on port ${port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`Beyond Fear server is running on port ${port}.`);
    for (const { name, address } of lanAddresses()) {
      console.log(`  ${name}: http://${address}:${port}`);
    }
  });
  return server;
}
