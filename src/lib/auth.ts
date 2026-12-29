import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import {
  account,
  limitiRichieste,
  ruoli,
  sessioni,
  utenti,
  verifiche,
} from "@/db/schema";

const suVercel = Boolean(process.env.VERCEL);

// Gli indirizzi da cui si può accedere. Vercel fornisce quelli delle anteprime.
const host = suVercel
  ? [
      "gamestock-the-real-one-truly.vercel.app",
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.VERCEL_BRANCH_URL,
      process.env.VERCEL_URL,
    ].filter((h) => h !== undefined)
  : ["localhost:*"];

export const auth = betterAuth({
  appName: "GameStock",
  baseURL: { allowedHosts: host, protocol: suVercel ? "https" : "http" },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: utenti,
      session: sessioni,
      account,
      verification: verifiche,
      rateLimit: limitiRichieste,
    },
  }),
  // Nessuna registrazione pubblica: gli utenti si creano con npm run db:seed:utenti
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      // input: false impedisce a un utente di cambiarsi il ruolo dal browser.
      ruolo: { type: [...ruoli], defaultValue: "commesso", input: false },
    },
  },
  // Dopo 12 ore bisogna accedere di nuovo.
  session: { expiresIn: 60 * 60 * 12, disableSessionRefresh: true },
  // Gli utenti di prova sono condivisi: nessuno deve poter cambiare password o
  // nome, né vedere e chiudere le sessioni degli altri visitatori.
  disabledPaths: [
    "/change-password",
    "/change-email",
    "/update-user",
    "/delete-user",
    "/list-sessions",
    "/revoke-session",
    "/revoke-sessions",
    "/revoke-other-sessions",
  ],
  rateLimit: { storage: "database" },
  advanced: { useSecureCookies: suVercel },
});
