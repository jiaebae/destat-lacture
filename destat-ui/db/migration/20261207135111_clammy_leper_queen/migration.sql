CREATE TABLE "daily_visitor" (
	"id" serial PRIMARY KEY,
	"count" bigint DEFAULT 0,
	"day_start" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_visitor" ENABLE ROW LEVEL SECURITY;