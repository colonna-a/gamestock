import type { ReactNode } from "react";
import { Intestazione } from "@/componenti/intestazione";

// Le pagine interne hanno il menu in alto; la login, fuori da qui, no.
export default function LayoutGestionale({ children }: { children: ReactNode }) {
  return (
    <>
      <Intestazione />
      {children}
    </>
  );
}
