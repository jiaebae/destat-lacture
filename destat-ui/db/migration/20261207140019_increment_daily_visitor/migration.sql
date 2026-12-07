CREATE OR REPLACE FUNCTION public.increment_daily_visitor(day timestamp)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.daily_visitor (day_start, count)
  VALUES (date_trunc('day', day), 1)
  ON CONFLICT (day_start)
  DO UPDATE SET count = COALESCE(daily_visitor.count, 0) + 1;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.increment_daily_visitor(timestamp) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.increment_daily_visitor(timestamp) TO service_role;
