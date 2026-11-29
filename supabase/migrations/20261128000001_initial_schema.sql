-- Migration: 001_initial_schema.sql
-- 365 — One Day at a Time
-- Database Schema for personal habit tracking & vocabulary mastery

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Function to manage updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark', 'system')),
  reminder_enabled BOOLEAN NOT NULL DEFAULT false,
  reminder_time TEXT NOT NULL DEFAULT '21:00',
  last_backup_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Vocabulary Words Table (Master reference, 365 curated records)
CREATE TABLE IF NOT EXISTS public.vocabulary_words (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  day_number INT NOT NULL UNIQUE CHECK (day_number >= 1 AND day_number <= 365),
  word TEXT NOT NULL,
  pronunciation TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  simple_definition TEXT NOT NULL,
  hindi_meaning TEXT NOT NULL,
  example_sentence TEXT NOT NULL,
  synonyms TEXT[] NOT NULL DEFAULT '{}',
  antonyms TEXT[] NOT NULL DEFAULT '{}',
  difficulty_level TEXT NOT NULL CHECK (difficulty_level IN ('easy', 'medium', 'advanced')),
  category TEXT NOT NULL CHECK (category IN ('CAT VARC', 'Interviews', 'Professional', 'Academic')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Daily Entries Table (User habit logs)
CREATE TABLE IF NOT EXISTS public.daily_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  day_number INT NOT NULL CHECK (day_number >= 1 AND day_number <= 365),
  
  -- Habit 1: Workout
  workout_status TEXT NOT NULL DEFAULT 'not_done' CHECK (workout_status IN ('done', 'not_done', 'rest_day')),
  workout_notes TEXT,
  
  -- Habit 2: Diet
  diet_status TEXT NOT NULL DEFAULT 'not_followed' CHECK (diet_status IN ('followed', 'partially_followed', 'not_followed')),
  diet_notes TEXT,
  
  -- Habit 3: CAT Study
  cat_study_status TEXT NOT NULL DEFAULT 'not_done' CHECK (cat_study_status IN ('done', 'not_done')),
  cat_study_minutes INT NOT NULL DEFAULT 0 CHECK (cat_study_minutes >= 0 AND cat_study_minutes <= 1440),
  cat_study_section TEXT NOT NULL DEFAULT 'None' CHECK (cat_study_section IN ('Quant', 'DILR', 'VARC', 'Mock/Analysis', 'Multiple', 'None')),
  cat_study_notes TEXT,
  
  -- Habit 4: Office/Work
  work_status TEXT NOT NULL DEFAULT 'completed' CHECK (work_status IN ('completed', 'leave', 'weekend', 'not_scheduled')),
  work_notes TEXT,
  
  -- Habit 5: Reading
  reading_status TEXT NOT NULL DEFAULT 'not_done' CHECK (reading_status IN ('done', 'not_done')),
  reading_minutes INT NOT NULL DEFAULT 0 CHECK (reading_minutes >= 0 AND reading_minutes <= 1440),
  reading_pages INT NOT NULL DEFAULT 0 CHECK (reading_pages >= 0 AND reading_pages <= 5000),
  reading_notes TEXT,
  
  -- Habit 6: Personal NoFap Goal (Private, non-judgmental)
  nofap_status TEXT NOT NULL DEFAULT 'prefer_not_to_record' CHECK (nofap_status IN ('maintained', 'not_maintained', 'prefer_not_to_record')),
  
  -- General Daily Notes
  notes TEXT,
  
  -- Fair Completion Percentage (calculated honestly)
  completion_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (completion_percentage >= 0.00 AND completion_percentage <= 100.00),
  
  -- Sync Metadata
  client_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT uq_user_entry_date UNIQUE (user_id, entry_date)
);

-- 4. Vocabulary Progress Table
CREATE TABLE IF NOT EXISTS public.vocabulary_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  word_id UUID NOT NULL REFERENCES public.vocabulary_words(id) ON DELETE CASCADE,
  is_learned BOOLEAN NOT NULL DEFAULT false,
  learned_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ,
  review_stage INT NOT NULL DEFAULT 0 CHECK (review_stage >= 0 AND review_stage <= 6),
  review_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  client_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT uq_user_word UNIQUE (user_id, word_id)
);

-- 5. Sync Metadata Table (Per device sync tracker & conflict management)
CREATE TABLE IF NOT EXISTS public.sync_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  client_version TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT uq_user_device UNIQUE (user_id, device_id)
);

-- Triggers for updated_at
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_daily_entries_updated_at ON public.daily_entries;
CREATE TRIGGER trg_daily_entries_updated_at
  BEFORE UPDATE ON public.daily_entries
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_vocabulary_progress_updated_at ON public.vocabulary_progress;
CREATE TRIGGER trg_vocabulary_progress_updated_at
  BEFORE UPDATE ON public.vocabulary_progress
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_sync_metadata_updated_at ON public.sync_metadata;
CREATE TRIGGER trg_sync_metadata_updated_at
  BEFORE UPDATE ON public.sync_metadata
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_date ON public.daily_entries(user_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_day ON public.daily_entries(user_id, day_number);
CREATE INDEX IF NOT EXISTS idx_vocabulary_progress_user ON public.vocabulary_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_progress_review ON public.vocabulary_progress(user_id, next_review_at);
CREATE INDEX IF NOT EXISTS idx_vocabulary_words_day ON public.vocabulary_words(day_number);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_metadata ENABLE ROW LEVEL SECURITY;

-- RLS Policies: profiles
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- RLS Policies: vocabulary_words (Public read for all authenticated users)
DROP POLICY IF EXISTS "Anyone authenticated can view vocabulary" ON public.vocabulary_words;
CREATE POLICY "Anyone authenticated can view vocabulary"
  ON public.vocabulary_words FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Anon can view vocabulary" ON public.vocabulary_words;
CREATE POLICY "Anon can view vocabulary"
  ON public.vocabulary_words FOR SELECT
  TO anon
  USING (true);

-- RLS Policies: daily_entries (Strict owner isolation)
DROP POLICY IF EXISTS "Users can view own daily entries" ON public.daily_entries;
CREATE POLICY "Users can view own daily entries"
  ON public.daily_entries FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own daily entries" ON public.daily_entries;
CREATE POLICY "Users can insert own daily entries"
  ON public.daily_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own daily entries" ON public.daily_entries;
CREATE POLICY "Users can update own daily entries"
  ON public.daily_entries FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own daily entries" ON public.daily_entries;
CREATE POLICY "Users can delete own daily entries"
  ON public.daily_entries FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies: vocabulary_progress (Strict owner isolation)
DROP POLICY IF EXISTS "Users can view own vocabulary progress" ON public.vocabulary_progress;
CREATE POLICY "Users can view own vocabulary progress"
  ON public.vocabulary_progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own vocabulary progress" ON public.vocabulary_progress;
CREATE POLICY "Users can insert own vocabulary progress"
  ON public.vocabulary_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own vocabulary progress" ON public.vocabulary_progress;
CREATE POLICY "Users can update own vocabulary progress"
  ON public.vocabulary_progress FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own vocabulary progress" ON public.vocabulary_progress;
CREATE POLICY "Users can delete own vocabulary progress"
  ON public.vocabulary_progress FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies: sync_metadata (Strict owner isolation)
DROP POLICY IF EXISTS "Users can view own sync metadata" ON public.sync_metadata;
CREATE POLICY "Users can view own sync metadata"
  ON public.sync_metadata FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own sync metadata" ON public.sync_metadata;
CREATE POLICY "Users can insert own sync metadata"
  ON public.sync_metadata FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own sync metadata" ON public.sync_metadata;
CREATE POLICY "Users can update own sync metadata"
  ON public.sync_metadata FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Automatic Profile Creation Trigger on Supabase Auth Sign Up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, timezone, theme)
  VALUES (
    NEW.id,
    NEW.email,
    'Asia/Kolkata',
    'light'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
