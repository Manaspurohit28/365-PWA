-- Migration: Add custom start_date to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS start_date DATE NOT NULL DEFAULT '2026-11-28';
