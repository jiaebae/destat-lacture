-- Run after Drizzle migrations. Server verifies the creator's wallet signature.
ALTER TABLE public.survey ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.survey TO anon, authenticated;
GRANT ALL ON public.survey TO service_role;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'survey' AND policyname = 'survey_public_read') THEN
    CREATE POLICY survey_public_read ON public.survey FOR SELECT TO anon, authenticated USING (true);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
-- Uploads use a server-only key; no anonymous storage write policy is needed.
NOTIFY pgrst, 'reload schema';
