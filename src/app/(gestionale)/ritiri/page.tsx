import type { Metadata } from "next";
import { Suspense } from "react";
import { asc, desc, eq, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { negozi, prodotti, ritiri, utenti } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";
import { dataOra, nomiStatoGioco, prezzo } from "@/lib/formati";
import { SOGLIA_APPROVAZIONE } from "@/lib/regole";
import { Decisione } from "./decisione";
import { ModuloRitiro } from "./modulo-ritiro";

export const metadata: Metadata = {
  title: "Ritiri | GameStock",
};

export default function PaginaRitiri() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Ritiro dell’usato</h1>
      <p className="mt-1 mb-6 text-zinc-600 dark:text-zinc-300">
        Oltre {prezzo(SOGLIA_APPROVAZIONE)} il ritiro di un commesso va approvato da
        un responsabile.
      </p>
      <Suspense fallback={<p>Carico i ritiri…</p>}>
        <Ritiri />
      </Suspense>
    </main>
  );
}

const creatore = alias(utenti, "creatore");
const decisore = alias(utenti, "decisore");

const leggiRitiri = () =>
  db
    .select({
      id: ritiri.id,
      titolo: prodotti.titolo,
      piattaforma: prodotti.piattaforma,
      negozio: negozi.citta,
      statoGioco: ritiri.statoGioco,
      completo: ritiri.completo,
      valutazione: ritiri.valutazioneCentesimi,
      prezzoUsato: prodotti.prezzoCentesimi,
      stato: ritiri.stato,
      creatoDa: creatore.name,
      creatoIl: ritiri.creatoIl,
      decisoDa: decisore.name,
      decisoIl: ritiri.decisoIl,
    })
    .from(ritiri)
    .innerJoin(prodotti, eq(prodotti.id, ritiri.prodottoId))
    .innerJoin(negozi, eq(negozi.id, ritiri.negozioId))
    .leftJoin(creatore, eq(creatore.id, ritiri.creatoDa))
    .leftJoin(decisore, eq(decisore.id, ritiri.decisoDa));

async function Ritiri() {
  const utente = await richiediAccesso();
  const responsabile = utente.ruolo !== "commesso";
  const [giochi, listaNegozi, inAttesa, decisi] = await Promise.all([
    db
      .select({
        id: prodotti.id,
        titolo: prodotti.titolo,
        piattaforma: prodotti.piattaforma,
        prezzoCentesimi: prodotti.prezzoCentesimi,
      })
      .from(prodotti)
      .where(eq(prodotti.condizione, "usato"))
      .orderBy(asc(prodotti.titolo)),
    db
      .select({ id: negozi.id, citta: negozi.citta })
      .from(negozi)
      .orderBy(asc(negozi.citta)),
    leggiRitiri().where(eq(ritiri.stato, "in_attesa")).orderBy(asc(ritiri.creatoIl)),
    leggiRitiri()
      .where(ne(ritiri.stato, "in_attesa"))
      .orderBy(desc(ritiri.decisoIl))
      .limit(20),
  ]);

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section className={stileRiquadro}>
          <h2 className="text-lg font-semibold tracking-tight">Nuovo ritiro</h2>
          <ModuloRitiro giochi={giochi} negozi={listaNegozi} responsabile={responsabile} />
        </section>
        <section className={stileRiquadro}>
          <h2 className="text-lg font-semibold tracking-tight">
            In attesa di approvazione ({inAttesa.length})
          </h2>
          {inAttesa.length === 0 ? (
            <p className="mt-4">Nessun ritiro da approvare.</p>
          ) : (
            <ul className="mt-2 divide-y divide-griglia">
              {inAttesa.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                  <div className="min-w-52 flex-1">
                    <p className="font-medium">{r.titolo}</p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">
                      {r.piattaforma} · {r.negozio} · {nomiStatoGioco[r.statoGioco]}
                      {r.completo ? "" : ", incompleto"}
                    </p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">
                      Si rivende a {prezzo(r.prezzoUsato)}. Proposto da{" "}
                      {r.creatoDa ?? "utente eliminato"}, {dataOra(r.creatoIl)}
                    </p>
                  </div>
                  <p className="text-xl font-semibold tabular-nums">{prezzo(r.valutazione)}</p>
                  {responsabile && <Decisione ritiroId={r.id} titolo={r.titolo} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={`${stileRiquadro} mt-4`}>
        <h2 className="text-lg font-semibold tracking-tight">Ultimi ritiri conclusi</h2>
        {decisi.length === 0 ? (
          <p className="mt-4">Ancora nessuno.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-zinc-300 dark:border-zinc-600">
                  {["Data", "Gioco", "Negozio", "Stato del gioco", "Esito", "Deciso da"].map((t) => (
                    <th key={t} scope="col" className="py-2 pr-4 font-medium">{t}</th>
                  ))}
                  <th scope="col" className="py-2 text-right font-medium">Valutazione</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-griglia">
                {decisi.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-4 tabular-nums">{r.decisoIl && dataOra(r.decisoIl)}</td>
                    <td className="py-2 pr-4">{r.titolo}</td>
                    <td className="py-2 pr-4">{r.negozio}</td>
                    <td className="py-2 pr-4">
                      {nomiStatoGioco[r.statoGioco]}
                      {r.completo ? "" : ", incompleto"}
                    </td>
                    <td className="py-2 pr-4">
                      {r.stato === "completato" ? "✓ Ritirato" : "✕ Rifiutato"}
                    </td>
                    <td className="py-2 pr-4">{r.decisoDa}</td>
                    <td className="py-2 text-right tabular-nums">{prezzo(r.valutazione)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

const stileRiquadro =
  "min-w-0 rounded-lg border border-zinc-200 bg-rilievo p-4 sm:p-5 dark:border-zinc-700";
