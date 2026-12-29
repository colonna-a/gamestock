import "server-only";

// Chiunque apra la pagina di accesso vede queste password: solo utenti di prova,
// mai l'amministratore. Senza le variabili d'ambiente il riquadro non compare.
export function CredenzialiProva() {
  const credenziali = [
    {
      ruolo: "Commesso",
      email: "commesso@gamestock.example",
      password: process.env.PASSWORD_COMMESSO,
    },
    {
      ruolo: "Responsabile",
      email: "responsabile@gamestock.example",
      password: process.env.PASSWORD_RESPONSABILE,
    },
  ].filter((c) => c.password);

  if (credenziali.length === 0) return null;

  return (
    <details className="relative mt-6 text-sm">
      <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-2 underline underline-offset-4 [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full border border-current text-xs font-semibold"
        >
          ?
        </span>
        Credenziali di prova
      </summary>
      <div className="absolute inset-x-0 top-full z-10 mt-2 flex flex-col gap-4 rounded-md border border-zinc-300 bg-background p-4 shadow-lg dark:border-zinc-700">
        {credenziali.map(({ ruolo, email, password }) => (
          <div key={ruolo}>
            <p className="font-medium">{ruolo}</p>
            {/* select-all: un clic seleziona tutto il testo da copiare. */}
            <p className="mt-1 font-mono text-xs break-all select-all">{email}</p>
            <p className="mt-1 font-mono text-xs break-all select-all">{password}</p>
          </div>
        ))}
      </div>
    </details>
  );
}
