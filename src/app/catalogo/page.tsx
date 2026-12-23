import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { asc, eq, getTableColumns, sql } from "drizzle-orm";
import { db } from "@/db";
import { giacenze, prodotti } from "@/db/schema";

export const metadata: Metadata = {
  title: "Catalogo | GameStock",
};

const euro = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});

export default function PaginaCatalogo() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <Link
        href="/"
        className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
      >
        ← GameStock
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Catalogo</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Prezzi e pezzi disponibili in tutti i negozi.
      </p>
      <Suspense fallback={<p className="mt-8">Carico il catalogo…</p>}>
        <ElencoGiochi />
      </Suspense>
    </main>
  );
}

// Le disponibilità cambiano spesso: si leggono dal database a ogni visita.
async function leggiProdotti() {
  await connection();
  return db
    .select({
      ...getTableColumns(prodotti),
      disponibili: sql<number>`coalesce(sum(${giacenze.quantita}), 0)::int`,
    })
    .from(prodotti)
    .leftJoin(giacenze, eq(giacenze.prodottoId, prodotti.id))
    .groupBy(prodotti.id)
    .orderBy(asc(prodotti.titolo), asc(prodotti.condizione));
}

type Prodotto = Awaited<ReturnType<typeof leggiProdotti>>[number];

async function ElencoGiochi() {
  // Nuovo e usato dello stesso gioco finiscono nella stessa scheda.
  const giochi = new Map<string, Prodotto[]>();
  for (const prodotto of await leggiProdotti()) {
    const chiave = `${prodotto.titolo}|${prodotto.piattaforma}`;
    giochi.set(chiave, [...(giochi.get(chiave) ?? []), prodotto]);
  }

  if (giochi.size === 0) {
    return <p className="mt-8">Il catalogo è vuoto.</p>;
  }

  return (
    <ul className="mt-8 grid grid-cols-1 gap-6 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {[...giochi].map(([chiave, versioni]) => (
        <SchedaGioco key={chiave} versioni={versioni} />
      ))}
    </ul>
  );
}

function SchedaGioco({ versioni }: { versioni: Prodotto[] }) {
  const gioco = versioni[0];

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
      {gioco.copertina ? (
        <Image
          src={gioco.copertina}
          alt={`Copertina di ${gioco.titolo}`}
          width={600}
          height={800}
          className="h-auto w-full"
        />
      ) : (
        <div className="aspect-3/4 bg-zinc-200 dark:bg-zinc-800" />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-semibold leading-snug">{gioco.titolo}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {gioco.piattaforma} · {gioco.genere}
        </p>
        <p className="text-sm">{gioco.descrizione}</p>
        <ul className="mt-auto divide-y divide-zinc-200 pt-2 text-sm dark:divide-zinc-800">
          {versioni.map((v) => (
            <li key={v.id} className="flex items-baseline gap-2 py-2">
              <span className="capitalize">{v.condizione}</span>
              <span className="font-semibold tabular-nums">
                {euro.format(v.prezzoCentesimi / 100)}
              </span>
              <span
                className={`ml-auto ${v.disponibili > 0 ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}
              >
                {v.disponibili > 0 ? `${v.disponibili} pz` : "Esaurito"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
