// Un Postgres vero e vuoto per i test: quello di TEST_DATABASE_URL oppure,
// se manca, uno temporaneo avviato sul computer.
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as schema from "../src/db/schema.ts";

async function portaLibera() {
  const server = createServer().listen(0);
  await new Promise((pronto) => server.once("listening", pronto));
  const { port } = server.address() as AddressInfo;
  await new Promise((chiuso) => server.close(chiuso));
  return port;
}

async function avviaPostgres() {
  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const cartella = await mkdtemp(join(tmpdir(), "gamestock-test-"));
  const port = await portaLibera();
  const postgres = new EmbeddedPostgres({
    databaseDir: join(cartella, "dati"),
    port,
    user: "postgres",
    password: "postgres",
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  return {
    url: `postgresql://postgres:postgres@localhost:${port}/postgres`,
    async ferma() {
      await postgres.stop();
      await rm(cartella, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

export async function apriDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  const postgres = url ? { url, ferma: async () => {} } : await avviaPostgres();
  const db = drizzle(postgres.url, { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return {
    db,
    async chiudi() {
      await db.$client.end();
      await postgres.ferma();
    },
  };
}
