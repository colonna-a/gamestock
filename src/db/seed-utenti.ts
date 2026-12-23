// Crea un utente di prova per ruolo. Si avvia con: npm run db:seed:utenti
// Le password si leggono da .env.local e nel database finisce solo l'hash.
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { drizzle } from "drizzle-orm/neon-serverless";
import { account, ruoli, utenti } from "./schema.ts";

const nomi = {
  commesso: "Carla Cartuccia",
  responsabile: "Remo Joypad",
  amministratore: "Ada Pixel",
};

const db = drizzle(process.env.DATABASE_URL!);

try {
  for (const ruolo of ruoli) {
    const variabile = `PASSWORD_${ruolo.toUpperCase()}`;
    const password = process.env[variabile];
    if (!password || password.length < 12) {
      throw new Error(`${variabile} manca in .env.local o ha meno di 12 caratteri`);
    }
    const hash = await hashPassword(password);
    const id = randomUUID();
    const email = `${ruolo}@gamestock.example`;

    await db.transaction(async (tx) => {
      const creati = await tx
        .insert(utenti)
        .values({ id, name: nomi[ruolo], email, emailVerified: true, ruolo })
        .onConflictDoNothing({ target: utenti.email })
        .returning();
      if (creati.length === 0) {
        console.log(`${email} esiste già: non modificato.`);
        return;
      }
      await tx.insert(account).values({
        id: randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: hash,
      });
      console.log(`Creato ${email}`);
    });
  }
} finally {
  await db.$client.end();
}
