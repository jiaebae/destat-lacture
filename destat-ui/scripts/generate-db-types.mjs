import postgres from "postgres";
import { writeFile, rename } from "node:fs/promises";

// Project-scoped fallback when a Supabase Management API token is unavailable.
// Reads the real PostgreSQL schema; includes only the app's survey, answer and daily_visitor tables.
export async function generateDatabaseTypes(url) {
  const sql = postgres(url, { max: 1, prepare: false, connect_timeout: 10 });
  try {
    const columns = await sql`
      select table_name, column_name, data_type, is_nullable, column_default, is_identity, identity_generation
      from information_schema.columns
      where table_schema='public' and table_name in ('survey','answer','daily_visitor','daily_live_survey','daily_archived_survey') order by table_name, ordinal_position
    `;
    const tables = ["survey", "answer", "daily_visitor", "daily_live_survey", "daily_archived_survey"];
    const foreignKeys = await sql`select conname from pg_constraint where contype='f' and conrelid='public.answer'::regclass and confrelid='public.survey'::regclass`;
    if (tables.some(table => !columns.some(c => c.table_name === table))) throw new Error("survey/answer/daily_visitor/daily_live_survey/daily_archived_survey 테이블이 없습니다. 먼저 마이그레이션을 적용하세요.");
    const scalar = type => {
      if (["json", "jsonb"].includes(type)) return "Json";
      if (["smallint", "integer", "bigint", "numeric", "real", "double precision"].includes(type)) return "number";
      if (type === "boolean") return "boolean";
      if (["text", "character varying", "character", "timestamp with time zone", "timestamp without time zone", "date", "uuid"].includes(type)) return "string";
      throw new Error(`지원하지 않는 DB 타입: ${type}. SUPABASE_ACCESS_TOKEN을 설정해 공식 타입 생성을 사용하세요.`);
    };
    const definitions = tables.map(table => {
      const fields = columns.filter(c => c.table_name === table);
      const shape = mode => fields.map(c => {
        const optional = mode === "Update" || (mode === "Insert" && (c.column_default !== null || c.is_nullable === "YES" || c.is_identity === "YES"));
        const type = mode !== "Row" && c.identity_generation === "ALWAYS" ? "never" : scalar(c.data_type) + (c.is_nullable === "YES" ? " | null" : "");
        return `          ${JSON.stringify(c.column_name)}${optional ? "?" : ""}: ${type};`;
      }).join("\n");
      const relationships = table === "answer" && foreignKeys.length ? `[{ foreignKeyName: ${JSON.stringify(foreignKeys[0].conname)}; columns: ["survey_id"]; isOneToOne: false; referencedRelation: "survey"; referencedColumns: ["id"] }]` : "[]";
      return `      ${table}: {\n        Row: {\n${shape("Row")}\n        };\n        Insert: {\n${shape("Insert")}\n        };\n        Update: {\n${shape("Update")}\n        };\n        Relationships: ${relationships};\n      };`;
    }).join("\n");
    const output = `// Generated from live PostgreSQL columns by scripts/generate-db-types.mjs.\n// Scope: public.survey, public.answer, public.daily_visitor, public.daily_live_survey and public.daily_archived_survey. Use SUPABASE_ACCESS_TOKEN for full official types.\nexport type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];\nexport type Database = {\n  public: {\n    Tables: {\n${definitions}\n    };\n    Views: { [_ in never]: never };\n    Functions: { [_ in never]: never };\n    Enums: { [_ in never]: never };\n    CompositeTypes: { [_ in never]: never };\n  };\n};\n`;
    const path = "app/postgres/database.types.ts";
    await writeFile(`${path}.tmp`, output, "utf8");
    await rename(`${path}.tmp`, path);
    console.log("Live PostgreSQL schema → survey/answer/daily_visitor/daily_live_survey/daily_archived_survey TypeScript types generated");
  } finally { await sql.end(); }
}
