"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function BottoneEsci() {
  const [stato, setStato] = useState<"pronto" | "attesa" | "errore">("pronto");

  async function esci() {
    setStato("attesa");
    const { error } = await authClient.signOut();
    if (error) return setStato("errore");
    // Ricarica completa, per non lasciare in memoria pagine riservate.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/accedi");
  }

  return (
    <button
      type="button"
      onClick={esci}
      disabled={stato === "attesa"}
      className="cursor-pointer hover:underline disabled:opacity-60"
    >
      {stato === "errore" ? "Riprova a uscire" : "Esci"}
    </button>
  );
}
