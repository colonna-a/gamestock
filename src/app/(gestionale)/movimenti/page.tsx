import type { Metadata } from "next";
import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { movimenti, negozi, prodotti, utenti } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";
import { TabellaMovimenti } from "./tabella-movimenti";

export const metadata: Metadata = {
  title: "Movimenti | GameStock",
};

const MASSIMO = 2000;

export default function PaginaMovimenti() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Movimenti</h1>
      <p className="mt-1 mb-6 text-zinc-600 dark:text-zinc-300">
        Tutto ciò che è entrato e uscito dal magazzino, dal più recente. Al massimo
        gli ultimi {MASSIMO.toLocaleString("it-IT", { useGrouping: "always" })}.
      </p>
      <Suspense fallback={<p>Carico i movimenti…</p>}>
        <Storico />
      </Suspense>
    </main>
  );
}

async function Storico() {
  await richiediAccesso();
  const righe = await db
    .select({
      id: movimenti.id,
      creatoIl: movimenti.creatoIl,
      tipo: movimenti.tipo,
      titolo: prodotti.titolo,
      condizione: prodotti.condizione,
      negozio: negozi.citta,
      variazione: movimenti.variazione,
      prezzoCentesimi: movimenti.prezzoCentesimi,
      motivo: movimenti.motivo,
      autore: utenti.name,
    })
    .from(movimenti)
    .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
    .innerJoin(negozi, eq(negozi.id, movimenti.negozioId))
    .leftJoin(utenti, eq(utenti.id, movimenti.utenteId))
    .orderBy(desc(movimenti.creatoIl), desc(movimenti.id))
    .limit(MASSIMO);

  return <TabellaMovimenti righe={righe} />;
}
