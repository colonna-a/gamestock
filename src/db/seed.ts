// Inserisce i dati di esempio, solo se il database è vuoto: npm run db:seed
import { drizzle } from "drizzle-orm/neon-serverless";
import { inserisciDatiEsempio } from "./dati-esempio.ts";
import * as schema from "./schema.ts";

const db = drizzle(process.env.DATABASE_URL!, { schema });

try {
  const pieno =
    (await db.$count(schema.prodotti)) > 0 || (await db.$count(schema.negozi)) > 0;
  if (pieno) {
    console.log("Il database contiene già dei dati: non ho modificato nulla.");
  } else {
    const fatti = await db.transaction((tx) => inserisciDatiEsempio(tx));
    console.log(`Inseriti ${fatti.prodotti} prodotti e ${fatti.movimenti} movimenti.`);
  }
} finally {
  await db.$client.end();
}
