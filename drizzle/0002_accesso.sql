CREATE TYPE "public"."ruolo" AS ENUM('commesso', 'responsabile', 'amministratore');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"utente_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_scade_il" timestamp with time zone,
	"refresh_token_scade_il" timestamp with time zone,
	"scope" text,
	"password" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limiti_richieste" (
	"id" text PRIMARY KEY NOT NULL,
	"chiave" text NOT NULL,
	"conteggio" integer NOT NULL,
	"ultima_richiesta" bigint NOT NULL,
	CONSTRAINT "limiti_richieste_chiave_unique" UNIQUE("chiave")
);
--> statement-breakpoint
CREATE TABLE "sessioni" (
	"id" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"utente_id" text NOT NULL,
	"scade_il" timestamp with time zone NOT NULL,
	"indirizzo_ip" text,
	"user_agent" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessioni_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "utenti" (
	"id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"email" text NOT NULL,
	"email_verificata" boolean DEFAULT false NOT NULL,
	"immagine" text,
	"ruolo" "ruolo" DEFAULT 'commesso' NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utenti_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verifiche" (
	"id" text PRIMARY KEY NOT NULL,
	"identificativo" text NOT NULL,
	"valore" text NOT NULL,
	"scade_il" timestamp with time zone NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessioni" ADD CONSTRAINT "sessioni_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_utente_idx" ON "account" USING btree ("utente_id");--> statement-breakpoint
CREATE INDEX "sessioni_utente_idx" ON "sessioni" USING btree ("utente_id");--> statement-breakpoint
CREATE INDEX "verifiche_identificativo_idx" ON "verifiche" USING btree ("identificativo");