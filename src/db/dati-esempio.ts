// Dati di esempio, con date sempre relative a oggi.
import { sql } from "drizzle-orm";
import { valutaRitiro } from "../lib/regole.ts";
import type { Database } from "../servizi/comune.ts";
import {
  giacenze,
  movimenti,
  negozi,
  prodotti,
  ritiri,
  sessioni,
  utenti,
  variazioniPrezzo,
} from "./schema.ts";

const PS5 = "PlayStation 5";
const XBOX = "Xbox Series X";
const SWITCH = "Nintendo Switch";
const PC = "PC";

type Gioco = {
  slug: string;
  titolo: string;
  piattaforma: string;
  genere: string;
  prezzo: number; // in centesimi
  usato?: number; // prezzo dell'usato, se lo vendiamo anche usato
  descrizione: string;
};

const giochi: Gioco[] = [
  { slug: "super-mauro-bros", titolo: "Super Mauro Bros", piattaforma: SWITCH, genere: "Platform", prezzo: 5999, usato: 3499, descrizione: "Un idraulico in ferie salta su tutto, tranne che sulle chiamate dei clienti." },
  { slug: "la-leggenda-di-zelma", titolo: "La Leggenda di Zelma: Fiato Corto", piattaforma: SWITCH, genere: "Avventura", prezzo: 6999, usato: 4499, descrizione: "Un regno immenso da esplorare a piedi. Dopo la prima salita serve già una pausa." },
  { slug: "gran-furto-motorino", titolo: "Gran Furto Motorino V", piattaforma: PS5, genere: "Azione", prezzo: 3999, usato: 1999, descrizione: "Tre criminali, un solo casco e la miscela sempre in riserva." },
  { slug: "fiffa-26", titolo: "FIFFA 26: Rigore Inesistente", piattaforma: PS5, genere: "Sport", prezzo: 7999, usato: 4999, descrizione: "Identico all'anno scorso, ma con simulazioni in area ancora più realistiche." },
  { slug: "call-of-divano", titolo: "Call of Divano: Modern Poltrona", piattaforma: XBOX, genere: "Sparatutto", prezzo: 7499, usato: 4299, descrizione: "La missione più dura: recuperare il telecomando senza alzarsi." },
  { slug: "minecrafritto", titolo: "Minecrafritto", piattaforma: PC, genere: "Sandbox", prezzo: 2999, descrizione: "Scava, costruisci, impana. Un mondo a cubetti da friggere in olio bollente." },
  { slug: "assassins-crick", titolo: "Assassin's Crick: Colpo della Strega", piattaforma: PS5, genere: "Azione", prezzo: 5999, usato: 2999, descrizione: "Un salto della fede, poi due settimane a letto con la borsa dell'acqua calda." },
  { slug: "dark-sola", titolo: "Dark Sòla", piattaforma: PC, genere: "Gioco di ruolo", prezzo: 4999, descrizione: "Sembrava un affare. SEI STATO FREGATO." },
  { slug: "the-last-of-bus", titolo: "The Last of Bus: Corsa Soppressa", piattaforma: PS5, genere: "Avventura", prezzo: 6999, usato: 3999, descrizione: "In un mondo in rovina, due sopravvissuti aspettano l'ultimo autobus. Non passa." },
  { slug: "red-dad-redemption", titolo: "Red Dad Redemption", piattaforma: XBOX, genere: "Avventura", prezzo: 4999, usato: 2499, descrizione: "Un papà paonazzo cavalca verso il tramonto: qualcuno ha toccato il termostato." },
  { slug: "the-uiccer-3", titolo: "The Uiccer 3: Caccia al Parcheggio", piattaforma: PC, genere: "Gioco di ruolo", prezzo: 3999, descrizione: "Duecento ore di gioco, di cui centonovanta passate a girare intorno all'isolato." },
  { slug: "ciabattapunk-2077", titolo: "Ciabattapunk 2077", piattaforma: PS5, genere: "Gioco di ruolo", prezzo: 4999, usato: 2499, descrizione: "Un futuro al neon in cui si esce di casa solo in ciabatte. E qualche bug sotto la suola." },
  { slug: "cod-of-war", titolo: "Cod of War: Il Merluzzo di Sparta", piattaforma: PS5, genere: "Azione", prezzo: 6999, descrizione: "Un merluzzo furioso, un'ascia e un figlio che non vuole mangiare il pesce." },
  { slug: "animal-croissant", titolo: "Animal Croissant: New Cornettons", piattaforma: SWITCH, genere: "Simulazione", prezzo: 5999, usato: 3999, descrizione: "Apri un bar su un'isola deserta e ripaga il mutuo un cornetto alla volta." },
  { slug: "pochimon", titolo: "Pochimon: Versione Spicciolo", piattaforma: SWITCH, genere: "Gioco di ruolo", prezzo: 5999, usato: 3799, descrizione: "Sono rimasti in pochi: acchiapparli tutti richiede circa dieci minuti." },
  { slug: "residence-evil", titolo: "Residence Evil: Riunione di Condominio", piattaforma: XBOX, genere: "Horror", prezzo: 5999, descrizione: "Millesimi, urla e quello del terzo piano. Vietato ai minori e agli inquilini." },
  { slug: "elden-ringhiera", titolo: "Elden Ringhiera", piattaforma: PC, genere: "Gioco di ruolo", prezzo: 5999, descrizione: "L'unico soulslike in cui, finalmente, non si cade di sotto." },
  { slug: "gran-turista-7", titolo: "Gran Turista 7: Tutto Esaurito", piattaforma: PS5, genere: "Guida", prezzo: 6999, usato: 3999, descrizione: "Oltre 400 auto, tutte ferme in coda al casello il primo sabato di agosto." },
  { slug: "tetrist", titolo: "Tetrist: Blocchi Emotivi", piattaforma: SWITCH, genere: "Puzzle", prezzo: 1999, descrizione: "Appena trovano il loro posto, spariscono. Portare i fazzoletti." },
  { slug: "alo-infinite", titolo: "Alò Infinite", piattaforma: XBOX, genere: "Sparatutto", prezzo: 4999, usato: 1999, descrizione: "Un supersoldato contro il nemico finale: il call center che chiama all'ora di cena." },
  { slug: "sonnic", titolo: "Sonnic: Il Riccio Stanco", piattaforma: SWITCH, genere: "Platform", prezzo: 3999, descrizione: "Poteva essere il più veloce del mondo. Ha rimandato la sveglia." },
  { slug: "metal-gel-solid", titolo: "Metal Gel Solid", piattaforma: PC, genere: "Azione", prezzo: 2999, descrizione: "Infiltrarsi senza farsi notare e senza spettinarsi. Tenuta extra forte." },
  { slug: "final-fantasma-vii", titolo: "Final Fantasma VII: Ultimo Davvero", piattaforma: PS5, genere: "Gioco di ruolo", prezzo: 7999, usato: 5499, descrizione: "Il capitolo finale della saga. Come i sei precedenti e i nove successivi." },
  { slug: "duomo-eterno", titolo: "Duomo Eterno", piattaforma: PC, genere: "Sparatutto", prezzo: 3999, descrizione: "Demoni, guglie e un restauro che va avanti dal 1386." },
];

const GIORNO = 24 * 60 * 60 * 1000;
const giorniFa = (n: number) => new Date(Date.now() - n * GIORNO);

// Da chiamare in una transazione: o si inserisce tutto, o niente.
export async function inserisciDatiEsempio(tx: Database) {
  const persone = await tx
    .select({ id: utenti.id, ruolo: utenti.ruolo })
    .from(utenti);
  const commesso = persone.find((p) => p.ruolo === "commesso")?.id ?? null;
  const responsabile = persone.find((p) => p.ruolo === "responsabile")?.id ?? null;

  const listaNegozi = await tx
    .insert(negozi)
    .values([
      { nome: "GameStock Navigli", citta: "Milano" },
      { nome: "GameStock Portici", citta: "Bologna" },
      { nome: "GameStock Trastevere", citta: "Roma" },
      { nome: "GameStock Vomero", citta: "Napoli" },
    ])
    .returning();

  const listaProdotti = await tx
    .insert(prodotti)
    .values(
      giochi.flatMap(({ slug, prezzo, usato, ...g }) => {
        const base = { ...g, copertina: `/copertine/${slug}.svg` };
        const nuovo = {
          ...base,
          condizione: "nuovo" as const,
          prezzoCentesimi: prezzo,
        };
        if (usato === undefined) return [nuovo];
        return [
          nuovo,
          { ...base, condizione: "usato" as const, prezzoCentesimi: usato },
        ];
      }),
    )
    .returning();

  // La giacenza è sempre la somma dei movimenti.
  const righeMovimenti: (typeof movimenti.$inferInsert)[] = [];
  const righeGiacenze: (typeof giacenze.$inferInsert)[] = [];

  listaNegozi.forEach((negozio, i) => {
    listaProdotti.forEach((prodotto, j) => {
      const chiavi = { negozioId: negozio.id, prodottoId: prodotto.id };
      const nuovo = prodotto.condizione === "nuovo";
      const entrata = nuovo ? 3 + ((i * 7 + j * 5) % 10) : 1 + ((i + j) % 3);
      const vendite = Math.min(entrata, (i * 3 + j * 2) % (nuovo ? 6 : 3));

      righeMovimenti.push({
        ...chiavi,
        tipo: nuovo ? "carico" : "ritiro_usato",
        variazione: entrata,
        prezzoCentesimi: nuovo
          ? null
          : valutaRitiro(prodotto.prezzoCentesimi, "buono", true),
        utenteId: nuovo ? responsabile : commesso,
        creatoIl: giorniFa(40 + ((i * 5 + j) % 20)),
      });
      for (let v = 0; v < vendite; v++) {
        righeMovimenti.push({
          ...chiavi,
          tipo: "vendita",
          variazione: -1,
          prezzoCentesimi: prodotto.prezzoCentesimi,
          utenteId: commesso,
          creatoIl: giorniFa(1 + ((i * 11 + j * 7 + v * 5) % 38)),
        });
      }
      righeGiacenze.push({ ...chiavi, quantita: entrata - vendite });
    });
  });

  righeMovimenti.sort((a, b) => +a.creatoIl! - +b.creatoIl!);
  await tx.insert(movimenti).values(righeMovimenti);
  await tx.insert(giacenze).values(righeGiacenze);

  // Tre ritiri da approvare e uno rifiutato: nessuno di questi muove il magazzino.
  const cari = listaProdotti
    .filter((p) => p.condizione === "usato" && p.prezzoCentesimi >= 4200)
    .slice(0, 4);
  await tx.insert(ritiri).values(
    cari.map((p, i) => ({
      negozioId: listaNegozi[i].id,
      prodottoId: p.id,
      statoGioco: "come_nuovo" as const,
      completo: true,
      valutazioneCentesimi: valutaRitiro(p.prezzoCentesimi, "come_nuovo", true),
      creatoDa: commesso,
      creatoIl: giorniFa(i + 0.2),
      ...(i < 3
        ? { stato: "in_attesa" as const }
        : { stato: "rifiutato" as const, decisoDa: responsabile, decisoIl: giorniFa(i) }),
    })),
  );

  // Qualche ribasso deciso prima delle vendite.
  await tx.insert(variazioniPrezzo).values(
    listaProdotti.slice(0, 6).map((p, i) => ({
      prodottoId: p.id,
      precedenteCentesimi: p.prezzoCentesimi + 500,
      nuovoCentesimi: p.prezzoCentesimi,
      utenteId: responsabile,
      creatoIl: giorniFa(62 + i),
    })),
  );

  return { prodotti: listaProdotti.length, movimenti: righeMovimenti.length };
}

// Cancella le operazioni fatte dai visitatori e rimette i dati di esempio.
// Gli utenti restano.
export async function ripristinaDatiEsempio(db: Database) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`truncate ${variazioniPrezzo}, ${ritiri}, ${movimenti}, ${giacenze}, ${prodotti}, ${negozi} restart identity`,
    );
    await tx.delete(sessioni).where(sql`${sessioni.expiresAt} < now()`);
    return inserisciDatiEsempio(tx);
  });
}
