-- Migration: Grant table-level privileges to authenticated & anon roles
-- RLS policies still enforce strict per-user owner isolation (auth.uid() = user_id)

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.vocabulary_words TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_entries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vocabulary_progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sync_metadata TO authenticated;
