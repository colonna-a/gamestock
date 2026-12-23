import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { utenteCorrente } from "@/lib/accesso";
import { ModuloAccesso } from "./modulo-accesso";

export const metadata: Metadata = {
  title: "Accedi | GameStock",
};

export default function PaginaAccesso() {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Accedi</h1>
      <ModuloAccesso />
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
