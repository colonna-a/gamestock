import { db } from "@/db";
import { ripristinaDatiEsempio } from "@/db/dati-esempio";

// Chiamata ogni notte da Vercel (vercel.json), che manda CRON_SECRET da solo.
export async function GET(richiesta: Request) {
  const segreto = process.env.CRON_SECRET;
  if (!segreto || richiesta.headers.get("authorization") !== `Bearer ${segreto}`) {
    return new Response("Non autorizzato", { status: 401 });
  }
  return Response.json(await ripristinaDatiEsempio(db));
}
