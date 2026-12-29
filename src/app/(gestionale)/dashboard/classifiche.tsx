import Image from "next/image";
import { numero, percentuale } from "./formati";

type Gioco = { nome: string; copertina: string | null; valore: number };
type Piattaforma = { nome: string; valore: number };

// Le copertine al posto delle etichette: il gioco si riconosce al volo.
export function GiochiPiuVenduti({ giochi }: { giochi: Gioco[] }) {
  const massimo = Math.max(...giochi.map((g) => g.valore));
  return (
    <ol className="flex flex-col gap-3">
      {giochi.map((g) => (
        <li key={g.nome} className="flex items-center gap-4">
          {g.copertina ? (
            <Image
              src={g.copertina}
              alt=""
              width={600}
              height={800}
              className="h-auto w-11 shrink-0 rounded-sm"
            />
          ) : (
            <span className="aspect-3/4 w-11 shrink-0 rounded-sm bg-griglia" />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline justify-between gap-4 text-sm">
              <span>{g.nome}</span>
              <span className="shrink-0 font-semibold">{numero(g.valore)} pz</span>
            </p>
            <div
              aria-hidden="true"
              className="mt-2 h-2 rounded-r-sm bg-grafico-nuovo"
              style={{ width: `${(g.valore / massimo) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

// Gli stessi colori delle fasce sulle copertine. L'ordine è fisso: tiene vicini
// solo colori distinguibili anche da chi è daltonico.
const colori: Record<string, string> = {
  "Nintendo Switch": "var(--piattaforma-switch)",
  "PlayStation 5": "var(--piattaforma-playstation)",
  "Xbox Series X": "var(--piattaforma-xbox)",
  PC: "var(--piattaforma-pc)",
};
const ordine = Object.keys(colori);
const posizione = (nome: string) => (ordine.indexOf(nome) + ordine.length + 1) % (ordine.length + 1);

export function QuotePiattaforme({ piattaforme }: { piattaforme: Piattaforma[] }) {
  const totale = piattaforme.reduce((somma, p) => somma + p.valore, 0);
  const colore = (nome: string) => colori[nome] ?? "var(--foreground)";
  const inOrdine = piattaforme.toSorted((a, b) => posizione(a.nome) - posizione(b.nome));

  return (
    <>
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {inOrdine.map((p) => (
          <div key={p.nome} style={{ flexGrow: p.valore, background: colore(p.nome) }} />
        ))}
      </div>
      <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-700">
        {piattaforme.map((p) => (
          <li key={p.nome} className="flex items-center gap-3 py-4.5">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-xs"
              style={{ background: colore(p.nome) }}
            />
            <span className="text-sm">{p.nome}</span>
            <span className="ml-auto text-sm text-zinc-600 dark:text-zinc-300">
              {numero(p.valore)} pz
            </span>
            <span className="w-14 text-right text-xl font-semibold tabular-nums">
              {percentuale(p.valore / totale)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
