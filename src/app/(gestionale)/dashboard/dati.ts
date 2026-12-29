import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { giacenze, movimenti, negozi, prodotti } from "@/db/schema";
import { richiediAccesso } from "@/lib/accesso";

export const SETTIMANE = 8;

// Le vendite sono variazioni negative. I movimenti non salvano il prezzo pagato:
// l'incasso è una stima ai prezzi di oggi.
const pezzi = sql<number>`coalesce(sum(-${movimenti.variazione}), 0)::int`;
const incasso = sql<number>`coalesce(sum(-${movimenti.variazione} * ${prodotti.prezzoCentesimi}), 0)::float8 / 100`;

const incassoPer = (condizione: "nuovo" | "usato") =>
  sql<number>`coalesce(sum(-${movimenti.variazione} * ${prodotti.prezzoCentesimi}) filter (where ${prodotti.condizione} = ${condizione}), 0)::float8 / 100`;

// Le settimane iniziano di lunedì, ora italiana.
const settimana = sql<string>`to_char(date_trunc('week', ${movimenti.creatoIl} at time zone 'Europe/Rome'), 'YYYY-MM-DD')`;

const vendutoNelPeriodo = and(
  eq(movimenti.tipo, "vendita"),
  sql`${movimenti.creatoIl} >= (date_trunc('week', now() at time zone 'Europe/Rome') - make_interval(weeks => ${SETTIMANE - 1}::int)) at time zone 'Europe/Rome'`,
);

// Le ultime settimane, compresa quella in corso, anche se senza vendite.
function elencoSettimane() {
  const oggi = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format();
  const lunedi = new Date(`${oggi}T00:00:00Z`);
  lunedi.setUTCDate(lunedi.getUTCDate() - ((lunedi.getUTCDay() + 6) % 7));
  return Array.from({ length: SETTIMANE }, (_, i) => {
    const giorno = new Date(lunedi);
    giorno.setUTCDate(giorno.getUTCDate() - 7 * (SETTIMANE - 1 - i));
    return giorno.toISOString().slice(0, 10);
  });
}

export async function leggiStatistiche() {
  await richiediAccesso("responsabile", "amministratore");

  const vendite = db
    .select({
      prodottoId: movimenti.prodottoId,
      negozioId: movimenti.negozioId,
      pezzi: pezzi.as("pezzi"),
    })
    .from(movimenti)
    .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
    .where(vendutoNelPeriodo)
    .groupBy(movimenti.prodottoId, movimenti.negozioId)
    .as("vendite");
  const richiesti = sql<number>`coalesce(${vendite.pezzi}, 0)`;

  const [perSettimana, perNegozio, perPiattaforma, piuVenduti, [magazzino], esauriti] =
    await Promise.all([
      db
        .select({ settimana, pezzi, incasso })
        .from(movimenti)
        .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
        .where(vendutoNelPeriodo)
        .groupBy(settimana),
      db
        .select({
          nome: negozi.citta,
          nuovo: incassoPer("nuovo"),
          usato: incassoPer("usato"),
        })
        .from(movimenti)
        .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
        .innerJoin(negozi, eq(negozi.id, movimenti.negozioId))
        .where(vendutoNelPeriodo)
        .groupBy(negozi.id)
        .orderBy(desc(incasso)),
      db
        .select({ nome: prodotti.piattaforma, valore: pezzi })
        .from(movimenti)
        .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
        .where(vendutoNelPeriodo)
        .groupBy(prodotti.piattaforma)
        .orderBy(desc(pezzi)),
      db
        .select({
          nome: prodotti.titolo,
          copertina: sql<string | null>`min(${prodotti.copertina})`,
          valore: pezzi,
        })
        .from(movimenti)
        .innerJoin(prodotti, eq(prodotti.id, movimenti.prodottoId))
        .where(vendutoNelPeriodo)
        .groupBy(prodotti.titolo)
        .orderBy(desc(pezzi), asc(prodotti.titolo))
        .limit(5),
      db
        .select({
          pezzi: sql<number>`coalesce(sum(${giacenze.quantita}), 0)::int`,
          valore: sql<number>`coalesce(sum(${giacenze.quantita} * ${prodotti.prezzoCentesimi}), 0)::float8 / 100`,
          esauriti: sql<number>`(count(*) filter (where ${giacenze.quantita} = 0))::int`,
        })
        .from(giacenze)
        .innerJoin(prodotti, eq(prodotti.id, giacenze.prodottoId)),
      db
        .select({
          prodottoId: prodotti.id,
          titolo: prodotti.titolo,
          piattaforma: prodotti.piattaforma,
          condizione: prodotti.condizione,
          negozioId: negozi.id,
          citta: negozi.citta,
          venduti: richiesti,
        })
        .from(giacenze)
        .innerJoin(prodotti, eq(prodotti.id, giacenze.prodottoId))
        .innerJoin(negozi, eq(negozi.id, giacenze.negozioId))
        .leftJoin(
          vendite,
          and(
            eq(vendite.prodottoId, giacenze.prodottoId),
            eq(vendite.negozioId, giacenze.negozioId),
          ),
        )
        .where(eq(giacenze.quantita, 0))
        .orderBy(desc(richiesti), asc(prodotti.titolo), asc(negozi.citta))
        .limit(10),
    ]);

  const trovate = new Map(perSettimana.map((r) => [r.settimana, r]));
  const giorno = new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

  return {
    incasso: perSettimana.reduce((totale, r) => totale + r.incasso, 0),
    pezziVenduti: perSettimana.reduce((totale, r) => totale + r.pezzi, 0),
    settimane: elencoSettimane().map((data) => ({
      nome: giorno.format(new Date(data)),
      incasso: trovate.get(data)?.incasso ?? 0,
      pezzi: trovate.get(data)?.pezzi ?? 0,
    })),
    perNegozio,
    perPiattaforma,
    piuVenduti,
    magazzino,
    esauriti,
  };
}
