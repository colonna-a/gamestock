"use client";

import { useState, useTransition } from "react";
import { stileErrore } from "@/componenti/stili";
import { decidi } from "../azioni";

export function Decisione({ ritiroId, titolo }: { ritiroId: number; titolo: string }) {
  const [errore, setErrore] = useState("");
  const [attesa, avvia] = useTransition();

  const scegli = (approva: boolean) =>
    avvia(async () => {
      setErrore("");
      // Se va bene la pagina si aggiorna e questo ritiro sparisce dall'elenco.
      try {
        const esito = await decidi({ ritiroId, approva });
        if (!esito.ok) setErrore(esito.messaggio);
      } catch {
        setErrore("Connessione non riuscita. Ricarica la pagina.");
      }
    });

  const stile =
    "cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={attesa}
        onClick={() => scegli(true)}
        aria-label={`Approva il ritiro di ${titolo}`}
        className={`${stile} bg-accento text-inchiostro hover:brightness-95`}
      >
        Approva
      </button>
      <button
        type="button"
        disabled={attesa}
        onClick={() => scegli(false)}
        aria-label={`Rifiuta il ritiro di ${titolo}`}
        className={`${stile} border border-zinc-500 hover:bg-foreground/5`}
      >
        Rifiuta
      </button>
      {errore && (
        <p role="alert" className={`${stileErrore} w-full`}>
          {errore}
        </p>
      )}
    </div>
  );
}
