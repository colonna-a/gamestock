import { and, eq, gte, sql } from "drizzle-orm";
import { giacenze, movimenti, prodotti } from "../db/schema.ts";
import {
  ErroreOperazione,
  soloResponsabili,
  type Autore,
  type Database,
} from "./comune.ts";

type Riga = { negozioId: number; prodottoId: number };

const dove = (r: Riga) =>
  and(eq(giacenze.negozioId, r.negozioId), eq(giacenze.prodottoId, r.prodottoId));

// Da chiamare in una transazione: giacenza e movimento cambiano insieme.
export async function aggiungiPezzi(tx: Database, r: Riga, quantita: number) {
  await tx
    .insert(giacenze)
    .values({ ...r, quantita })
    .onConflictDoUpdate({
      target: [giacenze.negozioId, giacenze.prodottoId],
      set: { quantita: sql`${giacenze.quantita} + ${quantita}` },
    });
}

export async function leggiProdotto(tx: Database, prodottoId: number) {
  const [prodotto] = await tx
    .select()
    .from(prodotti)
    .where(eq(prodotti.id, prodottoId));
  if (!prodotto) throw new ErroreOperazione("Prodotto non trovato.");
  return prodotto;
}

export async function registraVendita(
  db: Database,
  autore: Autore,
  { quantita, ...r }: Riga & { quantita: number },
) {
  return db.transaction(async (tx) => {
    const { prezzoCentesimi } = await leggiProdotto(tx, r.prodottoId);
    // Controllo e sottrazione in un solo comando: se due commessi vendono
    // insieme l'ultimo pezzo, Postgres li mette in fila e il secondo non passa.
    const [rimasti] = await tx
      .update(giacenze)
      .set({ quantita: sql`${giacenze.quantita} - ${quantita}` })
      .where(and(dove(r), gte(giacenze.quantita, quantita)))
      .returning({ quantita: giacenze.quantita });
    if (!rimasti) {
      throw new ErroreOperazione("Non ci sono abbastanza pezzi in questo negozio.");
    }
    await tx.insert(movimenti).values({
      ...r,
      tipo: "vendita",
      variazione: -quantita,
      prezzoCentesimi,
      utenteId: autore.id,
    });
    return { totale: prezzoCentesimi * quantita, rimasti: rimasti.quantita };
  });
}

export async function registraCarico(
  db: Database,
  autore: Autore,
  { quantita, ...r }: Riga & { quantita: number },
) {
  await db.transaction(async (tx) => {
    const { condizione } = await leggiProdotto(tx, r.prodottoId);
    if (condizione === "usato") {
      throw new ErroreOperazione("L’usato entra in magazzino solo con un ritiro.");
    }
    await aggiungiPezzi(tx, r, quantita);
    await tx.insert(movimenti).values({
      ...r,
      tipo: "carico",
      variazione: quantita,
      utenteId: autore.id,
    });
  });
}

export async function rettificaGiacenza(
  db: Database,
  autore: Autore,
  {
    attesa,
    contata,
    motivo,
    ...r
  }: Riga & {
    attesa: number;
    contata: number;
    motivo: "inventario" | "danneggiato" | "smarrito";
  },
) {
  soloResponsabili(autore);
  if (attesa === contata) {
    throw new ErroreOperazione("La quantità è già questa: niente da correggere.");
  }
  await db.transaction(async (tx) => {
    const cambiate = await tx
      .update(giacenze)
      .set({ quantita: contata })
      .where(and(dove(r), eq(giacenze.quantita, attesa)))
      .returning();
    if (cambiate.length === 0) {
      throw new ErroreOperazione(
        "Nel frattempo la giacenza è cambiata. Ricarica la pagina e riprova.",
      );
    }
    await tx.insert(movimenti).values({
      ...r,
      tipo: "rettifica",
      variazione: contata - attesa,
      motivo,
      utenteId: autore.id,
    });
  });
}
