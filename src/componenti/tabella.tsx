"use client";

import { useRef, useState, type ReactNode } from "react";
import { AG_GRID_LOCALE_IT } from "@ag-grid-community/locale";
import {
  CellStyleModule,
  ClientSideRowModelModule,
  ColumnAutoSizeModule,
  CsvExportModule,
  DateFilterModule,
  EventApiModule,
  LocaleModule,
  ModuleRegistry,
  NumberFilterModule,
  PaginationModule,
  QuickFilterModule,
  RowAutoHeightModule,
  TextFilterModule,
  themeQuartz,
  type ColDef,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { stileCampo, stileSecondario } from "./stili";

ModuleRegistry.registerModules([
  CellStyleModule,
  ClientSideRowModelModule,
  ColumnAutoSizeModule,
  CsvExportModule,
  DateFilterModule,
  EventApiModule,
  LocaleModule,
  NumberFilterModule,
  PaginationModule,
  QuickFilterModule,
  RowAutoHeightModule,
  TextFilterModule,
]);

const tema = themeQuartz.withParams({
  accentColor: "var(--grafico-nuovo)",
  backgroundColor: "var(--rilievo)",
  borderColor: "var(--griglia)",
  browserColorScheme: "inherit",
  fontFamily: "inherit",
  fontSize: 14,
  foregroundColor: "var(--foreground)",
  headerBackgroundColor: "var(--rilievo)",
});

const colonnaBase: ColDef = { resizable: true, sortable: true };

export function Tabella<Riga extends { id: string | number }>(props: {
  righe: Riga[];
  colonne: ColDef<Riga>[];
  nomeFile: string;
  // Altri filtri, accanto alla ricerca.
  filtri?: ReactNode;
  // Con Invio su una riga, come il pulsante dentro la riga.
  suApri?: (riga: Riga) => void;
}) {
  const griglia = useRef<AgGridReact<Riga>>(null);
  const [cerca, setCerca] = useState("");

  // Il punto e virgola è il separatore che si aspetta Excel in italiano.
  const esporta = () =>
    griglia.current?.api.exportDataAsCsv({
      columnSeparator: ";",
      fileName: `${props.nomeFile}.csv`,
      // Numeri semplici con la virgola, così Excel può sommarli.
      processCellCallback: ({ value }) =>
        typeof value === "number" ? String(value).replace(".", ",") : (value ?? ""),
      columnKeys: props.colonne.flatMap((c) => c.field ?? c.colId ?? []),
    });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-sm font-medium sm:max-w-xs">
          Cerca
          <input
            type="search"
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
            className={stileCampo}
          />
        </label>
        {props.filtri}
        <button
          type="button"
          onClick={esporta}
          className={`${stileSecondario} sm:ml-auto`}
        >
          Esporta CSV
        </button>
      </div>
      <div className="min-h-96">
        <AgGridReact<Riga>
          ref={griglia}
          theme={tema}
          localeText={AG_GRID_LOCALE_IT}
          rowData={props.righe}
          columnDefs={props.colonne}
          defaultColDef={colonnaBase}
          getRowId={({ data }) => String(data.id)}
          quickFilterText={cerca}
          domLayout="autoHeight"
          pagination
          paginationPageSize={20}
          paginationPageSizeSelector={[20, 50, 100]}
          onCellKeyDown={({ event, data }) => {
            if (data && (event as KeyboardEvent | null)?.key === "Enter") {
              props.suApri?.(data);
            }
          }}
        />
      </div>
    </>
  );
}
