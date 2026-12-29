import Link from "next/link";
import { Suspense } from "react";
import { utenteCorrente } from "@/lib/accesso";
import { BottoneEsci } from "./bottone-esci";

export function Intestazione() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex min-h-14 w-full max-w-7xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-sm sm:px-6">
        <Link href="/" className="text-base font-semibold">
          GameStock
        </Link>
        <Suspense>
          <MenuUtente />
        </Suspense>
      </nav>
    </header>
  );
}

async function MenuUtente() {
  const utente = await utenteCorrente();

  if (!utente) return null;

  return (
    <>
      <Link href="/catalogo" className="hover:underline">
        Catalogo
      </Link>
      <Link href="/magazzino" className="hover:underline">
        Magazzino
      </Link>
      <Link href="/movimenti" className="hover:underline">
        Movimenti
      </Link>
      <Link href="/ritiri" className="hover:underline">
        Ritiri
      </Link>
      {utente.ruolo !== "commesso" && (
        <Link href="/dashboard" className="hover:underline">
          Dashboard
        </Link>
      )}
      {utente.ruolo === "amministratore" && (
        <Link href="/utenti" className="hover:underline">
          Utenti
        </Link>
      )}
      <span className="ml-auto text-zinc-600 dark:text-zinc-400">
        {utente.nome} · {utente.ruolo}
      </span>
      <BottoneEsci />
    </>
  );
}
