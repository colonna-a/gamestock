import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// Da usare solo nel codice server: DATABASE_URL contiene la password.
export const db = drizzle(process.env.DATABASE_URL!, { schema });
