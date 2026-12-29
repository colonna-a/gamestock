import { and, eq } from "drizzle-orm";
import { prodotti, variazioniPrezzo } from "../db/schema.ts";
import {
  ErroreOperazione,
  soloResponsabili,
  type Autore,
  type Database,
} from "./comune.ts";

export async function cambiaPrezzo(
  db: Database,
  autore: Autore,
  dati: { prodottoId: number; attuale: number; nuovo: number },
) {
  soloResponsabili(autore);
  if (dati.attuale === dati.nuovo) {
    throw new ErroreOperazione("Il prezzo è già questo.");
  }
  await db.transaction(async (tx) => {
    // Cambia solo se il prezzo è ancora quello visto a schermo.
    const cambiati = await tx
      .update(prodotti)
      .set({ prezzoCentesimi: dati.nuovo })
      .where(
        and(
          eq(prodotti.id, dati.prodottoId),
          eq(prodotti.prezzoCentesimi, dati.attuale),
        ),
      )
      .returning({ id: prodotti.id });
    if (cambiati.length === 0) {
      throw new ErroreOperazione(
        "Nel frattempo il prezzo è cambiato. Ricarica la pagina e riprova.",
      );
    }
    await tx.insert(variazioniPrezzo).values({
      prodottoId: dati.prodottoId,
      precedenteCentesimi: dati.attuale,
      nuovoCentesimi: dati.nuovo,
      utenteId: autore.id,
    });
  });
}
