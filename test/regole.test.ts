import assert from "node:assert/strict";
import { test } from "node:test";
import { leggiPrezzo, schemaMovimento, schemaPrezzo, valutaRitiro } from "../src/lib/regole.ts";

test("la valutazione segue lo stato del gioco", () => {
  assert.equal(valutaRitiro(5000, "come_nuovo", true), 2500);
  assert.equal(valutaRitiro(5000, "buono", true), 2000);
  assert.equal(valutaRitiro(5000, "rovinato", true), 1250);
});

test("senza custodia o manuale la valutazione scende", () => {
  assert.equal(valutaRitiro(5000, "buono", false), 1500);
});

test("la valutazione è arrotondata ai 50 centesimi e mai nulla", () => {
  assert.equal(valutaRitiro(3499, "come_nuovo", true), 1750);
  assert.equal(valutaRitiro(99, "rovinato", false), 50);
});

test("i prezzi scritti a mano diventano centesimi", () => {
  assert.equal(leggiPrezzo("59,99"), 5999);
  assert.equal(leggiPrezzo(" 59.9 € "), 5990);
  assert.equal(leggiPrezzo("60"), 6000);
  for (const errato of ["", "-5", "5,999", "1.234,50", "abc"]) {
    assert.equal(leggiPrezzo(errato), null, errato);
  }
});

test("quantità e prezzi fuori misura sono rifiutati", () => {
  const riga = { negozioId: 1, prodottoId: 1 };
  assert.ok(schemaMovimento.safeParse({ ...riga, quantita: 1 }).success);
  for (const quantita of [0, -1, 1.5, 101, "1"]) {
    assert.ok(!schemaMovimento.safeParse({ ...riga, quantita }).success);
  }
  assert.ok(!schemaPrezzo.safeParse({ prodottoId: 1, attuale: 1, nuovo: 0 }).success);
});
