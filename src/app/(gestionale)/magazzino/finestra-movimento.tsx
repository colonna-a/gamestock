"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Finestra } from "@/componenti/finestra";
import {
  stileCampo,
  stileErrore,
  stilePrimario,
  stileSecondario,
} from "@/componenti/stili";
import { nomiMotivo, prezzo } from "@/lib/formati";
import { schemaMovimento, schemaRettifica } from "@/lib/regole";
import { carica, rettifica, vendi, type Esito } from "../azioni";
import type { RigaMagazzino } from "./tabella-magazzino";

type Operazione = "vendita" | "carico" | "rettifica";
const nomi = { vendita: "Vendita", carico: "Carico", rettifica: "Rettifica" };

type Chiudi = (messaggio?: string) => void;

export function FinestraMovimento(props: {
  riga: RigaMagazzino;
  puoRettificare: boolean;
  chiudi: Chiudi;
}) {
  const { riga, chiudi } = props;
  // L'usato entra solo con un ritiro, quindi non ha il carico.
  const possibili: Operazione[] = [
    ...(riga.quantita > 0 ? (["vendita"] as const) : []),
    ...(riga.condizione === "nuovo" ? (["carico"] as const) : []),
    ...(props.puoRettificare ? (["rettifica"] as const) : []),
  ];
  const [operazione, setOperazione] = useState<Operazione | undefined>(possibili[0]);

  return (
    <Finestra
      titolo={riga.titolo}
      nota={`${riga.piattaforma}, ${riga.condizione} · ${riga.negozio} · pezzi: ${riga.quantita}`}
      chiudi={() => chiudi()}
    >
      {!operazione ? (
        <>
          <p className="mt-5">
            Esaurito. L’usato torna disponibile quando ne ritiri uno dalla pagina
            Ritiri.
          </p>
          <button type="button" onClick={() => chiudi()} className={`${stileSecondario} mt-5`}>
            Chiudi
          </button>
        </>
      ) : (
        <>
          {possibili.length > 1 && (
            <fieldset className="mt-5 flex rounded-lg border border-zinc-500 p-1">
              <legend className="sr-only">Che cosa registri?</legend>
              {possibili.map((o) => (
                <label
                  key={o}
                  className="flex-1 cursor-pointer rounded-md py-1.5 text-center text-sm font-medium has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                >
                  <input
                    type="radio"
                    name="operazione"
                    checked={o === operazione}
                    onChange={() => setOperazione(o)}
                    className="sr-only"
                  />
                  {nomi[o]}
                </label>
              ))}
            </fieldset>
          )}
          {operazione === "rettifica" ? (
            <ModuloRettifica riga={riga} chiudi={chiudi} />
          ) : (
            <ModuloQuantita key={operazione} riga={riga} operazione={operazione} chiudi={chiudi} />
          )}
        </>
      )}
    </Finestra>
  );
}

function ModuloQuantita(props: {
  riga: RigaMagazzino;
  operazione: "vendita" | "carico";
  chiudi: Chiudi;
}) {
  const { riga, operazione, chiudi } = props;
  const vendita = operazione === "vendita";
  const { register, handleSubmit, setError, watch, formState } = useForm({
    resolver: zodResolver(schemaMovimento),
    defaultValues: {
      negozioId: riga.negozioId,
      prodottoId: riga.prodottoId,
      quantita: 1,
    },
  });
  // eslint-disable-next-line react-hooks/incompatible-library
  const quantita = watch("quantita");

  const invia = handleSubmit(async (dati) => {
    const esito = await (vendita ? vendi(dati) : carica(dati)).catch(senzaRete);
    if (esito.ok) return chiudi(esito.messaggio);
    setError("root", { message: esito.messaggio });
  });

  return (
    <form onSubmit={invia} noValidate className="mt-5 flex flex-col gap-4">
      <label className="text-sm font-medium">
        {vendita ? "Pezzi venduti" : "Pezzi arrivati"}
        <input
          type="number"
          min={1}
          max={vendita ? riga.quantita : 100}
          aria-invalid={Boolean(formState.errors.quantita)}
          {...register("quantita", { valueAsNumber: true })}
          className={stileCampo}
        />
      </label>
      {vendita && (
        <p className="text-lg">
          Totale{" "}
          <strong className="tabular-nums">
            {prezzo(riga.prezzoCentesimi * (quantita > 0 ? quantita : 0))}
          </strong>
        </p>
      )}
      <Piede
        errore={formState.errors.quantita?.message ?? formState.errors.root?.message}
        attesa={formState.isSubmitting}
        testo={vendita ? "Registra la vendita" : "Registra il carico"}
        chiudi={chiudi}
      />
    </form>
  );
}

function ModuloRettifica({ riga, chiudi }: { riga: RigaMagazzino; chiudi: Chiudi }) {
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(schemaRettifica),
    defaultValues: {
      negozioId: riga.negozioId,
      prodottoId: riga.prodottoId,
      attesa: riga.quantita,
      contata: riga.quantita,
      motivo: "inventario" as const,
    },
  });

  const invia = handleSubmit(async (dati) => {
    const esito = await rettifica(dati).catch(senzaRete);
    if (esito.ok) return chiudi(esito.messaggio);
    setError("root", { message: esito.messaggio });
  });

  return (
    <form onSubmit={invia} noValidate className="mt-5 flex flex-col gap-4">
      <label className="text-sm font-medium">
        Pezzi contati davvero
        <input
          type="number"
          min={0}
          aria-invalid={Boolean(formState.errors.contata)}
          {...register("contata", { valueAsNumber: true })}
          className={stileCampo}
        />
      </label>
      <label className="text-sm font-medium">
        Motivo
        <select {...register("motivo")} className={stileCampo}>
          {Object.entries(nomiMotivo).map(([valore, nome]) => (
            <option key={valore} value={valore}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <Piede
        errore={formState.errors.contata?.message ?? formState.errors.root?.message}
        attesa={formState.isSubmitting}
        testo="Correggi la giacenza"
        chiudi={chiudi}
      />
    </form>
  );
}

const senzaRete = (): Esito => ({
  ok: false,
  messaggio: "Connessione non riuscita. Controlla i movimenti prima di riprovare.",
});

function Piede(props: {
  errore?: string;
  attesa: boolean;
  testo: string;
  chiudi: Chiudi;
}) {
  return (
    <>
      <p role="alert" className={stileErrore}>
        {props.errore}
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={props.attesa} className={stilePrimario}>
          {props.attesa ? "Attendi…" : props.testo}
        </button>
        <button type="button" onClick={() => props.chiudi()} className={stileSecondario}>
          Annulla
        </button>
      </div>
    </>
  );
}
