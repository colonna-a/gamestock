import { and, eq } from "drizzle-orm";
import { movimenti, ritiri } from "../db/schema.ts";
import {
  SOGLIA_APPROVAZIONE,
  valutaRitiro,
  type StatoGioco,
} from "../lib/regole.ts";
import {
  ErroreOperazione,
  soloResponsabili,
  type Autore,
  type Database,
} from "./comune.ts";
import { aggiungiPezzi, leggiProdotto } from "./magazzino.ts";

type Ritiro = typeof ritiri.$inferSelect;

async function mettiInMagazzino(tx: Database, ritiro: Ritiro, autore: Autore) {
  const { negozioId, prodottoId, valutazioneCentesimi } = ritiro;
  await aggiungiPezzi(tx, { negozioId, prodottoId }, 1);
  await tx.insert(movimenti).values({
    negozioId,
    prodottoId,
    tipo: "ritiro_usato",
    variazione: 1,
    prezzoCentesimi: valutazioneCentesimi,
    utenteId: autore.id,
  });
}

export async function creaRitiro(
  db: Database,
  autore: Autore,
  dati: {
    negozioId: number;
    prodottoId: number;
    statoGioco: StatoGioco;
    completo: boolean;
  },
) {
  return db.transaction(async (tx) => {
    const prodotto = await leggiProdotto(tx, dati.prodottoId);
    if (prodotto.condizione !== "usato") {
      throw new ErroreOperazione("Questo gioco non si ritira usato.");
    }
    // La cifra si calcola qui: quella mostrata nel browser è solo un'anteprima.
    const valutazioneCentesimi = valutaRitiro(
      prodotto.prezzoCentesimi,
      dati.statoGioco,
      dati.completo,
    );
    const daApprovare =
      autore.ruolo === "commesso" && valutazioneCentesimi > SOGLIA_APPROVAZIONE;

    const [ritiro] = await tx
      .insert(ritiri)
      .values({
        ...dati,
        valutazioneCentesimi,
        creatoDa: autore.id,
        ...(daApprovare
          ? { stato: "in_attesa" as const }
          : {
              stato: "completato" as const,
              decisoDa: autore.id,
              decisoIl: new Date(),
            }),
      })
      .returning();
    if (!daApprovare) await mettiInMagazzino(tx, ritiro, autore);
    return ritiro;
  });
}

export async function decidiRitiro(
  db: Database,
  autore: Autore,
  { ritiroId, approva }: { ritiroId: number; approva: boolean },
) {
  soloResponsabili(autore);
  return db.transaction(async (tx) => {
    // Solo se è ancora in attesa: due approvazioni non caricano due pezzi.
    const [ritiro] = await tx
      .update(ritiri)
      .set({
        stato: approva ? "completato" : "rifiutato",
        decisoDa: autore.id,
        decisoIl: new Date(),
      })
      .where(and(eq(ritiri.id, ritiroId), eq(ritiri.stato, "in_attesa")))
      .returning();
    if (!ritiro) throw new ErroreOperazione("Questo ritiro è già stato deciso.");
    if (approva) await mettiInMagazzino(tx, ritiro, autore);
    return ritiro;
  });
}
