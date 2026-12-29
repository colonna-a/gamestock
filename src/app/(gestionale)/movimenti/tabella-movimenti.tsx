"use client";

import { useMemo, useState } from "react";
import type { ColDef } from "ag-grid-community";
import { stileCampo } from "@/componenti/stili";
import { Tabella } from "@/componenti/tabella";
import { dataOra, nomiMotivo, nomiMovimento, prezzo } from "@/lib/formati";

type Riga = {
  id: number;
  creatoIl: Date;
  tipo: keyof typeof nomiMovimento;
  titolo: string;
  condizione: string;
  negozio: string;
  variazione: number;
  prezzoCentesimi: number | null;
  motivo: keyof typeof nomiMotivo | null;
  autore: string | null;
};

const colonne: ColDef<Riga>[] = [
  {
    colId: "data",
    headerName: "Data",
    valueGetter: ({ data }) => data && dataOra(data.creatoIl),
    comparator: (_a, _b, a, b) => +(a.data?.creatoIl ?? 0) - +(b.data?.creatoIl ?? 0),
    width: 165,
  },
  {
    colId: "tipo",
    headerName: "Tipo",
    valueGetter: ({ data }) => data && nomiMovimento[data.tipo],
    width: 125,
  },
  { field: "titolo", headerName: "Gioco", filter: "agTextColumnFilter", flex: 2, minWidth: 210 },
  { field: "condizione", headerName: "Condizione", width: 120 },
  { field: "negozio", headerName: "Negozio", width: 110 },
  {
    field: "variazione",
    headerName: "Pezzi",
    filter: "agNumberColumnFilter",
    valueFormatter: ({ value }) => (value > 0 ? `+${value}` : `−${-value}`),
    width: 105,
    type: "rightAligned",
  },
  {
    colId: "prezzo",
    headerName: "Prezzo l’uno",
    valueGetter: ({ data }) =>
      data?.prezzoCentesimi == null ? null : data.prezzoCentesimi / 100,
    valueFormatter: ({ value }) => (value == null ? "" : prezzo(value * 100)),
    width: 125,
    type: "rightAligned",
  },
  { field: "autore", headerName: "Registrato da", flex: 1, minWidth: 145 },
  {
    colId: "motivo",
    headerName: "Motivo",
    valueGetter: ({ data }) => (data?.motivo ? nomiMotivo[data.motivo] : ""),
    width: 115,
  },
];

export function TabellaMovimenti({ righe }: { righe: Riga[] }) {
  const [tipo, setTipo] = useState("");
  const visibili = useMemo(
    () => righe.filter((r) => !tipo || r.tipo === tipo),
    [righe, tipo],
  );

  return (
    <Tabella
      righe={visibili}
      colonne={colonne}
      nomeFile="movimenti"
      filtri={
        <label className="text-sm font-medium">
          Tipo
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className={stileCampo}
          >
            <option value="">Tutti</option>
            {Object.entries(nomiMovimento).map(([valore, nome]) => (
              <option key={valore} value={valore}>
                {nome}
              </option>
            ))}
          </select>
        </label>
      }
    />
  );
}
