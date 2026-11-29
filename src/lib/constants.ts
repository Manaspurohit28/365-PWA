export const APP_NAME = "365";
export const APP_TAGLINE = "One Day at a Time";
export const START_DATE = "2026-11-28";
export const END_DATE = "2027-11-27";
export const TOTAL_DAYS = 365;
export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const SPACING_INTERVALS_DAYS = [1, 3, 7, 14, 30];

export const WORKOUT_OPTIONS = [
  { value: 'done', label: 'Done', color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  { value: 'rest_day', label: 'Rest Day (N/A)', color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  { value: 'not_done', label: 'Not Done', color: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' },
] as const;

export const DIET_OPTIONS = [
  { value: 'followed', label: 'Followed', color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  { value: 'partially_followed', label: 'Partially Followed', color: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  { value: 'not_followed', label: 'Not Followed', color: 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' },
] as const;

export const CAT_SECTION_OPTIONS = [
  { value: 'Quant', label: 'Quant (QA)' },
  { value: 'DILR', label: 'DILR' },
  { value: 'VARC', label: 'VARC' },
  { value: 'Mock/Analysis', label: 'Mock / Analysis' },
  { value: 'Multiple', label: 'Multiple Sections' },
  { value: 'None', label: 'None' },
] as const;

export const WORK_OPTIONS = [
  { value: 'completed', label: 'Completed', color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  { value: 'weekend', label: 'Weekend (N/A)', color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  { value: 'leave', label: 'Leave / Holiday (N/A)', color: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  { value: 'not_scheduled', label: 'Not Scheduled (N/A)', color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
] as const;

export const NOFAP_OPTIONS = [
  { value: 'maintained', label: 'Maintained', color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  { value: 'not_maintained', label: 'Reset (No Shaming)', color: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  { value: 'prefer_not_to_record', label: 'Prefer Not to Record', color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
] as const;
