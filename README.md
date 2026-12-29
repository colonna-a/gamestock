# GameStock

[![Controlli](https://github.com/colonna-a/gamestock/actions/workflows/controlli.yml/badge.svg)](https://github.com/colonna-a/gamestock/actions/workflows/controlli.yml)

Gestionale per una catena di negozi di videogiochi: catalogo, magazzino e ritiro dell'usato.

**[Prova la demo](https://gamestock-the-real-one-truly.vercel.app)**: nella pagina di accesso puoi entrare con un clic come commesso o come responsabile. I dati tornano quelli di partenza ogni notte.

> Progetto dimostrativo. Non è collegato ad alcuna catena di negozi reale e i giochi sono parodie.

![Dashboard con incasso per settimana, quote per piattaforma, giochi più venduti e incasso per negozio](docs/dashboard.png)

| Magazzino | Ritiro dell'usato |
|---|---|
| ![Tabella del magazzino con ricerca, filtri ed esportazione](docs/magazzino.png) | ![Modulo di ritiro e ritiri da approvare](docs/ritiri.png) |

## Cosa si può fare

| | Commesso | Responsabile | Amministratore |
|---|:-:|:-:|:-:|
| Consultare catalogo, magazzino e movimenti | ✓ | ✓ | ✓ |
| Registrare vendite e carichi | ✓ | ✓ | ✓ |
| Ritirare un usato fino a 20 € | ✓ | ✓ | ✓ |
| Ritirare un usato oltre 20 € | con approvazione | ✓ | ✓ |
| Approvare i ritiri, correggere le giacenze | | ✓ | ✓ |
| Cambiare i prezzi e vederne lo storico | | ✓ | ✓ |
| Vedere la dashboard | | ✓ | ✓ |
| Vedere gli utenti | | | ✓ |

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, AG Grid, Chart.js, React Hook Form, Zod, Better Auth, Drizzle ORM, Postgres (Neon). Test con `node:test`, controlli con GitHub Actions, pubblicazione su Vercel.

## Scelte tecniche

- **L'ultimo pezzo si vende una volta sola.** Controllo della disponibilità e sottrazione avvengono in un solo `UPDATE`, nella stessa transazione che scrive il movimento. Un test lancia dieci vendite insieme su tre pezzi e verifica che ne riescano tre.
- **La giacenza è sempre la somma dei movimenti.** Nessuna operazione cambia una quantità senza lasciare una riga nello storico, con autore e data. I test ricontrollano questa regola dopo le operazioni di magazzino.
- **Ogni vendita ricorda il suo prezzo.** Cambiare il listino non modifica gli incassi passati.
- **Niente modifiche perse.** Prezzi e rettifiche partono dal valore visto a schermo: se nel frattempo è cambiato, l'operazione si ferma e lo dice.
- **I permessi si controllano sul server.** Nascondere un pulsante non basta: ogni azione ricontrolla accesso, ruolo e dati ricevuti, e la valutazione dell'usato si calcola sul server.
- **Le regole non dipendono da Next.js.** Stanno in `src/servizi` e ricevono il database come parametro, quindi si provano su un Postgres vero senza avviare l'app.
- **Prezzi in centesimi**, come numeri interi, per evitare errori di arrotondamento.

## Database

```mermaid
erDiagram
  negozi ||--o{ giacenze : ha
  prodotti ||--o{ giacenze : "presente in"
  negozi ||--o{ movimenti : registra
  prodotti ||--o{ movimenti : riguarda
  utenti |o--o{ movimenti : "autore di"
  negozi ||--o{ ritiri : riceve
  prodotti ||--o{ ritiri : riguarda
  utenti |o--o{ ritiri : "propone o decide"
  prodotti ||--o{ variazioni_prezzo : ha
  utenti |o--o{ variazioni_prezzo : "autore di"

  prodotti {
    text titolo
    enum condizione "nuovo, usato"
    int prezzo_centesimi
  }
  giacenze {
    int quantita "mai negativa"
  }
  movimenti {
    enum tipo "carico, vendita, ritiro_usato, rettifica"
    int variazione
    int prezzo_centesimi
  }
  ritiri {
    enum stato_gioco
    int valutazione_centesimi
    enum stato "in_attesa, completato, rifiutato"
  }
  variazioni_prezzo {
    int precedente_centesimi
    int nuovo_centesimi
  }
  utenti {
    enum ruolo "commesso, responsabile, amministratore"
  }
```

Le tabelle sono descritte in `src/db/schema.ts`. Dopo ogni modifica esegui `npm run db:generate` e poi `npm run db:migrate`.

## Avvio in locale

Sviluppato con Node.js 26.

1. Installa le dipendenze con `npm install`.
2. Crea un database Postgres su Neon, diverso da quello online.
3. Crea il file `.env.local`, escluso da git:
   - `DATABASE_URL`: la stringa di connessione al database di sviluppo.
   - `BETTER_AUTH_SECRET`: testo casuale di almeno 32 caratteri.
   - `PASSWORD_COMMESSO`, `PASSWORD_RESPONSABILE`, `PASSWORD_AMMINISTRATORE`: password degli utenti di prova, almeno 12 caratteri. Le prime due servono ai pulsanti di accesso rapido e si possono leggere nel codice della pagina; quella dell'amministratore non va mai mostrata.
4. Prepara il database, in quest'ordine: `npm run db:migrate`, `npm run db:seed:utenti`, `npm run db:seed`.
5. Avvia con `npm run dev` e apri http://localhost:3000.

Gli utenti sono `commesso@gamestock.example`, `responsabile@gamestock.example` e `amministratore@gamestock.example`. La registrazione pubblica è disattivata.

## Pubblicazione su Vercel

Variabili per l'ambiente **Production**: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `PASSWORD_COMMESSO`, `PASSWORD_RESPONSABILE` e `CRON_SECRET` (testo casuale di almeno 16 caratteri). Per **Preview** usa una `DATABASE_URL` diversa, quella di sviluppo.

- A ogni pubblicazione in produzione le migrazioni si applicano da sole (`vercel-build`).
- Ogni notte Vercel chiama `/api/ripristino`, che **cancella** prodotti, giacenze, movimenti, ritiri e variazioni di prezzo e rimette i dati di esempio. Senza `CRON_SECRET` non fa nulla.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Avvia l'app in sviluppo |
| `npm run build` | Crea la build di produzione |
| `npm start` | Avvia la build di produzione |
| `npm run lint` | Controlla il codice con ESLint |
| `npm run typecheck` | Controlla i tipi |
| `npm test` | Esegue i test su un Postgres temporaneo |
| `npm run db:generate` | Genera la migrazione SQL dallo schema |
| `npm run db:migrate` | Applica le migrazioni al database |
| `npm run db:seed` | Inserisce negozi, giochi e movimenti di esempio |
| `npm run db:seed:utenti` | Crea un utente di prova per ogni ruolo |
| `npm run db:studio` | Apre un'interfaccia per vedere i dati |
