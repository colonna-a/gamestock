// Aggiorna le tabelle quando Vercel pubblica in produzione (script vercel-build).
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

if (process.env.VERCEL_ENV === "production") {
  const db = drizzle(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!);
  try {
    await migrate(db, { migrationsFolder: "drizzle" });
    console.log("Tabelle aggiornate.");
  } finally {
    await db.$client.end();
  }
}
