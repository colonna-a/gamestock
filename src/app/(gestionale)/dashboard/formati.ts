const formatoEuro = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  useGrouping: "always",
});
const formatoNumero = new Intl.NumberFormat("it-IT");
const formatoPercentuale = new Intl.NumberFormat("it-IT", {
  style: "percent",
  maximumFractionDigits: 0,
});

export const euro = (valore: number) => formatoEuro.format(valore);
export const numero = (valore: number) => formatoNumero.format(valore);
export const percentuale = (valore: number) => formatoPercentuale.format(valore);
