import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { Ruolo } from "../db/schema.ts";
import * as schema from "../db/schema.ts";

// Vale per il database dell'app, per quello dei test e dentro una transazione.
export type Database = PgDatabase<
  PgQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;

export type Autore = { id: string; ruolo: Ruolo };

// Errore previsto, con un messaggio da mostrare a chi usa il gestionale.
export class ErroreOperazione extends Error {}

export function soloResponsabili(autore: Autore) {
  if (autore.ruolo === "commesso") {
    throw new ErroreOperazione("Serve un responsabile per questa operazione.");
  }
}
