CREATE TYPE "public"."motivo_rettifica" AS ENUM('inventario', 'danneggiato', 'smarrito');--> statement-breakpoint
CREATE TYPE "public"."stato_gioco" AS ENUM('come_nuovo', 'buono', 'rovinato');--> statement-breakpoint
CREATE TYPE "public"."stato_ritiro" AS ENUM('in_attesa', 'completato', 'rifiutato');--> statement-breakpoint
CREATE TABLE "ritiri" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ritiri_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"negozio_id" integer NOT NULL,
	"prodotto_id" integer NOT NULL,
	"stato_gioco" "stato_gioco" NOT NULL,
	"completo" boolean NOT NULL,
	"valutazione_centesimi" integer NOT NULL,
	"stato" "stato_ritiro" NOT NULL,
	"creato_da" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"deciso_da" text,
	"deciso_il" timestamp with time zone,
	CONSTRAINT "valutazione_positiva" CHECK ("ritiri"."valutazione_centesimi" > 0)
);
--> statement-breakpoint
CREATE TABLE "variazioni_prezzo" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "variazioni_prezzo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"prodotto_id" integer NOT NULL,
	"precedente_centesimi" integer NOT NULL,
	"nuovo_centesimi" integer NOT NULL,
	"utente_id" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "movimenti" ADD COLUMN "prezzo_centesimi" integer;--> statement-breakpoint
ALTER TABLE "movimenti" ADD COLUMN "motivo" "motivo_rettifica";--> statement-breakpoint
ALTER TABLE "movimenti" ADD COLUMN "utente_id" text;--> statement-breakpoint
ALTER TABLE "ritiri" ADD CONSTRAINT "ritiri_negozio_id_negozi_id_fk" FOREIGN KEY ("negozio_id") REFERENCES "public"."negozi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ritiri" ADD CONSTRAINT "ritiri_prodotto_id_prodotti_id_fk" FOREIGN KEY ("prodotto_id") REFERENCES "public"."prodotti"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ritiri" ADD CONSTRAINT "ritiri_creato_da_utenti_id_fk" FOREIGN KEY ("creato_da") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ritiri" ADD CONSTRAINT "ritiri_deciso_da_utenti_id_fk" FOREIGN KEY ("deciso_da") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variazioni_prezzo" ADD CONSTRAINT "variazioni_prezzo_prodotto_id_prodotti_id_fk" FOREIGN KEY ("prodotto_id") REFERENCES "public"."prodotti"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variazioni_prezzo" ADD CONSTRAINT "variazioni_prezzo_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ritiri_stato_idx" ON "ritiri" USING btree ("stato");--> statement-breakpoint
CREATE INDEX "variazioni_prezzo_prodotto_idx" ON "variazioni_prezzo" USING btree ("prodotto_id");--> statement-breakpoint
ALTER TABLE "movimenti" ADD CONSTRAINT "movimenti_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "movimenti_creato_idx" ON "movimenti" USING btree ("creato_il");--> statement-breakpoint
-- I prezzi non sono mai cambiati finora: quello di oggi è quello di allora.
UPDATE "movimenti" SET "prezzo_centesimi" = "prodotti"."prezzo_centesimi" FROM "prodotti" WHERE "prodotti"."id" = "movimenti"."prodotto_id" AND "movimenti"."tipo" = 'vendita';--> statement-breakpoint
ALTER TABLE "movimenti" ADD CONSTRAINT "vendita_con_prezzo" CHECK ("movimenti"."tipo" <> 'vendita' or ("movimenti"."variazione" < 0 and "movimenti"."prezzo_centesimi" is not null));