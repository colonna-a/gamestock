import "server-only";

// Servono ai pulsanti di accesso rapido e finiscono nel codice della pagina, dove
// chiunque può leggerle: solo utenti di prova,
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
