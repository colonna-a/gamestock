"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { stileCampo, stileErrore, stilePrimario, stileTenue } from "@/componenti/stili";
import { nomiStatoGioco, prezzo } from "@/lib/formati";
import { SOGLIA_APPROVAZIONE, schemaRitiro, valutaRitiro } from "@/lib/regole";
import { proponiRitiro } from "../azioni";

export function ModuloRitiro(props: {
  giochi: { id: number; titolo: string; piattaforma: string; prezzoCentesimi: number }[];
  negozi: { id: number; citta: string }[];
  responsabile: boolean;
}) {
  const [fatto, setFatto] = useState("");
  const { register, handleSubmit, setError, watch, resetField, formState } = useForm({
    resolver: zodResolver(schemaRitiro),
    defaultValues: {
      negozioId: props.negozi[0]?.id,
      prodottoId: props.giochi[0]?.id,
      statoGioco: "buono" as const,
      completo: true,
    },
  });
  // eslint-disable-next-line react-hooks/incompatible-library
  const { prodottoId, statoGioco, completo } = watch();
  const gioco = props.giochi.find((g) => g.id === prodottoId);
  const cifra = gioco && valutaRitiro(gioco.prezzoCentesimi, statoGioco, completo);
  const daApprovare =
    !props.responsabile && cifra !== undefined && cifra > SOGLIA_APPROVAZIONE;

  const invia = handleSubmit(async (dati) => {
    setFatto("");
    try {
      const esito = await proponiRitiro(dati);
      if (!esito.ok) return setError("root", { message: esito.messaggio });
      setFatto(esito.messaggio);
      resetField("statoGioco");
      resetField("completo");
    } catch {
      setError("root", {
        message: "Connessione non riuscita. Controlla l’elenco prima di riprovare.",
      });
    }
  });

  return (
    <form onSubmit={invia} className="mt-4 flex flex-col gap-4">
      <label className="text-sm font-medium">
        Gioco
        <select {...register("prodottoId", { valueAsNumber: true })} className={stileCampo}>
          {props.giochi.map((g) => (
            <option key={g.id} value={g.id}>
              {g.titolo} ({g.piattaforma})
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Negozio
          <select {...register("negozioId", { valueAsNumber: true })} className={stileCampo}>
            {props.negozi.map((n) => (
              <option key={n.id} value={n.id}>
                {n.citta}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Stato del gioco
          <select {...register("statoGioco")} className={stileCampo}>
            {Object.entries(nomiStatoGioco).map(([valore, nome]) => (
              <option key={valore} value={valore}>
                {nome}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2.5 text-sm font-medium">
        <input type="checkbox" {...register("completo")} className="size-5 accent-accento" />
        Con custodia e manuale
      </label>
      {gioco && cifra !== undefined && (
        <div className="rounded-lg bg-foreground/5 p-4" aria-live="polite">
          <p className="text-sm">Paghiamo al cliente</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{prezzo(cifra)}</p>
          <p className={`mt-1 text-sm ${stileTenue}`}>
            Si rivende a {prezzo(gioco.prezzoCentesimi)}.
            {daApprovare && " Serve l’approvazione del responsabile."}
          </p>
        </div>
      )}
      <div>
        <button type="submit" disabled={formState.isSubmitting} className={stilePrimario}>
          {formState.isSubmitting
            ? "Attendi…"
            : daApprovare
              ? "Chiedi l’approvazione"
              : "Ritira il gioco"}
        </button>
      </div>
      <p role="alert" className={`${stileErrore} empty:hidden`}>
        {formState.errors.root?.message}
      </p>
      <p role="status" className="font-medium text-green-700 empty:hidden dark:text-green-400">
        {fatto}
      </p>
    </form>
  );
}
