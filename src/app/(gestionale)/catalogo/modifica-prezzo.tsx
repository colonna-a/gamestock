"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Finestra } from "@/componenti/finestra";
import {
  stileCampo,
  stileErrore,
  stilePrimario,
  stileSecondario,
} from "@/componenti/stili";
import { dataOra, prezzo } from "@/lib/formati";
import { leggiPrezzo, schemaPrezzo } from "@/lib/regole";
import { modificaPrezzo } from "../azioni";

type Prodotto = {
  id: number;
  titolo: string;
  condizione: string;
  prezzoCentesimi: number;
};
export type Variazione = {
  id: number;
  precedente: number;
  nuovo: number;
  autore: string | null;
  creatoIl: Date;
};

// Nel campo si scrive "59,99", al server arrivano i centesimi.
const schemaCampo = z.object({
  prezzo: z.string().transform(leggiPrezzo).pipe(schemaPrezzo.shape.nuovo),
});

export function ModificaPrezzo(props: { prodotto: Prodotto; storico: Variazione[] }) {
  const [aperta, setAperta] = useState(false);
  const { prodotto } = props;
  return (
    <>
      <button
        type="button"
        onClick={() => setAperta(true)}
        aria-label={`Modifica il prezzo di ${prodotto.titolo}, ${prodotto.condizione}`}
        className="cursor-pointer underline underline-offset-4"
      >
        Modifica
      </button>
      {aperta && <FinestraPrezzo {...props} chiudi={() => setAperta(false)} />}
    </>
  );
}

function FinestraPrezzo(props: {
  prodotto: Prodotto;
  storico: Variazione[];
  chiudi: () => void;
}) {
  const { prodotto, storico, chiudi } = props;
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(schemaCampo),
    defaultValues: {
      prezzo: (prodotto.prezzoCentesimi / 100).toFixed(2).replace(".", ","),
    },
  });

  const invia = handleSubmit(async ({ prezzo: nuovo }) => {
    try {
      const esito = await modificaPrezzo({
        prodottoId: prodotto.id,
        attuale: prodotto.prezzoCentesimi,
        nuovo,
      });
      if (esito.ok) return chiudi();
      setError("root", { message: esito.messaggio });
    } catch {
      setError("root", { message: "Connessione non riuscita. Ricarica la pagina." });
    }
  });

  return (
    <Finestra
      titolo={prodotto.titolo}
      nota={`Prezzo di vendita, ${prodotto.condizione}, in tutti i negozi`}
      chiudi={chiudi}
    >
      <form onSubmit={invia} noValidate className="mt-5 flex flex-col gap-4">
        <label className="text-sm font-medium">
          Prezzo in euro
          <input
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={Boolean(formState.errors.prezzo)}
            {...register("prezzo")}
            className={stileCampo}
          />
        </label>
        <p role="alert" className={stileErrore}>
          {formState.errors.prezzo?.message ?? formState.errors.root?.message}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={formState.isSubmitting} className={stilePrimario}>
            {formState.isSubmitting ? "Attendi…" : "Salva il prezzo"}
          </button>
          <button type="button" onClick={chiudi} className={stileSecondario}>
            Annulla
          </button>
        </div>
      </form>
      <h3 className="mt-6 font-semibold">Storico</h3>
      {storico.length === 0 ? (
        <p className="mt-1 text-sm">Il prezzo non è mai cambiato.</p>
      ) : (
        <ul className="mt-1 max-h-48 divide-y divide-griglia overflow-y-auto text-sm">
          {storico.map((v) => (
            <li key={v.id} className="py-2">
              <p className="tabular-nums">
                Da {prezzo(v.precedente)} a <strong>{prezzo(v.nuovo)}</strong>
              </p>
              <p className="text-zinc-600 dark:text-zinc-300">
                {v.autore ?? "Utente eliminato"}, {dataOra(v.creatoIl)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Finestra>
  );
}
