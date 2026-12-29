"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

const stileCampo =
  "mt-1.5 w-full rounded-lg border border-zinc-500 bg-rilievo px-3 py-2.5 text-base font-normal outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground";

export function ModuloAccesso() {
  const [errore, setErrore] = useState("");
  const [attesa, setAttesa] = useState(false);

  async function accedi(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dati = new FormData(evento.currentTarget);
    setErrore("");
    setAttesa(true);

    const { error } = await authClient.signIn.email({
      email: String(dati.get("email")),
      password: String(dati.get("password")),
    });

    if (error) {
      setAttesa(false);
      setErrore(
        error.status === 401
          ? "Email o password non corretti."
          : error.status === 429
            ? "Troppi tentativi. Aspetta qualche secondo e riprova."
            : "Accesso non riuscito. Riprova tra poco.",
      );
      return;
    }
    // Ricarica completa, per non lasciare in memoria la password digitata.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/catalogo");
  }

  // method="post": anche senza JavaScript la password non finisce nell'indirizzo.
  return (
    <form method="post" onSubmit={accedi} className="mt-6 flex flex-col gap-4">
      <label className="text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          className={stileCampo}
        />
      </label>
      <label className="text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={stileCampo}
        />
      </label>
      <p role="alert" className="text-sm text-red-700 dark:text-red-400">
        {errore}
      </p>
      <button
        type="submit"
        disabled={attesa}
        className="cursor-pointer rounded-lg bg-accento px-5 py-3 font-semibold text-inchiostro outline-offset-2 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-foreground disabled:opacity-60"
      >
        {attesa ? "Accesso in corso…" : "Accedi"}
      </button>
    </form>
  );
}
