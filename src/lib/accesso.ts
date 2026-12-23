import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Ruolo } from "@/db/schema";
import { auth } from "./auth";

// cache: più componenti nella stessa pagina fanno una sola lettura.
export const utenteCorrente = cache(async () => {
  const sessione = await auth.api.getSession({ headers: await headers() });
  if (!sessione) return null;
  const { id, name, email, ruolo } = sessione.user;
  return { id, nome: name, email, ruolo: ruolo as Ruolo };
});

// Da chiamare prima di leggere o modificare dati riservati.
// Senza ruoli indicati basta aver fatto l'accesso.
export async function richiediAccesso(...ammessi: Ruolo[]) {
  const utente = await utenteCorrente();
  if (!utente) redirect("/accedi");
  if (ammessi.length > 0 && !ammessi.includes(utente.ruolo)) {
    redirect("/catalogo");
  }
  return utente;
}
