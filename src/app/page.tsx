import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">GameStock</h1>
      <p className="max-w-md text-lg text-zinc-600 dark:text-zinc-400">
        Il gestionale per negozi di videogiochi: catalogo, magazzino e ritiro
        dell’usato.
      </p>
      <Link
        href="/catalogo"
        className="rounded-md bg-foreground px-5 py-2.5 font-medium text-background hover:opacity-90"
      >
        Apri il catalogo
      </Link>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Progetto in sviluppo
      </p>
    </main>
  );
}
