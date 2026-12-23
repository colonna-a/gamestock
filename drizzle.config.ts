import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Legge .env.local come fa Next.js (true = ambiente di sviluppo).
loadEnvConfig(process.cwd(), true);

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
