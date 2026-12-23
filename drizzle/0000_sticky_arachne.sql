CREATE TYPE "public"."condizione" AS ENUM('nuovo', 'usato');--> statement-breakpoint
CREATE TYPE "public"."tipo_movimento" AS ENUM('carico', 'vendita', 'ritiro_usato', 'rettifica');--> statement-breakpoint
CREATE TABLE "giacenze" (
	"negozio_id" integer NOT NULL,
	"prodotto_id" integer NOT NULL,
	"quantita" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "giacenze_negozio_id_prodotto_id_pk" PRIMARY KEY("negozio_id","prodotto_id"),
	CONSTRAINT "quantita_non_negativa" CHECK ("giacenze"."quantita" >= 0)
);
--> statement-breakpoint
CREATE TABLE "movimenti" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "movimenti_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"negozio_id" integer NOT NULL,
	"prodotto_id" integer NOT NULL,
	"tipo" "tipo_movimento" NOT NULL,
	"variazione" integer NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "negozi" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "negozi_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"nome" text NOT NULL,
	"citta" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prodotti" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "prodotti_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"titolo" text NOT NULL,
	"piattaforma" text NOT NULL,
	"condizione" "condizione" DEFAULT 'nuovo' NOT NULL,
	"prezzo_centesimi" integer NOT NULL,
	CONSTRAINT "prezzo_non_negativo" CHECK ("prodotti"."prezzo_centesimi" >= 0)
);
--> statement-breakpoint
ALTER TABLE "giacenze" ADD CONSTRAINT "giacenze_negozio_id_negozi_id_fk" FOREIGN KEY ("negozio_id") REFERENCES "public"."negozi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "giacenze" ADD CONSTRAINT "giacenze_prodotto_id_prodotti_id_fk" FOREIGN KEY ("prodotto_id") REFERENCES "public"."prodotti"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimenti" ADD CONSTRAINT "movimenti_negozio_id_negozi_id_fk" FOREIGN KEY ("negozio_id") REFERENCES "public"."negozi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimenti" ADD CONSTRAINT "movimenti_prodotto_id_prodotti_id_fk" FOREIGN KEY ("prodotto_id") REFERENCES "public"."prodotti"("id") ON DELETE no action ON UPDATE no action;