import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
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

export const ruoli = ["commesso", "responsabile", "amministratore"] as const;
export type Ruolo = (typeof ruoli)[number];
export const ruolo = pgEnum("ruolo", ruoli);

// Tabelle dell'accesso. I nomi dei campi in inglese sono quelli richiesti da Better Auth.
const creato = () =>
  timestamp("creato_il", { withTimezone: true }).notNull().defaultNow();
const aggiornato = () =>
  timestamp("aggiornato_il", { withTimezone: true }).notNull().defaultNow();

export const utenti = pgTable("utenti", {
  id: text("id").primaryKey(),
  name: text("nome").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verificata").notNull().default(false),
  image: text("immagine"),
  ruolo: ruolo("ruolo").notNull().default("commesso"),
  createdAt: creato(),
  updatedAt: aggiornato(),
});

export const sessioni = pgTable(
  "sessioni",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("utente_id")
      .notNull()
      .references(() => utenti.id, { onDelete: "cascade" }),
    expiresAt: timestamp("scade_il", { withTimezone: true }).notNull(),
    ipAddress: text("indirizzo_ip"),
    userAgent: text("user_agent"),
    createdAt: creato(),
    updatedAt: aggiornato(),
  },
  (t) => [index("sessioni_utente_idx").on(t.userId)],
);

// Contiene la password, salvata solo come hash.
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("utente_id")
      .notNull()
      .references(() => utenti.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_scade_il", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_scade_il", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: creato(),
    updatedAt: aggiornato(),
  },
  (t) => [index("account_utente_idx").on(t.userId)],
);

export const verifiche = pgTable(
  "verifiche",
  {
    id: text("id").primaryKey(),
    identifier: text("identificativo").notNull(),
    value: text("valore").notNull(),
    expiresAt: timestamp("scade_il", { withTimezone: true }).notNull(),
    createdAt: creato(),
    updatedAt: aggiornato(),
  },
  (t) => [index("verifiche_identificativo_idx").on(t.identifier)],
);

// Conta i tentativi, per bloccare chi prova molte password di fila.
export const limitiRichieste = pgTable("limiti_richieste", {
  id: text("id").primaryKey(),
  key: text("chiave").notNull().unique(),
  count: integer("conteggio").notNull(),
  lastRequest: bigint("ultima_richiesta", { mode: "number" }).notNull(),
});
