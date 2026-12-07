import { bigint, pgTable, serial, timestamp, uuid } from "drizzle-orm/pg-core";

export const dailyVisitor = pgTable("daily_visitor", {
  id: serial("id").primaryKey(),
  count: bigint("count", { mode: "number" }).default(0),
  day_start: timestamp("day_start").notNull().unique(),
}).enableRLS();

export const dailyLiveSurvey = pgTable("daily_live_survey", {
  id: serial("id").primaryKey(),
  count: bigint("count", { mode: "number" }).notNull().default(0),
  day_start: timestamp("day_start").notNull().unique(),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export const dailyArchivedSurvey = pgTable("daily_archived_survey", {
  id: serial("id").primaryKey(),
  count: bigint("count", { mode: "number" }).notNull().default(0),
  day_start: timestamp("day_start").notNull().unique(),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

// Idempotency only: random navigation IDs, no IP, wallet, or browser identity.
export const dailyVisitEvent = pgTable("daily_visit_event", {
  request_id: uuid("request_id").primaryKey(),
  day_start: timestamp("day_start").notNull(),
}).enableRLS();
