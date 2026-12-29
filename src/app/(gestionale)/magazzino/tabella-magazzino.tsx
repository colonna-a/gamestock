"use client";

import { useMemo, useState } from "react";
import type { ColDef } from "ag-grid-community";
import { stileCampo } from "@/componenti/stili";
import { Tabella } from "@/componenti/tabella";
import { prezzo } from "@/lib/formati";
import { FinestraMovimento } from "./finestra-movimento";

export type RigaMagazzino = {
  id: string;
  negozioId: number;
  prodottoId: number;
  titolo: string;
  piattaforma: string;
  condizione: "nuovo" | "usato";
  negozio: string;
  quantita: number;
  prezzoCentesimi: number;
};

export function TabellaMagazzino(props: {
  righe: RigaMagazzino[];
  puoRettificare: boolean;
}) {
  const [negozio, setNegozio] = useState("");
  const [aperta, setAperta] = useState<RigaMagazzino | null>(null);
  const [messaggio, setMessaggio] = useState("");

  const citta = useMemo(
    () => [...new Set(props.righe.map((r) => r.negozio))].sort(),
    [props.righe],
  );
  const righe = useMemo(
    () => props.righe.filter((r) => !negozio || r.negozio === negozio),
    [props.righe, negozio],
  );

  function apri(riga: RigaMagazzino) {
    setMessaggio("");
    setAperta(riga);
  }

  const colonne = useMemo<ColDef<RigaMagazzino>[]>(
    () => [
      {
        field: "titolo",
        headerName: "Gioco",
        filter: "agTextColumnFilter",
        flex: 2,
        minWidth: 220,
        cellRenderer: ({ data }: { data: RigaMagazzino }) => (
          <div className="flex h-full flex-col justify-center leading-4.5">
            <span className="truncate">{data.titolo}</span>
            {/* Sul telefono le altre colonne restano fuori dallo schermo. */}
            <span className="truncate text-xs opacity-75 sm:hidden">
              {data.condizione} · {data.negozio} · {data.quantita} pz
            </span>
          </div>
        ),
      },
      { field: "piattaforma", headerName: "Piattaforma", filter: "agTextColumnFilter", flex: 1, minWidth: 140 },
      { field: "condizione", headerName: "Condizione", width: 120 },
      { field: "negozio", headerName: "Negozio", width: 115 },
      {
        field: "quantita",
        headerName: "Pezzi",
        filter: "agNumberColumnFilter",
        width: 110,
        type: "rightAligned",
        cellClassRules: {
          "font-semibold text-red-700 dark:text-red-400": ({ value }) => value === 0,
        },
      },
      {
        colId: "prezzo",
        headerName: "Prezzo",
        valueGetter: ({ data }) => data && data.prezzoCentesimi / 100,
        valueFormatter: ({ value }) => prezzo(value * 100),
        width: 110,
        type: "rightAligned",
      },
      {
        colId: "valore",
        headerName: "Valore",
        valueGetter: ({ data }) =>
          data && (data.prezzoCentesimi * data.quantita) / 100,
        valueFormatter: ({ value }) => prezzo(value * 100),
        width: 120,
        type: "rightAligned",
      },
      {
        headerName: "",
        sortable: false,
        resizable: false,
        pinned: "right",
        width: 124,
        cellRenderer: ({ data }: { data: RigaMagazzino }) => (
          <button
            type="button"
            onClick={() => apri(data)}
            aria-label={`Registra un movimento per ${data.titolo}, ${data.condizione}, ${data.negozio}`}
            className="cursor-pointer rounded-md bg-accento px-3 py-1 text-sm leading-6 font-semibold text-inchiostro hover:brightness-95"
          >
            Registra
          </button>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <p role="status" className="mb-3 font-medium empty:mb-0 text-green-700 dark:text-green-400">
        {messaggio}
      </p>
      <Tabella
        righe={righe}
        colonne={colonne}
        nomeFile="magazzino"
        suApri={apri}
        filtri={
          <label className="text-sm font-medium">
            Negozio
            <select
              value={negozio}
              onChange={(e) => setNegozio(e.target.value)}
              className={stileCampo}
            >
              <option value="">Tutti</option>
              {citta.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        }
      />
      {aperta && (
        <FinestraMovimento
          riga={aperta}
          puoRettificare={props.puoRettificare}
          chiudi={(esito) => {
            setAperta(null);
            if (esito) setMessaggio(esito);
          }}
        />
      )}
    </>
  );
}
