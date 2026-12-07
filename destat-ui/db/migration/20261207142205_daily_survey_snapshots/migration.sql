CREATE TABLE "daily_archived_survey" (
	"id" serial PRIMARY KEY,
	"count" bigint DEFAULT 0 NOT NULL,
	"day_start" timestamp NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_archived_survey" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "daily_live_survey" (
	"id" serial PRIMARY KEY,
	"count" bigint DEFAULT 0 NOT NULL,
	"day_start" timestamp NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_live_survey" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.snapshot_daily_surveys()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  snapshot_day timestamp := date_trunc('day', now() AT TIME ZONE 'Asia/Seoul');
  live_count bigint;
  archived_count bigint;
BEGIN
  SELECT count(*) FILTER (WHERE finish = false), count(*) FILTER (WHERE finish = true)
  INTO live_count, archived_count FROM public.survey;
  INSERT INTO public.daily_live_survey(day_start, count) VALUES (snapshot_day, live_count)
  ON CONFLICT (day_start) DO NOTHING;
  INSERT INTO public.daily_archived_survey(day_start, count) VALUES (snapshot_day, archived_count)
  ON CONFLICT (day_start) DO NOTHING;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.snapshot_daily_surveys() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.snapshot_daily_surveys() TO service_role;
--> statement-breakpoint
-- GMT 15:00 = Asia/Seoul 00:00. This job runs entirely inside PostgreSQL.
SELECT cron.schedule('destat-daily-survey-snapshots', '0 15 * * *', 'SELECT public.snapshot_daily_surveys();');
--> statement-breakpoint
-- Initial real snapshot; historical counts cannot be reconstructed.
SELECT public.snapshot_daily_surveys();
