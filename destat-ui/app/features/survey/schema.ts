import { bigint, boolean, integer, jsonb, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

export const survey = pgTable("survey", {
  id: text("id").primaryKey(),
  chain_id: integer("chain_id").notNull(),
  factory: text("factory").notNull(),
  tx_hash: text("tx_hash").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  target_number: text("target_number").notNull(),
  reward_amount: text("reward_amount").notNull(),
  questions: jsonb("questions").$type<{ question: string; options: string[] }[]>().notNull(),
  image: text("image").notNull(),
  owner: text("owner").notNull(),
  view: bigint("view", { mode: "number" }).notNull().default(0),
  finish: boolean("finish").notNull().default(false),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique("survey_chain_tx_unique").on(table.chain_id, table.tx_hash)]).enableRLS();

export const answer = pgTable("answer", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  answers: jsonb("answers").$type<number[]>().notNull(),
  survey_id: text("survey_id").notNull().references(() => survey.id),
}).enableRLS();
