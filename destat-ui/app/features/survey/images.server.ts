import { getDatabase } from "~/postgres/db.server";
import { SURVEY_FACTORY } from "./constant";
import { appChain, rpcUrl } from "~/lib/chain";

// Only already-public image URLs are exposed; survey rows and owner data stay private.
export async function readSurveyImages() {
  const sql = getDatabase();
  const rows = await sql`select id, image from public.survey
    where chain_id=${appChain.id} and lower(factory)=${SURVEY_FACTORY.toLowerCase()}`;
  const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  if (!base) throw new Error("Image storage URL is missing");
  const prefix = `${base.replace(/\/$/, "")}/storage/v1/object/public/images/`;
  return Object.fromEntries(rows
    .filter(row => typeof row.image === "string" && row.image.startsWith(prefix))
    .map(row => [String(row.id).toLowerCase(), String(row.image)]));
}
