"use client";

import { useEffect, useState, useTransition } from "react";
import { repository } from "@/lib/db/repository";
import { DailyEntry, WorkoutStatus, DietStatus, CATStudyStatus, CATStudySection, WorkStatus, ReadingStatus, NoFapStatus } from "@/types";
import { getTodayDateString, getDayNumber, formatDateDisplay, getDateForDayNumber } from "@/lib/date-utils";
import { calculateDailyCompletion } from "@/lib/completion";
import { getWordForDate, VocabularyWord } from "@/lib/vocab";
import { DEFAULT_TIMEZONE, WORKOUT_OPTIONS, DIET_OPTIONS, CAT_SECTION_OPTIONS, WORK_OPTIONS, NOFAP_OPTIONS } from "@/lib/constants";
import { 
  Dumbbell, 
  Utensils, 
  GraduationCap, 
  Briefcase, 
  BookOpen, 
  ShieldCheck, 
  ChevronLeft, 
  ChevronRight, 
  Calendar as CalendarIcon, 
  Check, 
  HelpCircle,
  Sparkles,
  Info
} from "lucide-react";
import confetti from "canvas-confetti";
import { clsx } from "clsx";

export function TodayView({ initialDate }: { initialDate?: string }) {
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [currentDateStr, setCurrentDateStr] = useState<string>(() => initialDate || "2026-11-28");
  const [todayActualStr, setTodayActualStr] = useState<string>(() => initialDate || "2026-11-28");
  const [entry, setEntry] = useState<DailyEntry | null>(null);
  const [vocabWord, setVocabWord] = useState<VocabularyWord>(() => getWordForDate(initialDate || "2026-11-28"));
  const [isLearned, setIsLearned] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [showNotesDrawer, setShowNotesDrawer] = useState<boolean>(false);

  // Load user profile & entry
  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      const tz = p?.timezone || DEFAULT_TIMEZONE;
      setTimezone(tz);
      const today = getTodayDateString(tz);
      setTodayActualStr(today);
      if (!initialDate) {
        setCurrentDateStr(today);
      }
    });
    return () => {
      mounted = false;
    };
  }, [initialDate]);

  // Load entry for currentDateStr
  useEffect(() => {
    let mounted = true;
    setIsLoading(true);

    const loadData = async () => {
      const data = await repository.getEntryByDate(currentDateStr);
      const word = getWordForDate(currentDateStr);
      const progress = await repository.getVocabularyProgress(word.id);

      if (!mounted) return;
      setEntry(data);
      setVocabWord(word);
      setIsLearned(progress?.is_learned ?? false);
      setNotes(data?.notes ?? "");
      setIsLoading(false);
    };

    loadData();
    return () => {
      mounted = false;
    };
  }, [currentDateStr]);

  const dayNumber = getDayNumber(currentDateStr);

  const isViewingToday = currentDateStr === todayActualStr;

  // Completion calculation
  const completion = calculateDailyCompletion(entry || { entry_date: currentDateStr });

  // Update habit field helper
  const updateHabit = async (patch: Partial<DailyEntry>) => {
    const updated = await repository.saveEntry({
      ...entry,
      entry_date: currentDateStr,
      day_number: dayNumber > 0 ? dayNumber : 1,
      ...patch,
    });
    setEntry(updated);

    // Subtle celebration when hitting 100% completion
    if (updated.completion_percentage >= 100 && (entry?.completion_percentage ?? 0) < 100) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.8 },
        colors: ["#10b981", "#38bdf8", "#f59e0b"],
      });
    }
  };

  const handleDateChange = (newDateStr: string) => {
    const newDay = getDayNumber(newDateStr);
    if (newDay >= 1 && newDay <= 365) {
      setCurrentDateStr(newDateStr);
    }
  };

  const navigateDay = (offset: number) => {
    const targetDay = (dayNumber > 0 ? dayNumber : 1) + offset;
    if (targetDay >= 1 && targetDay <= 365) {
      const newDate = getDateForDayNumber(targetDay);
      setCurrentDateStr(newDate);
    }
  };

  const toggleVocabLearned = async () => {
    const nextStatus = !isLearned;
    setIsLearned(nextStatus);
    await repository.toggleVocabularyLearned(vocabWord.id, nextStatus);
  };

  const handleNotesBlur = () => {
    if (notes !== (entry?.notes ?? "")) {
      updateHabit({ notes });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header: Date Navigator, Day # out of 365, & Today Badge */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Day & Date Title */}
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Day {dayNumber > 0 ? dayNumber : 1} of 365
              </span>
              {isViewingToday ? (
                <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white dark:bg-slate-100 dark:text-slate-900">
                  Today
                </span>
              ) : (
                <button
                  onClick={() => setCurrentDateStr(todayActualStr)}
                  className="text-xs text-sky-600 hover:underline dark:text-sky-400"
                >
                  Jump to today
                </button>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
              {formatDateDisplay(currentDateStr, { weekday: "long" })}
            </h2>
          </div>

          {/* Quick Date Stepper */}
          <div className="flex items-center gap-1 self-start sm:self-center">
            <button
              onClick={() => navigateDay(-1)}
              disabled={dayNumber <= 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
              {currentDateStr}
            </span>
            <button
              onClick={() => navigateDay(1)}
              disabled={dayNumber >= 365}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar & Explanation */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Daily Completion
            </span>
            <span className="font-bold text-slate-900 dark:text-emerald-400">
              {completion.completionPercentage.toFixed(0)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 ease-out dark:bg-emerald-400"
              style={{ width: `${completion.completionPercentage}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Info className="h-3 w-3 shrink-0" />
            <span>{completion.explanation}</span>
          </p>
        </div>
      </div>

      {/* Six Habit Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Workout */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Workout</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Rest days are never penalized</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {WORKOUT_OPTIONS.map((opt) => {
              const active = (entry?.workout_status ?? "not_done") === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => updateHabit({ workout_status: opt.value as WorkoutStatus })}
                  className={clsx(
                    "py-2 px-1 text-xs font-medium rounded-lg border text-center transition-all",
                    active
                      ? `${opt.color} ring-2 ring-slate-900 dark:ring-slate-100 font-semibold shadow-sm`
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            placeholder="Workout notes (e.g. Chest & Triceps, 45 min)..."
            value={entry?.workout_notes ?? ""}
            onChange={(e) => updateHabit({ workout_notes: e.target.value })}
            className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
          />
        </div>

        {/* 2. Diet */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
              <Utensils className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Nutrition / Diet</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Clean eating & hydration</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {DIET_OPTIONS.map((opt) => {
              const active = (entry?.diet_status ?? "not_followed") === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => updateHabit({ diet_status: opt.value as DietStatus })}
                  className={clsx(
                    "py-2 px-1 text-xs font-medium rounded-lg border text-center transition-all",
                    active
                      ? `${opt.color} ring-2 ring-slate-900 dark:ring-slate-100 font-semibold shadow-sm`
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            placeholder="Diet notes (e.g. 2100 kcal, 140g protein)..."
            value={entry?.diet_notes ?? ""}
            onChange={(e) => updateHabit({ diet_notes: e.target.value })}
            className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
          />
        </div>

        {/* 3. CAT Study */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                <GraduationCap className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">CAT Study</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Quant, DILR, VARC, Mocks</p>
              </div>
            </div>
            <button
              onClick={() =>
                updateHabit({
                  cat_study_status: (entry?.cat_study_status ?? "not_done") === "done" ? "not_done" : "done",
                })
              }
              className={clsx(
                "px-3 py-1 text-xs font-semibold rounded-lg border transition",
                (entry?.cat_study_status ?? "not_done") === "done"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400"
              )}
            >
              {(entry?.cat_study_status ?? "not_done") === "done" ? "✓ Done" : "Mark Done"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                Minutes Studied
              </label>
              <input
                type="number"
                min="0"
                max="1440"
                placeholder="0"
                value={entry?.cat_study_minutes ?? 0}
                onChange={(e) => updateHabit({ cat_study_minutes: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                Section Focus
              </label>
              <select
                value={entry?.cat_study_section ?? "None"}
                onChange={(e) => updateHabit({ cat_study_section: e.target.value as CATStudySection })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
              >
                {CAT_SECTION_OPTIONS.map((sec) => (
                  <option key={sec.value} value={sec.value}>
                    {sec.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 4. Office / Work */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Office / Work</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Weekends & leaves are fair N/A</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WORK_OPTIONS.map((opt) => {
              const active = (entry?.work_status ?? "completed") === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => updateHabit({ work_status: opt.value as WorkStatus })}
                  className={clsx(
                    "py-2 px-1 text-xs font-medium rounded-lg border text-center transition-all",
                    active
                      ? `${opt.color} ring-2 ring-slate-900 dark:ring-slate-100 font-semibold shadow-sm`
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Reading */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Reading</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Aeon, editorials, books</p>
              </div>
            </div>
            <button
              onClick={() =>
                updateHabit({
                  reading_status: (entry?.reading_status ?? "not_done") === "done" ? "not_done" : "done",
                })
              }
              className={clsx(
                "px-3 py-1 text-xs font-semibold rounded-lg border transition",
                (entry?.reading_status ?? "not_done") === "done"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400"
              )}
            >
              {(entry?.reading_status ?? "not_done") === "done" ? "✓ Done" : "Mark Done"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                Pages Read
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={entry?.reading_pages ?? 0}
                onChange={(e) => updateHabit({ reading_pages: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">
                Minutes Read
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={entry?.reading_minutes ?? 0}
                onChange={(e) => updateHabit({ reading_minutes: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        {/* 6. Personal NoFap (Private & Optional) */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Personal Discipline Goal</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Private, non-judgmental tracking</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {NOFAP_OPTIONS.map((opt) => {
              const active = (entry?.nofap_status ?? "prefer_not_to_record") === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => updateHabit({ nofap_status: opt.value as NoFapStatus })}
                  className={clsx(
                    "py-2 px-1 text-xs font-medium rounded-lg border text-center transition-all",
                    active
                      ? `${opt.color} ring-2 ring-slate-900 dark:ring-slate-100 font-semibold shadow-sm`
                      : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Vocabulary Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 shadow-md dark:from-slate-950 dark:to-slate-900 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Word of the Day
            </span>
            <span className="text-xs text-slate-400">
              {vocabWord.category} • {vocabWord.difficulty_level}
            </span>
          </div>
          <button
            onClick={toggleVocabLearned}
            className={clsx(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95",
              isLearned
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "bg-white/10 text-white hover:bg-white/20 border border-white/10"
            )}
          >
            {isLearned ? (
              <>
                <Check className="h-3.5 w-3.5" /> Learned
              </>
            ) : (
              "Mark Learned"
            )}
          </button>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline gap-3">
            <h3 className="text-2xl font-bold tracking-tight text-white">{vocabWord.word}</h3>
            <span className="text-xs text-slate-400 font-mono">{vocabWord.pronunciation}</span>
            <span className="text-xs text-emerald-400 italic">({vocabWord.part_of_speech})</span>
          </div>

          <p className="mt-2 text-sm text-slate-200 leading-relaxed font-normal">
            {vocabWord.simple_definition}
          </p>

          <p className="mt-1 text-sm text-emerald-300 font-medium">
            हिन्दी अर्थ: {vocabWord.hindi_meaning}
          </p>

          <div className="mt-3 rounded-lg bg-black/20 p-3 text-xs italic text-slate-300 border border-white/5">
            &ldquo;{vocabWord.example_sentence}&rdquo;
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-400">Synonyms:</span>
            {vocabWord.synonyms.map((s) => (
              <span key={s} className="rounded bg-white/10 px-1.5 py-0.5 text-slate-300">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Reflection & Notes */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <label className="text-xs font-semibold text-slate-900 dark:text-slate-100 block mb-2">
          Daily Reflection & Notes (Optional)
        </label>
        <textarea
          rows={3}
          placeholder="How did today feel? What was the hardest problem solved? Any wins or lessons learned?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleNotesBlur}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-200 leading-relaxed"
        />
        <div className="flex justify-end mt-2">
          <button
            onClick={handleNotesBlur}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 active:scale-95 dark:bg-slate-100 dark:text-slate-900"
          >
            Save Notes
          </button>
        </div>
      </div>
    </div>
  );
}
