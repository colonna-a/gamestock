import type { Metadata } from "next";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { utenti } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";

export const metadata: Metadata = {
  title: "Utenti | GameStock",
};

export default function PaginaUtenti() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Utenti</h1>
      <Suspense fallback={<p className="mt-8">Carico gli utenti…</p>}>
        <ElencoUtenti />
      </Suspense>
    </main>
  );
}

async function ElencoUtenti() {
  await richiediAccesso("amministratore");
  const elenco = await db
    .select({
      id: utenti.id,
      nome: utenti.name,
      email: utenti.email,
      ruolo: utenti.ruolo,
    })
    .from(utenti)
    .orderBy(asc(utenti.name));

  return (
    <ul className="mt-6 max-w-2xl divide-y divide-zinc-200 dark:divide-zinc-800">
      {elenco.map((u) => (
        <li key={u.id} className="flex flex-wrap gap-x-4 py-3">
          <span className="font-medium">{u.nome}</span>
          <span className="text-zinc-600 dark:text-zinc-400">{u.email}</span>
          <span className="ml-auto">{u.ruolo}</span>
        </li>
      ))}
    </ul>
  );
}
