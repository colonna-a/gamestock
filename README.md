# GameStock

Gestionale per una catena di negozi di videogiochi: catalogo, magazzino e ritiro dell'usato.

> Progetto dimostrativo, in sviluppo. Non è collegato ad alcuna catena di negozi reale.

## Stack attuale

Next.js (App Router), React, TypeScript, Tailwind CSS, ESLint, Drizzle ORM, Postgres (Neon).

## Prima versione (in programma)

- [ ] Accesso con tre ruoli: commesso, responsabile, amministratore
- [ ] Dashboard
- [ ] Catalogo con modifica dei prezzi
- [ ] Magazzino con storico dei movimenti
- [ ] Ritiro dell'usato

## Avvio in locale

Sviluppato con Node.js 26.

```bash
npm install
npm run dev
```

Poi apri http://localhost:3000.

## Database

1. Crea un database Neon (da Vercel, sezione Storage).
2. Crea il file `.env.local` con la stringa di connessione: `DATABASE_URL="postgresql://..."`. Il file è escluso da git.
3. Crea le tabelle con `npm run db:migrate`.
4. Inserisci i dati di esempio con `npm run db:seed` (solo se il database è vuoto).

Le tabelle sono descritte in `src/db/schema.ts`. Dopo ogni modifica esegui `npm run db:generate` e poi `npm run db:migrate`.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Avvia l'app in sviluppo |
| `npm run build` | Crea la build di produzione |
| `npm start` | Avvia la build di produzione |
| `npm run lint` | Controlla il codice con ESLint |
| `npm run db:generate` | Genera la migrazione SQL dallo schema |
| `npm run db:migrate` | Applica le migrazioni al database |
| `npm run db:seed` | Inserisce negozi, giochi e movimenti di esempio |
| `npm run db:studio` | Apre un'interfaccia per vedere i dati |
