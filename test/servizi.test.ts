import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { and, count, eq, sql } from "drizzle-orm";
import { ripristinaDatiEsempio } from "../src/db/dati-esempio.ts";
import {
  giacenze,
  movimenti,
  negozi,
  prodotti,
  ritiri,
  utenti,
  variazioniPrezzo,
  type Ruolo,
} from "../src/db/schema.ts";
import { ErroreOperazione } from "../src/servizi/comune.ts";
import {
  registraCarico,
  registraVendita,
  rettificaGiacenza,
} from "../src/servizi/magazzino.ts";
import { cambiaPrezzo } from "../src/servizi/prezzi.ts";
import { creaRitiro, decidiRitiro } from "../src/servizi/ritiri.ts";
import { apriDatabase } from "./database.ts";

let aperto: Awaited<ReturnType<typeof apriDatabase>>;
let db: typeof aperto.db;
let negozioId: number;
let nuovo: number;
let usato: number;

const autore = (ruolo: Ruolo) => ({ id: ruolo, ruolo });
const commesso = autore("commesso");
const responsabile = autore("responsabile");

async function pezzi(prodottoId: number) {
  const [riga] = await db
    .select()
    .from(giacenze)
    .where(and(eq(giacenze.prodottoId, prodottoId), eq(giacenze.negozioId, negozioId)));
  return riga?.quantita ?? 0;
}

// La regola che tiene insieme il magazzino: giacenza = somma dei movimenti.
async function righeSballate() {
  const somme = db
    .select({
      negozioId: movimenti.negozioId,
      prodottoId: movimenti.prodottoId,
      totale: sql<number>`sum(${movimenti.variazione})::int`.as("totale"),
    })
    .from(movimenti)
    .groupBy(movimenti.negozioId, movimenti.prodottoId)
    .as("somme");
  return db
    .select()
    .from(giacenze)
    .fullJoin(
      somme,
      and(
        eq(somme.negozioId, giacenze.negozioId),
        eq(somme.prodottoId, giacenze.prodottoId),
      ),
    )
    .where(sql`${giacenze.quantita} is distinct from ${somme.totale}`);
}

before(async () => {
  aperto = await apriDatabase();
  db = aperto.db;
});
after(() => aperto?.chiudi());

beforeEach(async () => {
  await db.execute(
    sql`truncate ${variazioniPrezzo}, ${ritiri}, ${movimenti}, ${giacenze}, ${prodotti}, ${negozi}, ${utenti} restart identity cascade`,
  );
  await db.insert(utenti).values(
    (["commesso", "responsabile"] as const).map((ruolo) => ({
      id: ruolo,
      name: ruolo,
      email: `${ruolo}@prova.example`,
      ruolo,
    })),
  );
  [{ id: negozioId }] = await db
    .insert(negozi)
    .values({ nome: "Prova", citta: "Prova" })
    .returning();
  const base = { titolo: "Gioco", piattaforma: "PC", genere: "Puzzle", descrizione: "" };
  [{ id: nuovo }, { id: usato }] = await db
    .insert(prodotti)
    .values([
      { ...base, condizione: "nuovo", prezzoCentesimi: 5000 },
      { ...base, condizione: "usato", prezzoCentesimi: 4500 },
    ])
    .returning();
  await registraCarico(db, commesso, { negozioId, prodottoId: nuovo, quantita: 3 });
});

describe("vendite", () => {
  test("una vendita toglie i pezzi e salva prezzo e autore", async () => {
    const esito = await registraVendita(db, commesso, {
      negozioId,
      prodottoId: nuovo,
      quantita: 2,
    });
    assert.deepEqual(esito, { totale: 10000, rimasti: 1 });
    const [vendita] = await db
      .select()
      .from(movimenti)
      .where(eq(movimenti.tipo, "vendita"));
    assert.equal(vendita.variazione, -2);
    assert.equal(vendita.prezzoCentesimi, 5000);
    assert.equal(vendita.utenteId, "commesso");
    assert.deepEqual(await righeSballate(), []);
  });

  test("non si vende più di quanto c'è", async () => {
    await assert.rejects(
      registraVendita(db, commesso, { negozioId, prodottoId: nuovo, quantita: 4 }),
      ErroreOperazione,
    );
    assert.equal(await pezzi(nuovo), 3);
    assert.deepEqual(await righeSballate(), []);
  });

  test("dieci vendite insieme con tre pezzi: ne riescono tre", async () => {
    const esiti = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        registraVendita(db, commesso, { negozioId, prodottoId: nuovo, quantita: 1 }),
      ),
    );
    assert.equal(esiti.filter((e) => e.status === "fulfilled").length, 3);
    for (const e of esiti) {
      if (e.status === "rejected") assert.ok(e.reason instanceof ErroreOperazione, e.reason);
    }
    assert.equal(await pezzi(nuovo), 0);
    assert.deepEqual(await righeSballate(), []);
  });

  test("un cambio di prezzo non tocca le vendite passate", async () => {
    await registraVendita(db, commesso, { negozioId, prodottoId: nuovo, quantita: 1 });
    await cambiaPrezzo(db, responsabile, { prodottoId: nuovo, attuale: 5000, nuovo: 3000 });
    await registraVendita(db, commesso, { negozioId, prodottoId: nuovo, quantita: 1 });
    const vendite = await db
      .select({ prezzo: movimenti.prezzoCentesimi })
      .from(movimenti)
      .where(eq(movimenti.tipo, "vendita"))
      .orderBy(movimenti.id);
    assert.deepEqual(vendite, [{ prezzo: 5000 }, { prezzo: 3000 }]);
  });
});

describe("magazzino", () => {
  test("l'usato non si carica come il nuovo", async () => {
    await assert.rejects(
      registraCarico(db, responsabile, { negozioId, prodottoId: usato, quantita: 1 }),
      ErroreOperazione,
    );
  });

  test("solo un responsabile corregge la giacenza", async () => {
    const dati = {
      negozioId,
      prodottoId: nuovo,
      attesa: 3,
      contata: 1,
      motivo: "smarrito" as const,
    };
    await assert.rejects(rettificaGiacenza(db, commesso, dati), ErroreOperazione);
    assert.equal(await pezzi(nuovo), 3);
    await rettificaGiacenza(db, responsabile, dati);
    assert.equal(await pezzi(nuovo), 1);
    assert.deepEqual(await righeSballate(), []);
  });

  test("la rettifica si ferma se la giacenza è cambiata nel frattempo", async () => {
    await registraVendita(db, commesso, { negozioId, prodottoId: nuovo, quantita: 1 });
    await assert.rejects(
      rettificaGiacenza(db, responsabile, {
        negozioId,
        prodottoId: nuovo,
        attesa: 3,
        contata: 5,
        motivo: "inventario",
      }),
      ErroreOperazione,
    );
    assert.equal(await pezzi(nuovo), 2);
  });
});

describe("ritiri", () => {
  const proposta = (completo = true) => ({
    negozioId,
    prodottoId: usato,
    statoGioco: "come_nuovo" as const,
    completo,
  });

  test("sotto la soglia il commesso ritira subito", async () => {
    const ritiro = await creaRitiro(db, commesso, proposta(false));
    assert.equal(ritiro.valutazioneCentesimi, 1800);
    assert.equal(ritiro.stato, "completato");
    assert.equal(await pezzi(usato), 1);
    assert.deepEqual(await righeSballate(), []);
  });

  test("sopra la soglia aspetta, e il commesso non può approvare", async () => {
    const ritiro = await creaRitiro(db, commesso, proposta());
    assert.equal(ritiro.stato, "in_attesa");
    assert.equal(await pezzi(usato), 0);
    await assert.rejects(
      decidiRitiro(db, commesso, { ritiroId: ritiro.id, approva: true }),
      ErroreOperazione,
    );
    assert.equal(await pezzi(usato), 0);
  });

  test("due approvazioni insieme caricano un pezzo solo", async () => {
    const { id: ritiroId } = await creaRitiro(db, commesso, proposta());
    const esiti = await Promise.allSettled([
      decidiRitiro(db, responsabile, { ritiroId, approva: true }),
      decidiRitiro(db, responsabile, { ritiroId, approva: true }),
    ]);
    assert.equal(esiti.filter((e) => e.status === "fulfilled").length, 1);
    assert.equal(await pezzi(usato), 1);
    assert.deepEqual(await righeSballate(), []);
  });

  test("un ritiro rifiutato non entra in magazzino", async () => {
    const { id: ritiroId } = await creaRitiro(db, commesso, proposta());
    await decidiRitiro(db, responsabile, { ritiroId, approva: false });
    assert.equal(await pezzi(usato), 0);
  });

  test("un gioco nuovo non si ritira", async () => {
    await assert.rejects(
      creaRitiro(db, responsabile, { ...proposta(), prodottoId: nuovo }),
      ErroreOperazione,
    );
  });
});

describe("prezzi", () => {
  test("il cambio resta nello storico", async () => {
    await cambiaPrezzo(db, responsabile, { prodottoId: nuovo, attuale: 5000, nuovo: 4500 });
    const [riga] = await db.select().from(variazioniPrezzo);
    assert.equal(riga.precedenteCentesimi, 5000);
    assert.equal(riga.nuovoCentesimi, 4500);
    assert.equal(riga.utenteId, "responsabile");
  });

  test("il commesso non può cambiarlo", async () => {
    await assert.rejects(
      cambiaPrezzo(db, commesso, { prodottoId: nuovo, attuale: 5000, nuovo: 100 }),
      ErroreOperazione,
    );
    assert.equal(await db.$count(variazioniPrezzo), 0);
  });

  test("di due cambi insieme ne passa uno", async () => {
    const esiti = await Promise.allSettled([
      cambiaPrezzo(db, responsabile, { prodottoId: nuovo, attuale: 5000, nuovo: 4000 }),
      cambiaPrezzo(db, responsabile, { prodottoId: nuovo, attuale: 5000, nuovo: 3000 }),
    ]);
    assert.equal(esiti.filter((e) => e.status === "fulfilled").length, 1);
    assert.equal(await db.$count(variazioniPrezzo), 1);
  });
});

test("il ripristino riporta i dati di partenza", async () => {
  await ripristinaDatiEsempio(db);
  const conta = async () =>
    (await db.select({ n: count() }).from(movimenti))[0].n;
  const partenza = await conta();
  assert.deepEqual(await righeSballate(), []);

  const [riga] = await db.select().from(giacenze).where(sql`${giacenze.quantita} > 0`).limit(1);
  await registraVendita(db, commesso, { ...riga, quantita: 1 });
  assert.equal(await conta(), partenza + 1);

  await ripristinaDatiEsempio(db);
  assert.equal(await conta(), partenza);
  assert.equal(await db.$count(utenti), 2);
  assert.deepEqual(await righeSballate(), []);
});
