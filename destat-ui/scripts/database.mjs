import { config } from "dotenv";
import { spawnSync } from "node:child_process";
import { readFile, writeFile, rename } from "node:fs/promises";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
const command = process.argv[2];
try {
  if (command === "types") {
    const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const ref = process.env.SUPABASE_PROJECT_ID || (url ? new URL(url).hostname.split(".")[0] : "");
    if (!process.env.SUPABASE_ACCESS_TOKEN) {
      if (!process.env.DATABASE_URL) throw new Error("타입 생성에는 DATABASE_URL 또는 SUPABASE_ACCESS_TOKEN이 필요합니다.");
      const { generateDatabaseTypes } = await import("./generate-db-types.mjs");
      await generateDatabaseTypes(process.env.DATABASE_URL);
      process.exit(0);
    }
    if (!ref) throw new Error("SUPABASE_PROJECT_ID 또는 Supabase URL이 필요합니다.");
    const response = await fetch(`https://api.supabase.com/v1/projects/${encodeURIComponent(ref)}/types/typescript?included_schemas=public`, {
      headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` }, signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`Supabase 타입 생성 실패 (HTTP ${response.status}). 프로젝트와 계정 토큰을 확인해 주세요.`);
    const result = await response.json();
    if (typeof result.types !== "string" || !result.types.includes("export type Database") || !result.types.includes("survey:")) throw new Error("타입 응답에 survey 테이블이 없습니다. 먼저 마이그레이션을 적용하세요.");
    const path = "app/postgres/database.types.ts";
    await writeFile(`${path}.tmp`, result.types, "utf8");
    await rename(`${path}.tmp`, path);
    console.log("Supabase 실제 스키마에서 database.types.ts 생성 완료");
  } else if (command === "check") {
    for (const name of ["DATABASE_URL", "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_ACCESS_TOKEN"]) console.log(`${name}: ${process.env[name] ? "configured" : "missing"}`);
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (url && key) {
      const response = await fetch(`${url}/rest/v1/survey?select=id&limit=0`, { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
      console.log(`survey REST read: HTTP ${response.status}`);
      if (!response.ok) process.exitCode = 1;
    }
  } else if (command === "migrate" || command === "setup") {
    if (!process.env.DATABASE_URL) throw new Error(".env.local에 DATABASE_URL을 설정해 주세요. 값은 출력하지 않습니다.");
    if (command === "migrate") {
      const { readdir } = await import("node:fs/promises");
      const entries = await readdir("db/migration", { withFileTypes: true });
      if (!entries.some(entry => entry.isDirectory())) throw new Error("db/migration에 SQL 마이그레이션이 없습니다. 먼저 npm run db:generate를 실행하세요.");
      const pkg = JSON.parse(await readFile("node_modules/drizzle-kit/package.json", "utf8"));
      const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin["drizzle-kit"];
      const result = spawnSync(process.execPath, [`node_modules/drizzle-kit/${bin}`, "migrate"], { encoding: "utf8", env: process.env });
      if (result.status !== 0) throw new Error("마이그레이션 실패: DB 연결, 기존 스키마와 drizzle.config.ts를 확인하세요. 접속 정보 보호를 위해 원본 오류는 출력하지 않습니다.");
      const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, connect_timeout: 10 });
      try {
        const [row] = await sql`select to_regclass('public.survey') is not null as survey_exists, to_regclass('public.answer') is not null as answer_exists`;
        if (!row.survey_exists || !row.answer_exists) throw new Error("마이그레이션 명령은 종료했지만 실제 테이블이 없습니다. drizzle.config.ts의 out 경로를 확인하세요.");
        console.log("Drizzle migration completed; survey and answer tables verified");
      } finally { await sql.end(); }
    } else {
      throw new Error("공개 버킷·익명 읽기 설정은 사용자 요청으로 보류되어 있습니다. db/setup.sql은 적용하지 않았습니다.");
    }
  } else throw new Error("사용법: npm run db:check | db:migrate | db:setup | db:types");
} catch (error) {
  const message = error instanceof Error ? error.message : "Database operation failed";
  console.error(/(postgres(ql)?:\/\/|password|token=)/i.test(message) ? "DB 요청 실패. 접속 정보와 네트워크를 확인하세요." : message);
  process.exitCode = 1;
}
