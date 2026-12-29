import type { Metadata } from "next";
import { Suspense } from "react";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { giacenze, negozi, prodotti } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";
import { TabellaMagazzino } from "./tabella-magazzino";

export const metadata: Metadata = {
  title: "Magazzino | GameStock",
};

export default function PaginaMagazzino() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Magazzino</h1>
      <p className="mt-1 mb-6 text-zinc-600 dark:text-zinc-300">
        I pezzi di ogni negozio. Da qui registri vendite e carichi.
      </p>
      <Suspense fallback={<p>Carico il magazzino…</p>}>
        <Giacenze />
      </Suspense>
    </main>
  );
}

async function Giacenze() {
  const utente = await richiediAccesso();
  const righe = await db
    .select({
      id: sql<string>`${giacenze.negozioId} || '-' || ${giacenze.prodottoId}`,
      negozioId: giacenze.negozioId,
      prodottoId: giacenze.prodottoId,
      titolo: prodotti.titolo,
      piattaforma: prodotti.piattaforma,
      condizione: prodotti.condizione,
      negozio: negozi.citta,
      quantita: giacenze.quantita,
      prezzoCentesimi: prodotti.prezzoCentesimi,
    })
    .from(giacenze)
    .innerJoin(prodotti, eq(prodotti.id, giacenze.prodottoId))
    .innerJoin(negozi, eq(negozi.id, giacenze.negozioId))
    .orderBy(asc(prodotti.titolo), asc(prodotti.condizione), asc(negozi.citta));

  return (
    <TabellaMagazzino righe={righe} puoRettificare={utente.ruolo !== "commesso"} />
  );
}
