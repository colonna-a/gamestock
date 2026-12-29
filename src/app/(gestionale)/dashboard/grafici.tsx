"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
  type Plugin,
} from "chart.js";
import { euro, numero } from "./formati";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

export type Settimana = { nome: string; incasso: number; pezzi: number };
export type Negozio = { nome: string; nuovo: number; usato: number };

// Chart.js disegna su canvas: i colori del tema vanno letti dal CSS.
function leggiTema() {
  const stile = getComputedStyle(document.body);
  const colore = (nome: string) => stile.getPropertyValue(nome).trim();
  return {
    testo: colore("--foreground"),
    sfondo: colore("--background"),
    rilievo: colore("--rilievo"),
    griglia: colore("--griglia"),
    nuovo: colore("--grafico-nuovo"),
    usato: colore("--grafico-usato"),
    font: { family: stile.fontFamily, size: 12 },
  };
}

type Tema = ReturnType<typeof leggiTema>;

const conOpacita = (colore: string, percento: number) =>
  `color-mix(in srgb, ${colore} ${percento}%, transparent)`;

const stileFumetto = (tema: Tema) => ({
  backgroundColor: tema.sfondo,
  borderColor: tema.griglia,
  borderWidth: 1,
  cornerRadius: 8,
  padding: 12,
  boxWidth: 10,
  boxHeight: 10,
  boxPadding: 6,
  titleColor: tema.testo,
  bodyColor: tema.testo,
  footerColor: tema.testo,
  titleFont: { ...tema.font, weight: "bold" as const },
  bodyFont: tema.font,
  footerFont: { ...tema.font, weight: "bold" as const },
});

function configAndamento(dati: Settimana[], tema: Tema): ChartConfiguration<"line"> {
  const valori = dati.map((d) => d.incasso);
  const migliore = valori.indexOf(Math.max(...valori));
  const inCorso = dati.length - 1;

  // Linea verticale sulla settimana indicata, e valore scritto su quella migliore.
  const guide: Plugin<"line"> = {
    id: "guide",
    beforeDatasetsDraw({ ctx, chartArea, tooltip }) {
      if (!tooltip?.opacity) return;
      ctx.save();
      ctx.strokeStyle = conOpacita(tema.testo, 40);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tooltip.caretX, chartArea.top);
      ctx.lineTo(tooltip.caretX, chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
    afterDatasetsDraw(grafico) {
      if (grafico.tooltip?.opacity) return;
      const { ctx, chartArea } = grafico;
      const punto = grafico.getDatasetMeta(0).data[migliore];
      const scritta = euro(valori[migliore]);
      ctx.save();
      ctx.font = `600 13px ${tema.font.family}`;
      ctx.fillStyle = tema.testo;
      ctx.textAlign = "center";
      const meta = ctx.measureText(scritta).width / 2;
      const x = Math.min(Math.max(punto.x, chartArea.left + meta), chartArea.right - meta);
      // Contorno del colore del riquadro, per staccare il testo dalla griglia.
      ctx.strokeStyle = tema.rilievo;
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.strokeText(scritta, x, punto.y - 14);
      ctx.fillText(scritta, x, punto.y - 14);
      ctx.restore();
    },
  };

  return {
    type: "line",
    data: {
      labels: dati.map((d) => d.nome),
      datasets: [
        {
          data: valori,
          borderColor: tema.nuovo,
          borderWidth: 2.5,
          borderCapStyle: "round",
          borderJoinStyle: "round",
          cubicInterpolationMode: "monotone",
          // Tratteggiata verso la settimana in corso, che non è ancora completa.
          segment: {
            borderDash: (s) => (s.p1DataIndex === inCorso ? [5, 6] : undefined),
          },
          fill: true,
          backgroundColor: ({ chart }) => {
            if (!chart.chartArea) return "transparent";
            const { top, bottom } = chart.chartArea;
            const sfumatura = chart.ctx.createLinearGradient(0, top, 0, bottom);
            sfumatura.addColorStop(0, conOpacita(tema.nuovo, 38));
            // 1 e non 0: allo 0% il colore si perde e la sfumatura diventa grigia.
            sfumatura.addColorStop(1, conOpacita(tema.nuovo, 1));
            return sfumatura;
          },
          pointRadius: dati.map((_, i) => (i === migliore ? 5 : 0)),
          pointHoverRadius: 5,
          pointBackgroundColor: tema.nuovo,
          pointHoverBackgroundColor: tema.nuovo,
          pointBorderColor: tema.rilievo,
          pointHoverBorderColor: tema.rilievo,
          pointBorderWidth: 2,
          pointHoverBorderWidth: 2,
          clip: 8,
        },
      ],
    },
    plugins: [guide],
    options: {
      layout: { padding: { top: 24 } },
      interaction: { mode: "index", intersect: false },
      plugins: {
        tooltip: {
          ...stileFumetto(tema),
          displayColors: false,
          callbacks: {
            title: ([voce]) =>
              `Settimana dal ${voce.label}${voce.dataIndex === inCorso ? " (in corso)" : ""}`,
            label: ({ dataIndex }) => [
              euro(dati[dataIndex].incasso),
              `${numero(dati[dataIndex].pezzi)} pezzi`,
            ],
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: tema.griglia },
          ticks: { color: tema.testo, font: tema.font, maxRotation: 0, autoSkipPadding: 12 },
        },
        y: {
          beginAtZero: true,
          grid: { color: tema.griglia },
          border: { display: false },
          ticks: {
            color: tema.testo,
            font: tema.font,
            maxTicksLimit: 5,
            padding: 8,
            callback: (v) => euro(Number(v)),
          },
        },
      },
    },
  };
}

function configNegozi(dati: Negozio[], tema: Tema): ChartConfiguration<"bar"> {
  const totali = dati.map((d) => d.nuovo + d.usato);
  const scrittaTotali: Plugin<"bar"> = {
    id: "totali",
    afterDatasetsDraw(grafico) {
      const { ctx } = grafico;
      ctx.save();
      ctx.fillStyle = tema.testo;
      ctx.font = `600 13px ${tema.font.family}`;
      ctx.textBaseline = "middle";
      grafico.getDatasetMeta(1).data.forEach((barra, i) => {
        ctx.fillText(euro(totali[i]), barra.x + 10, barra.y);
      });
      ctx.restore();
    },
  };
  const comuni = { maxBarThickness: 24, borderSkipped: false as const };

  return {
    type: "bar",
    data: {
      labels: dati.map((d) => d.nome),
      datasets: [
        {
          ...comuni,
          label: "Nuovo",
          data: dati.map((d) => d.nuovo),
          backgroundColor: tema.nuovo,
          hoverBackgroundColor: conOpacita(tema.nuovo, 80),
          hoverBorderColor: tema.rilievo,
          // Il bordo del colore del riquadro stacca le due parti della barra.
          borderColor: tema.rilievo,
          borderWidth: { right: 2 },
        },
        {
          ...comuni,
          label: "Usato",
          data: dati.map((d) => d.usato),
          backgroundColor: tema.usato,
          hoverBackgroundColor: conOpacita(tema.usato, 80),
          borderRadius: { topRight: 4, bottomRight: 4 },
        },
      ],
    },
    plugins: [scrittaTotali],
    options: {
      indexAxis: "y",
      interaction: { mode: "index", axis: "y", intersect: false },
      layout: { padding: { right: 68 } },
      plugins: {
        tooltip: {
          ...stileFumetto(tema),
          callbacks: {
            labelColor: ({ datasetIndex }) => {
              const colore = datasetIndex === 0 ? tema.nuovo : tema.usato;
              return { backgroundColor: colore, borderColor: colore };
            },
            label: (voce) => `${voce.dataset.label}: ${euro(Number(voce.raw))}`,
            footer: ([voce]) => `Totale: ${euro(totali[voce.dataIndex])}`,
          },
        },
      },
      scales: {
        x: { stacked: true, display: false, max: Math.max(...totali) },
        y: {
          stacked: true,
          grid: { display: false },
          border: { display: false },
          ticks: { color: tema.testo, font: { ...tema.font, size: 13 }, padding: 8 },
        },
      },
    },
  };
}

function Tela<T>(props: {
  dati: T;
  configura: (dati: T, tema: Tema) => ChartConfiguration;
  descrizione: string;
  className: string;
}) {
  const { dati, configura, descrizione, className } = props;
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let grafico: Chart | undefined;
    const scuro = window.matchMedia("(prefers-color-scheme: dark)");

    const disegna = () => {
      if (!tela.current) return;
      grafico?.destroy();
      const config = configura(dati, leggiTema());
      grafico = new Chart(tela.current, {
        ...config,
        options: {
          ...config.options,
          maintainAspectRatio: false,
          // Subito completo: l'entrata è un effetto CSS, in globals.css.
          animation: false,
        },
      });
    };
    disegna();

    // Ridisegna quando il sistema passa da chiaro a scuro o viceversa.
    scuro.addEventListener("change", disegna);
    return () => {
      scuro.removeEventListener("change", disegna);
      grafico?.destroy();
    };
  }, [dati, configura]);

  return (
    <div className={`grafico relative ${className}`}>
      <canvas
        ref={tela}
        role="img"
        aria-label={`${descrizione}. I valori sono nella tabella qui sotto.`}
      />
    </div>
  );
}

// I valori del grafico, leggibili anche senza mouse e dai lettori di schermo.
function TabellaDati({ colonne, righe }: { colonne: string[]; righe: string[][] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="w-fit cursor-pointer text-zinc-600 hover:underline dark:text-zinc-300">
        Vedi i dati
      </summary>
      <table className="mt-2 w-full">
        <thead>
          <tr>
            {colonne.map((c) => (
              <th key={c} scope="col" className="py-1.5 text-right font-medium first:text-left">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
          {righe.map(([nome, ...valori]) => (
            <tr key={nome}>
              <th scope="row" className="py-1.5 text-left font-normal">
                {nome}
              </th>
              {valori.map((v, i) => (
                <td key={i} className="py-1.5 text-right tabular-nums">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function VoceLegenda({ colore, children }: { colore: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className="size-2.5 rounded-xs" style={{ background: colore }} />
      {children}
    </li>
  );
}

export function GraficoAndamento({ dati }: { dati: Settimana[] }) {
  return (
    <>
      <Tela
        dati={dati}
        configura={configAndamento as (d: Settimana[], t: Tema) => ChartConfiguration}
        descrizione="Grafico dell’incasso per settimana"
        className="h-72"
      />
      <TabellaDati
        colonne={["Settimana dal", "Incasso", "Pezzi"]}
        righe={dati.map((d) => [d.nome, euro(d.incasso), numero(d.pezzi)])}
      />
    </>
  );
}

export function GraficoNegozi({ dati }: { dati: Negozio[] }) {
  return (
    <>
      <ul className="mb-3 flex gap-5 text-sm">
        <VoceLegenda colore="var(--grafico-nuovo)">Nuovo</VoceLegenda>
        <VoceLegenda colore="var(--grafico-usato)">Usato</VoceLegenda>
      </ul>
      <Tela
        dati={dati}
        configura={configNegozi as (d: Negozio[], t: Tema) => ChartConfiguration}
        descrizione="Grafico a barre dell’incasso per negozio, diviso tra nuovo e usato"
        className="h-72"
      />
      <TabellaDati
        colonne={["Negozio", "Nuovo", "Usato", "Totale"]}
        righe={dati.map((d) => [d.nome, euro(d.nuovo), euro(d.usato), euro(d.nuovo + d.usato)])}
      />
    </>
  );
}
