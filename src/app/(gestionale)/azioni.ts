"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { db } from "@/db";
import type { Ruolo } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";
import { prezzo } from "@/lib/formati";
import {
  schemaDecisione,
  schemaMovimento,
  schemaPrezzo,
  schemaRettifica,
  schemaRitiro,
} from "@/lib/regole";
import { ErroreOperazione, type Autore } from "@/servizi/comune";
import {
  registraCarico,
  registraVendita,
  rettificaGiacenza,
} from "@/servizi/magazzino";
import { cambiaPrezzo } from "@/servizi/prezzi";
import { creaRitiro, decidiRitiro } from "@/servizi/ritiri";

export type Esito = { ok: boolean; messaggio: string };

const RESPONSABILI: Ruolo[] = ["responsabile", "amministratore"];

// Ogni azione può essere chiamata da chiunque conosca l'indirizzo: qui si
// ricontrollano sempre accesso, ruolo e dati ricevuti.
async function esegui<S extends z.ZodType>(
  ammessi: Ruolo[],
  schema: S,
  ricevuti: unknown,
  operazione: (dati: z.output<S>, autore: Autore) => Promise<string>,
): Promise<Esito> {
  const autore = await richiediAccesso(...ammessi);
  const dati = schema.safeParse(ricevuti);
  if (!dati.success) return { ok: false, messaggio: "I dati non sono validi." };
  try {
    const messaggio = await operazione(dati.data, autore);
    revalidatePath("/", "layout");
    return { ok: true, messaggio };
  } catch (errore) {
    if (errore instanceof ErroreOperazione) {
      return { ok: false, messaggio: errore.message };
    }
    console.error(errore);
    return { ok: false, messaggio: "Qualcosa è andato storto. Riprova tra poco." };
  }
}

export async function vendi(ricevuti: z.input<typeof schemaMovimento>) {
  return esegui([], schemaMovimento, ricevuti, async (dati, autore) => {
    const { totale, rimasti } = await registraVendita(db, autore, dati);
    return `Vendita registrata: ${prezzo(totale)}. Pezzi rimasti: ${rimasti}.`;
  });
}

export async function carica(ricevuti: z.input<typeof schemaMovimento>) {
  return esegui([], schemaMovimento, ricevuti, async (dati, autore) => {
    await registraCarico(db, autore, dati);
    return `Carico registrato. Pezzi aggiunti: ${dati.quantita}.`;
  });
}

export async function rettifica(ricevuti: z.input<typeof schemaRettifica>) {
  return esegui(RESPONSABILI, schemaRettifica, ricevuti, async (dati, autore) => {
    await rettificaGiacenza(db, autore, dati);
    return `Giacenza corretta. Pezzi: ${dati.contata}.`;
  });
}

export async function proponiRitiro(ricevuti: z.input<typeof schemaRitiro>) {
  return esegui([], schemaRitiro, ricevuti, async (dati, autore) => {
    const ritiro = await creaRitiro(db, autore, dati);
    const cifra = prezzo(ritiro.valutazioneCentesimi);
    return ritiro.stato === "completato"
      ? `Ritiro completato: paga ${cifra} al cliente. Il gioco è in magazzino.`
      : `Ritiro da ${cifra} inviato al responsabile per l’approvazione.`;
  });
}

export async function decidi(ricevuti: z.input<typeof schemaDecisione>) {
  return esegui(RESPONSABILI, schemaDecisione, ricevuti, async (dati, autore) => {
    await decidiRitiro(db, autore, dati);
    return dati.approva
      ? "Ritiro approvato: il gioco è in magazzino."
      : "Ritiro rifiutato.";
  });
}

export async function modificaPrezzo(ricevuti: z.input<typeof schemaPrezzo>) {
  return esegui(RESPONSABILI, schemaPrezzo, ricevuti, async (dati, autore) => {
    await cambiaPrezzo(db, autore, dati);
    return `Nuovo prezzo: ${prezzo(dati.nuovo)}.`;
  });
}
