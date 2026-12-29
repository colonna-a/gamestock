"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

// Finestra sopra la pagina: il browser gestisce già Esc e il focus.
export function Finestra(props: {
  titolo: string;
  nota?: string;
  chiudi: () => void;
  children: ReactNode;
}) {
  const finestra = useRef<HTMLDialogElement>(null);
  const idTitolo = useId();

  useEffect(() => {
    const elemento = finestra.current;
    elemento?.showModal();
    return () => elemento?.close();
  }, []);

  return (
    <dialog
      ref={finestra}
      aria-labelledby={idTitolo}
      onCancel={(evento) => {
        evento.preventDefault();
        props.chiudi();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-griglia bg-rilievo p-5 text-foreground shadow-xl backdrop:bg-black/60 sm:p-6"
    >
      <h2 id={idTitolo} className="text-xl font-semibold tracking-tight">
        {props.titolo}
      </h2>
      {props.nota && (
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{props.nota}</p>
      )}
      {props.children}
    </dialog>
  );
}
