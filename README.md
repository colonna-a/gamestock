# GameStock

Gestionale per una catena di negozi di videogiochi: catalogo, magazzino e ritiro dell'usato.

> Progetto dimostrativo, in sviluppo. Non è collegato ad alcuna catena di negozi reale.

## Stack attuale

Next.js (App Router), React, TypeScript, Tailwind CSS, ESLint, Drizzle ORM, Postgres (Neon), Better Auth.

## Prima versione (in programma)

- [x] Accesso con tre ruoli: commesso, responsabile, amministratore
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

## Accesso

Ogni utente ha un ruolo: commesso, responsabile o amministratore. Il catalogo richiede l'accesso, la pagina `/dashboard` a responsabile e amministratore, la pagina `/utenti` è riservata all'amministratore. La registrazione pubblica è disattivata.

1. Aggiungi a `.env.local`:
   - `BETTER_AUTH_SECRET`: testo casuale di almeno 32 caratteri. Va impostato anche su Vercel.
   - `PASSWORD_COMMESSO`, `PASSWORD_RESPONSABILE`, `PASSWORD_AMMINISTRATORE`: password degli utenti di prova, almeno 12 caratteri. Servono al comando seguente; le prime due compaiono anche in chiaro nella pagina di accesso, sotto "Credenziali di prova". Per mostrarle online vanno impostate su Vercel; quella dell'amministratore non va mai mostrata.
2. Crea gli utenti di prova con `npm run db:seed:utenti`.

Gli utenti sono `commesso@gamestock.example`, `responsabile@gamestock.example` e `amministratore@gamestock.example`.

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
| `npm run db:seed:utenti` | Crea un utente di prova per ogni ruolo |
| `npm run db:studio` | Apre un'interfaccia per vedere i dati |
