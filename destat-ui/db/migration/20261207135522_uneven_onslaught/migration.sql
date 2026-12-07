CREATE TABLE "daily_visit_event" (
	"request_id" uuid PRIMARY KEY,
	"day_start" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_visit_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "daily_visitor" ADD CONSTRAINT "daily_visitor_day_start_key" UNIQUE("day_start");