import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { utenteCorrente } from "@/lib/accesso";
import { leggiCredenziali } from "./credenziali";
import { CredenzialiProva } from "./credenziali-prova";
import { ModuloAccesso } from "./modulo-accesso";
import { PareteCopertine } from "./parete-copertine";

export const metadata: Metadata = {
  title: "Accedi | GameStock",
};

export default function PaginaAccesso() {
  const credenziali = leggiCredenziali();
  return (
    <main className="flex flex-1 flex-col lg:grid lg:grid-cols-[1.3fr_1fr]">
      <PareteCopertine />
      <div className="mx-auto w-full max-w-sm self-center px-4 pt-6 pb-12 lg:py-12">
        <h1 className="text-4xl font-bold tracking-tight">GameStock</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-300">
          Il gestionale per negozi di videogiochi: catalogo, magazzino e ritiro
          dell’usato.
        </p>
        <ModuloAccesso credenziali={credenziali} />
        <CredenzialiProva credenziali={credenziali} />
      </div>
      <Suspense>
        <SaltaSeGiaDentro />
      </Suspense>
    </main>
  );
}

async function SaltaSeGiaDentro() {
  if (await utenteCorrente()) redirect("/catalogo");
  return null;
}
