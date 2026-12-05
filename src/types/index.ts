import { z } from "zod";

export type WorkoutStatus = 'done' | 'not_done' | 'rest_day';
export type DietStatus = 'followed' | 'partially_followed' | 'not_followed';
export type CATStudyStatus = 'done' | 'not_done';
export type CATStudySection = 'Quant' | 'DILR' | 'VARC' | 'Mock/Analysis' | 'Multiple' | 'None';
export type WorkStatus = 'completed' | 'leave' | 'weekend' | 'not_scheduled';
export type ReadingStatus = 'done' | 'not_done';
export type NoFapStatus = 'maintained' | 'not_maintained' | 'prefer_not_to_record';

export interface DailyEntry {
  id: string;
  user_id: string;
  entry_date: string; // YYYY-MM-DD
  day_number: number; // 1 - 365
  
  // Habits
  workout_status: WorkoutStatus;
  workout_notes?: string | null;
  
  diet_status: DietStatus;
  diet_notes?: string | null;
  
  cat_study_status: CATStudyStatus;
  cat_study_minutes: number;
  cat_study_section: CATStudySection;
  cat_study_notes?: string | null;
  
  work_status: WorkStatus;
  work_notes?: string | null;
  
  reading_status: ReadingStatus;
  reading_minutes: number;
  reading_pages: number;
  reading_notes?: string | null;
  
  nofap_status: NoFapStatus;
  
  notes?: string | null;
  completion_percentage: number; // 0 - 100
  
  // Sync fields
  is_synced?: boolean;
  client_updated_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  email?: string | null;
  timezone: string;
  start_date?: string; // YYYY-MM-DD, defaults to START_DATE
  theme: 'light' | 'dark' | 'system';
  reminder_enabled: boolean;
  reminder_time: string;
  last_backup_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VocabularyProgress {
  id: string;
  user_id: string;
  word_id: string;
  is_learned: boolean;
  learned_at?: string | null;
  next_review_at?: string | null;
  review_stage: number; // 0: unlearned, 1: 1d, 2: 3d, 3: 7d, 4: 14d, 5: 30d, 6: mastered
  review_history: Array<{
    reviewed_at: string;
    result: 'remembered' | 'forgotten';
  }>;
  client_updated_at: string;
  created_at?: string;
  updated_at?: string;
}

export type SyncState = 'synced' | 'pending' | 'syncing' | 'offline' | 'error';

export interface OutboxMutation {
  id: string; // UUID or idempotent mutation key
  table: 'daily_entries' | 'vocabulary_progress' | 'profiles';
  action: 'insert' | 'update' | 'delete';
  record_id: string;
  payload: Record<string, any>;
  client_timestamp: string;
  retry_count: number;
  last_error?: string | null;
}

export interface BackupData {
  version: number;
  exported_at: string;
  app: string;
  user_id?: string;
  profile?: Profile;
  daily_entries: DailyEntry[];
  vocabulary_progress: VocabularyProgress[];
  date_metadata: {
    start_date: string;
    end_date: string;
    total_days: number;
    timezone: string;
  };
}

// Zod Validation Schemas
export const DailyEntrySchema = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().optional(),
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  day_number: z.number().int().min(1).max(365),
  workout_status: z.enum(['done', 'not_done', 'rest_day']),
  workout_notes: z.string().max(1000).nullable().optional(),
  diet_status: z.enum(['followed', 'partially_followed', 'not_followed']),
  diet_notes: z.string().max(1000).nullable().optional(),
  cat_study_status: z.enum(['done', 'not_done']),
  cat_study_minutes: z.number().int().min(0).max(1440),
  cat_study_section: z.enum(['Quant', 'DILR', 'VARC', 'Mock/Analysis', 'Multiple', 'None']),
  cat_study_notes: z.string().max(1000).nullable().optional(),
  work_status: z.enum(['completed', 'leave', 'weekend', 'not_scheduled']),
  work_notes: z.string().max(1000).nullable().optional(),
  reading_status: z.enum(['done', 'not_done']),
  reading_minutes: z.number().int().min(0).max(1440),
  reading_pages: z.number().int().min(0).max(5000),
  reading_notes: z.string().max(1000).nullable().optional(),
  nofap_status: z.enum(['maintained', 'not_maintained', 'prefer_not_to_record']),
  notes: z.string().max(3000).nullable().optional(),
  completion_percentage: z.number().min(0).max(100),
  client_updated_at: z.string().optional(),
});

export const BackupSchema = z.object({
  version: z.number().int().min(1),
  exported_at: z.string(),
  app: z.literal("365 — One Day at a Time"),
  user_id: z.string().optional(),
  profile: z.any().optional(),
  daily_entries: z.array(z.any()),
  vocabulary_progress: z.array(z.any()),
  date_metadata: z.object({
    start_date: z.string(),
    end_date: z.string(),
    total_days: z.number(),
    timezone: z.string(),
  }),
});
