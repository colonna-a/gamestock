const formatoPrezzo = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});
const formatoData = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Rome",
});

export const prezzo = (centesimi: number) => formatoPrezzo.format(centesimi / 100);
export const dataOra = (data: Date) => formatoData.format(data);

export const nomiMovimento = {
  carico: "Carico",
  vendita: "Vendita",
  ritiro_usato: "Ritiro usato",
  rettifica: "Rettifica",
} as const;

export const nomiMotivo = {
  inventario: "Inventario",
  danneggiato: "Danneggiato",
  smarrito: "Smarrito",
} as const;

export const nomiStatoGioco = {
  come_nuovo: "Come nuovo",
  buono: "Buono",
  rovinato: "Rovinato",
} as const;
