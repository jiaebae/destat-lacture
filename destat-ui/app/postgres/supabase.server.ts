import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

export function getServerSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("서버의 SUPABASE_URL 및 SUPABASE_SERVICE_ROLE_KEY 설정을 확인해 주세요.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
