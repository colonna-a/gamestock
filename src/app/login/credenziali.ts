import "server-only";

// Chiunque apra la pagina di accesso vede queste password: solo utenti di prova,
// mai l'amministratore. Senza le variabili d'ambiente l'elenco è vuoto.
export const leggiCredenziali = () =>
  [
    { ruolo: "Commesso", password: process.env.PASSWORD_COMMESSO },
    { ruolo: "Responsabile", password: process.env.PASSWORD_RESPONSABILE },
  ].flatMap(({ ruolo, password }) =>
    password
      ? [{ ruolo, email: `${ruolo.toLowerCase()}@gamestock.example`, password }]
      : [],
  );

export type Credenziale = ReturnType<typeof leggiCredenziali>[number];
