import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const condizione = pgEnum("condizione", ["nuovo", "usato"]);

export const tipoMovimento = pgEnum("tipo_movimento", [
  "carico",
  "vendita",
  "ritiro_usato",
  "rettifica",
]);

export const negozi = pgTable("negozi", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  nome: text("nome").notNull(),
  citta: text("citta").notNull(),
});

// Lo stesso gioco nuovo e usato sono due prodotti distinti, con prezzi diversi.
export const prodotti = pgTable(
  "prodotti",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    titolo: text("titolo").notNull(),
    piattaforma: text("piattaforma").notNull(),
    genere: text("genere").notNull(),
    descrizione: text("descrizione").notNull(),
    // Percorso dentro public/, per esempio /copertine/duomo-eterno.svg
    copertina: text("copertina"),
    condizione: condizione("condizione").notNull().default("nuovo"),
    // Prezzi in centesimi, per evitare errori di arrotondamento: 5999 = 59,99 €
    prezzoCentesimi: integer("prezzo_centesimi").notNull(),
  },
  (t) => [check("prezzo_non_negativo", sql`${t.prezzoCentesimi} >= 0`)],
);

// Quanti pezzi di un prodotto ci sono adesso in un negozio.
export const giacenze = pgTable(
  "giacenze",
  {
    negozioId: integer("negozio_id")
      .notNull()
      .references(() => negozi.id),
    prodottoId: integer("prodotto_id")
      .notNull()
      .references(() => prodotti.id),
    quantita: integer("quantita").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.negozioId, t.prodottoId] }),
    check("quantita_non_negativa", sql`${t.quantita} >= 0`),
  ],
);

// Storico: ogni riga è una variazione, positiva in entrata e negativa in uscita.
export const movimenti = pgTable("movimenti", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  negozioId: integer("negozio_id")
    .notNull()
    .references(() => negozi.id),
  prodottoId: integer("prodotto_id")
    .notNull()
    .references(() => prodotti.id),
  tipo: tipoMovimento("tipo").notNull(),
  variazione: integer("variazione").notNull(),
  creatoIl: timestamp("creato_il", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
