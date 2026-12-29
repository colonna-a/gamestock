// Regole del negozio, usate sia nel browser sia sul server.
import { z } from "zod";

export type StatoGioco = "come_nuovo" | "buono" | "rovinato";

// Quota del prezzo dell'usato che paghiamo al cliente.
const quote: Record<StatoGioco, number> = {
  come_nuovo: 0.5,
  buono: 0.4,
  rovinato: 0.25,
};
// Senza custodia o manuale si toglie un decimo del prezzo dell'usato.
const QUOTA_INCOMPLETO = 0.1;

// Oltre questa cifra il ritiro di un commesso va approvato.
export const SOGLIA_APPROVAZIONE = 2000;

export function valutaRitiro(
  prezzoUsato: number,
  statoGioco: StatoGioco,
  completo: boolean,
) {
  const quota = quote[statoGioco] - (completo ? 0 : QUOTA_INCOMPLETO);
  // Arrotondata ai 50 centesimi, mai meno di 50.
  return Math.max(50, Math.round((prezzoUsato * quota) / 50) * 50);
}

const id = z.int().positive();
const pezzi = z
  .int("Scrivi un numero intero")
  .min(1, "Almeno un pezzo")
  .max(100, "Al massimo 100 pezzi alla volta");

export const schemaMovimento = z.object({
  negozioId: id,
  prodottoId: id,
  quantita: pezzi,
});

export const schemaRettifica = z.object({
  negozioId: id,
  prodottoId: id,
  // Quella che si vedeva a schermo: se nel frattempo è cambiata, ci si ferma.
  attesa: z.int().min(0),
  contata: z
    .int("Scrivi un numero intero")
    .min(0, "Non può essere negativa")
    .max(9999, "Al massimo 9999 pezzi"),
  motivo: z.enum(["inventario", "danneggiato", "smarrito"]),
});

export const schemaRitiro = z.object({
  negozioId: id,
  prodottoId: id,
  statoGioco: z.enum(["come_nuovo", "buono", "rovinato"]),
  completo: z.boolean(),
});

export const schemaDecisione = z.object({ ritiroId: id, approva: z.boolean() });

export const schemaPrezzo = z.object({
  prodottoId: id,
  attuale: z.int().min(0),
  nuovo: z
    .int("Scrivi un prezzo valido")
    .min(99, "Il minimo è 0,99 €")
    .max(49999, "Il massimo è 499,99 €"),
});

// "59,99" o "59.99" diventa 5999. Restituisce null se non è un prezzo.
export function leggiPrezzo(testo: string) {
  const pulito = testo.trim().replace(/\s*€$/, "");
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(pulito)) return null;
  const [interi, decimali = ""] = pulito.split(/[.,]/);
  return Number(interi) * 100 + Number(decimali.padEnd(2, "0"));
}
