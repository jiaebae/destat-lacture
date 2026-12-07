import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
let connection: ReturnType<typeof postgres> | undefined;
export function getDatabase() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing");
  return connection ??= postgres(process.env.DATABASE_URL, {
    max: 3, prepare: false, connect_timeout: 10, idle_timeout: 20,
  });
}
