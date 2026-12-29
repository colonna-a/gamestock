import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { leggiStatistiche, SETTIMANE } from "./dati";
import { GiochiPiuVenduti, QuotePiattaforme } from "./classifiche";
import { euro, numero } from "./formati";
import { GraficoAndamento, GraficoNegozi } from "./grafici";

export const metadata: Metadata = {
  title: "Dashboard | GameStock",
};

export default function PaginaDashboard() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-300">
        Vendite delle ultime {SETTIMANE} settimane, compresa quella in corso, e
        magazzino di oggi. Gli incassi sono stimati ai prezzi attuali.
      </p>
      <Suspense fallback={<p className="mt-8">Carico le statistiche…</p>}>
        <Statistiche />
      </Suspense>
    </main>
  );
}

async function Statistiche() {
  const s = await leggiStatistiche();

  return (
    <>
      <dl className="mt-8 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <Numero
          titolo="Incasso stimato"
          valore={euro(s.incasso)}
          nota={`In media ${euro(s.incasso / SETTIMANE)} a settimana`}
        />
        <Numero
          titolo="Pezzi venduti"
          valore={numero(s.pezziVenduti)}
          nota={s.pezziVenduti > 0 ? `${euro(s.incasso / s.pezziVenduti)} in media l’uno` : undefined}
        />
        <Numero
          titolo="Valore del magazzino"
          valore={euro(s.magazzino.valore)}
          nota={`${numero(s.magazzino.pezzi)} pezzi`}
        />
        <Numero
          titolo="Scorte esaurite"
          valore={numero(s.magazzino.esauriti)}
          nota="Contate negozio per negozio"
        />
      </dl>

      {s.pezziVenduti === 0 ? (
        <p className="mt-6">Nessuna vendita nelle ultime {SETTIMANE} settimane.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-6">
          <Riquadro
            titolo="Andamento dell’incasso"
            nota="Per settimana. Il tratteggio porta alla settimana in corso."
            className="lg:col-span-4"
          >
            <GraficoAndamento dati={s.settimane} />
          </Riquadro>
          <Riquadro
            titolo="Vendite per piattaforma"
            nota="Quota dei pezzi venduti."
            className="lg:col-span-2"
          >
            <QuotePiattaforme piattaforme={s.perPiattaforma} />
          </Riquadro>
          <Riquadro
            titolo="Giochi più venduti"
            nota="Nuovo e usato insieme."
            className="lg:col-span-3"
          >
            <GiochiPiuVenduti giochi={s.piuVenduti} />
          </Riquadro>
          <Riquadro
            titolo="Incasso per negozio"
            nota="Quanto arriva dal nuovo e quanto dall’usato."
            className="lg:col-span-3"
          >
            <GraficoNegozi dati={s.perNegozio} />
          </Riquadro>
        </div>
      )}

      <div className="mt-4">
        <Riquadro
          titolo="Da riordinare per primi"
          nota="Prodotti esauriti, dai più venduti nel periodo."
        >
          {s.esauriti.length === 0 ? (
            <p>Nessun prodotto esaurito.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-300 dark:border-zinc-600">
                    <th scope="col" className="py-2 pr-4 font-medium">Gioco</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Piattaforma</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Condizione</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Negozio</th>
                    <th scope="col" className="py-2 text-right font-medium">Venduti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                  {s.esauriti.map((p) => (
                    <tr key={`${p.prodottoId}-${p.negozioId}`}>
                      <td className="py-2 pr-4">{p.titolo}</td>
                      <td className="py-2 pr-4">{p.piattaforma}</td>
                      <td className="py-2 pr-4 capitalize">{p.condizione}</td>
                      <td className="py-2 pr-4">{p.citta}</td>
                      <td className="py-2 text-right tabular-nums">{p.venduti}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Riquadro>
      </div>
    </>
  );
}

const stileRiquadro =
  "min-w-0 rounded-lg border border-zinc-200 bg-rilievo p-4 sm:p-5 dark:border-zinc-700";

function Numero(props: { titolo: string; valore: string; nota?: string }) {
  return (
    <div className={stileRiquadro}>
      <dt className="text-sm text-zinc-600 dark:text-zinc-300">{props.titolo}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight">{props.valore}</dd>
      {props.nota && (
        <dd className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{props.nota}</dd>
      )}
    </div>
  );
}

function Riquadro(props: {
  titolo: string;
  nota: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${stileRiquadro} ${props.className ?? ""}`}>
      <h2 className="text-lg font-semibold tracking-tight">{props.titolo}</h2>
      <p className="mb-5 text-sm text-zinc-600 dark:text-zinc-300">{props.nota}</p>
      {props.children}
    </section>
  );
}
