"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { repository } from "@/lib/db/repository";
import {
  DailyEntry,
  WorkoutStatus,
  DietStatus,
  CATStudySection,
  WorkStatus,
  NoFapStatus,
} from "@/types";
import {
  getTodayDateString,
  getDayNumber,
  formatDateDisplay,
  getDateForDayNumber,
} from "@/lib/date-utils";
import { calculateDailyCompletion } from "@/lib/completion";
import { getWordForDate, VocabularyWord } from "@/lib/vocab";
import {
  DEFAULT_TIMEZONE,
  START_DATE,
  WORKOUT_OPTIONS,
  DIET_OPTIONS,
  CAT_SECTION_OPTIONS,
  WORK_OPTIONS,
  NOFAP_OPTIONS,
} from "@/lib/constants";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { TodaySkeleton } from "@/components/ui/Skeleton";
import {
  Dumbbell,
  Utensils,
  GraduationCap,
  Briefcase,
  BookOpen,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Check,
  Info,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import confetti from "canvas-confetti";
import { clsx } from "clsx";

export function TodayView({ initialDate }: { initialDate?: string }) {
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [startDate, setStartDate] = useState<string>(START_DATE);
  const [currentDateStr, setCurrentDateStr] = useState<string>(
    () => initialDate || START_DATE
  );
  const [todayActualStr, setTodayActualStr] = useState<string>(
    () => initialDate || "2026-11-28"
  );
  const [entry, setEntry] = useState<DailyEntry | null>(null);
  const [vocabWord, setVocabWord] = useState<VocabularyWord>(() =>
    getWordForDate(initialDate || "2026-11-28")
  );
  const [isLearned, setIsLearned] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>("");
  const [notesSavedToast, setNotesSavedToast] = useState<boolean>(false);

  // Load user profile & determine today's date
  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      const tz = p?.timezone || DEFAULT_TIMEZONE;
      setTimezone(tz);
      if (p?.start_date) {
        setStartDate(p.start_date);
      }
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

  // Load entry & word for currentDateStr
  useEffect(() => {
    let mounted = true;
    setIsLoading(true);

    const loadData = async () => {
      const data = await repository.getEntryByDate(currentDateStr);
      const word = getWordForDate(currentDateStr, startDate);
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
  }, [currentDateStr, startDate]);

  const dayNumber = getDayNumber(currentDateStr, startDate);
  const isViewingToday = currentDateStr === todayActualStr;
  const completion = calculateDailyCompletion(
    entry || { entry_date: currentDateStr }
  );

  const updateHabit = async (patch: Partial<DailyEntry>) => {
    const updated = await repository.saveEntry({
      ...entry,
      entry_date: currentDateStr,
      day_number: dayNumber > 0 ? dayNumber : 1,
      ...patch,
    });
    setEntry(updated);

    if (
      updated.completion_percentage >= 100 &&
      (entry?.completion_percentage ?? 0) < 100
    ) {
      confetti({
        particleCount: 45,
        spread: 55,
        origin: { y: 0.8 },
        colors: ["#2E7D5B", "#3B6E8C", "#B87324"],
      });
    }
  };

  const navigateDay = (offset: number) => {
    const targetDay = (dayNumber > 0 ? dayNumber : 1) + offset;
    if (targetDay >= 1 && targetDay <= 365) {
      const newDate = getDateForDayNumber(targetDay, startDate);
      setCurrentDateStr(newDate);
    }
  };

  const toggleVocabLearned = async () => {
    const nextStatus = !isLearned;
    setIsLearned(nextStatus);
    await repository.toggleVocabularyLearned(vocabWord.id, nextStatus);
  };

  const handleSaveNotes = async () => {
    if (notes !== (entry?.notes ?? "")) {
      await updateHabit({ notes });
    }
    setNotesSavedToast(true);
    setTimeout(() => setNotesSavedToast(false), 2000);
  };

  if (isLoading) {
    return <TodaySkeleton />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Hero Summary Card (Structured + Apple Fitness) */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#EAF5EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2E7D5B] tabular-nums dark:bg-[#12291F] dark:text-[#3E9C73]">
                Day {dayNumber > 0 ? dayNumber : 1} of 365
              </span>
              {isViewingToday ? (
                <span className="inline-flex items-center rounded-full bg-[#1C1C1E] px-2.5 py-0.5 text-[11px] font-medium text-[#FAF9F6] dark:bg-[#F2F2F7] dark:text-[#111214]">
                  Today
                </span>
              ) : (
                <button
                  onClick={() => setCurrentDateStr(todayActualStr)}
                  className="text-xs font-medium text-[#3B6E8C] hover:underline dark:text-[#5B93B5]"
                >
                  Jump to today
                </button>
              )}
            </div>

            <h2 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7] truncate">
              {formatDateDisplay(currentDateStr, { weekday: "long" })}
            </h2>

            {/* Date Stepper */}
            <div className="mt-3 inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-1 dark:border-[#2A2B30] dark:bg-[#111214]">
              <button
                onClick={() => navigateDay(-1)}
                disabled={dayNumber <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E6D68] hover:bg-white hover:text-[#1C1C1E] disabled:opacity-30 transition dark:text-[#98989F] dark:hover:bg-[#222327] dark:hover:text-[#F2F2F7]"
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2.5 text-xs font-mono font-medium text-[#6E6D68] dark:text-[#98989F] tabular-nums">
                {currentDateStr}
              </span>
              <button
                onClick={() => navigateDay(1)}
                disabled={dayNumber >= 365}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6E6D68] hover:bg-white hover:text-[#1C1C1E] disabled:opacity-30 transition dark:text-[#98989F] dark:hover:bg-[#222327] dark:hover:text-[#F2F2F7]"
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Apple Fitness Progress Ring */}
          <div className="flex flex-col items-center">
            <ProgressRing
              percentage={completion.completionPercentage}
              size={88}
              strokeWidth={7}
              sublabel="done"
            />
          </div>
        </div>

        {/* Fair Scoring Explanation */}
        <div className="mt-4 pt-3.5 border-t border-[#F2F0EA] dark:border-[#222327] flex items-center justify-between gap-2 text-xs text-[#6E6D68] dark:text-[#98989F]">
          <div className="flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#3B6E8C] dark:text-[#5B93B5]" />
            <span>{completion.explanation}</span>
          </div>
          <span className="hidden sm:inline font-medium tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
            {completion.completedCount}/{completion.totalApplicableHabits}
          </span>
        </div>
      </section>

      {/* Main Asymmetric Desktop Split / Clean Mobile Stack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 6 Habit Journal Cards */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6D68] dark:text-[#98989F]">
              Daily Habits
            </h3>
            <span className="text-[11px] text-[#8E8D87] dark:text-[#6E6D75]">
              Saves locally &amp; syncs automatically
            </span>
          </div>

          {/* 1. Workout */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs transition-colors dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF4E7] text-[#B87324] dark:bg-[#291E11] dark:text-[#D9913B]">
                <Dumbbell className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  Workout
                </h4>
                <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                  Rest days are excluded from penalties
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {WORKOUT_OPTIONS.map((opt) => {
                const active = (entry?.workout_status ?? "not_done") === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      updateHabit({ workout_status: opt.value as WorkoutStatus })
                    }
                    className={clsx(
                      "min-h-[42px] px-2 py-2 text-xs font-medium rounded-xl border text-center transition-all active:scale-[0.98]",
                      active
                        ? "border-[#1C1C1E] bg-[#1C1C1E] text-white shadow-xs dark:border-[#F2F2F7] dark:bg-[#F2F2F7] dark:text-[#111214]"
                        : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:border-[#D4D1C7] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              placeholder="Optional note (e.g., Push day, 5km run)..."
              value={entry?.workout_notes ?? ""}
              onChange={(e) => updateHabit({ workout_notes: e.target.value })}
              className="mt-2.5 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] placeholder-[#8E8D87] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7] dark:focus:border-[#5B93B5]"
            />
          </div>

          {/* 2. Diet */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5EF] text-[#2E7D5B] dark:bg-[#12291F] dark:text-[#3E9C73]">
                <Utensils className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  Nutrition &amp; Diet
                </h4>
                <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                  Clean eating &amp; hydration
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIET_OPTIONS.map((opt) => {
                const active =
                  (entry?.diet_status ?? "not_followed") === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      updateHabit({ diet_status: opt.value as DietStatus })
                    }
                    className={clsx(
                      "min-h-[42px] px-2 py-2 text-xs font-medium rounded-xl border text-center transition-all active:scale-[0.98]",
                      active
                        ? "border-[#1C1C1E] bg-[#1C1C1E] text-white shadow-xs dark:border-[#F2F2F7] dark:bg-[#F2F2F7] dark:text-[#111214]"
                        : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:border-[#D4D1C7] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              placeholder="Optional note (e.g., 2100 kcal, 130g protein)..."
              value={entry?.diet_notes ?? ""}
              onChange={(e) => updateHabit({ diet_notes: e.target.value })}
              className="mt-2.5 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] placeholder-[#8E8D87] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7] dark:focus:border-[#5B93B5]"
            />
          </div>

          {/* 3. CAT Study */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2F7] text-[#3B6E8C] dark:bg-[#16242E] dark:text-[#5B93B5]">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                    CAT Study
                  </h4>
                  <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                    Quant, DILR, VARC, Mocks
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  updateHabit({
                    cat_study_status:
                      (entry?.cat_study_status ?? "not_done") === "done"
                        ? "not_done"
                        : "done",
                  })
                }
                className={clsx(
                  "min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-xl border transition-all active:scale-95 inline-flex items-center gap-1.5",
                  (entry?.cat_study_status ?? "not_done") === "done"
                    ? "bg-[#2E7D5B] text-white border-[#2E7D5B] dark:bg-[#3E9C73] dark:text-[#111214] dark:border-[#3E9C73]"
                    : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F]"
                )}
              >
                {(entry?.cat_study_status ?? "not_done") === "done" ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Done
                  </>
                ) : (
                  "Mark Done"
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-2">
              <div>
                <label className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] block mb-1">
                  Minutes Studied
                </label>
                <input
                  type="number"
                  min="0"
                  max="1440"
                  placeholder="0"
                  value={entry?.cat_study_minutes ?? 0}
                  onChange={(e) =>
                    updateHabit({
                      cat_study_minutes: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs tabular-nums text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] block mb-1">
                  Section Focus
                </label>
                <select
                  value={entry?.cat_study_section ?? "None"}
                  onChange={(e) =>
                    updateHabit({
                      cat_study_section: e.target.value as CATStudySection,
                    })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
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
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F0EA] text-[#1C1C1E] dark:bg-[#222327] dark:text-[#F2F2F7]">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  Office &amp; Work
                </h4>
                <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                  Weekends &amp; leaves are fair N/A
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {WORK_OPTIONS.map((opt) => {
                const active = (entry?.work_status ?? "completed") === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      updateHabit({ work_status: opt.value as WorkStatus })
                    }
                    className={clsx(
                      "min-h-[42px] px-2 py-2 text-xs font-medium rounded-xl border text-center transition-all active:scale-[0.98]",
                      active
                        ? "border-[#1C1C1E] bg-[#1C1C1E] text-white shadow-xs dark:border-[#F2F2F7] dark:bg-[#F2F2F7] dark:text-[#111214]"
                        : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:border-[#D4D1C7] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Reading */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF5EF] text-[#2E7D5B] dark:bg-[#12291F] dark:text-[#3E9C73]">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                    Reading
                  </h4>
                  <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                    Books, Aeon essays, editorials
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  updateHabit({
                    reading_status:
                      (entry?.reading_status ?? "not_done") === "done"
                        ? "not_done"
                        : "done",
                  })
                }
                className={clsx(
                  "min-h-[40px] px-4 py-1.5 text-xs font-semibold rounded-xl border transition-all active:scale-95 inline-flex items-center gap-1.5",
                  (entry?.reading_status ?? "not_done") === "done"
                    ? "bg-[#2E7D5B] text-white border-[#2E7D5B] dark:bg-[#3E9C73] dark:text-[#111214] dark:border-[#3E9C73]"
                    : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F]"
                )}
              >
                {(entry?.reading_status ?? "not_done") === "done" ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Done
                  </>
                ) : (
                  "Mark Done"
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-2">
              <div>
                <label className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] block mb-1">
                  Pages Read
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={entry?.reading_pages ?? 0}
                  onChange={(e) =>
                    updateHabit({ reading_pages: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs tabular-nums text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F] block mb-1">
                  Minutes Read
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={entry?.reading_minutes ?? 0}
                  onChange={(e) =>
                    updateHabit({
                      reading_minutes: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] px-3 py-2 text-xs tabular-nums text-[#1C1C1E] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
                />
              </div>
            </div>
          </div>

          {/* 6. Personal Discipline Goal */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F0EA] text-[#6E6D68] dark:bg-[#222327] dark:text-[#98989F]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  Personal Discipline Goal
                </h4>
                <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                  Private, optional &amp; non-judgmental
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {NOFAP_OPTIONS.map((opt) => {
                const active =
                  (entry?.nofap_status ?? "prefer_not_to_record") === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() =>
                      updateHabit({ nofap_status: opt.value as NoFapStatus })
                    }
                    className={clsx(
                      "min-h-[42px] px-2 py-2 text-xs font-medium rounded-xl border text-center transition-all active:scale-[0.98]",
                      active
                        ? "border-[#1C1C1E] bg-[#1C1C1E] text-white shadow-xs dark:border-[#F2F2F7] dark:bg-[#F2F2F7] dark:text-[#111214]"
                        : "border-[#E6E4DD] bg-[#FAF9F6] text-[#6E6D68] hover:border-[#D4D1C7] hover:text-[#1C1C1E] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Prominent Word of the Day + Daily Reflection */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6">
          {/* Prominent Vocabulary Learning Card */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B6E8C] dark:bg-[#16242E] dark:text-[#5B93B5]">
                  <Sparkles className="h-3 w-3" /> Word of the Day
                </span>
                <span className="text-[11px] text-[#8E8D87] dark:text-[#6E6D75]">
                  {vocabWord.category}
                </span>
              </div>

              <button
                onClick={toggleVocabLearned}
                className={clsx(
                  "min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
                  isLearned
                    ? "bg-[#2E7D5B] text-white dark:bg-[#3E9C73] dark:text-[#111214]"
                    : "border border-[#E6E4DD] bg-[#FAF9F6] text-[#1C1C1E] hover:bg-[#F2F0EA] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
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

            <div className="mt-4">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="text-2xl font-bold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
                  {vocabWord.word}
                </h3>
                <span className="text-xs font-mono text-[#6E6D68] dark:text-[#98989F]">
                  {vocabWord.pronunciation}
                </span>
                <span className="text-xs italic text-[#3B6E8C] dark:text-[#5B93B5]">
                  {vocabWord.part_of_speech}
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[#1C1C1E] dark:text-[#E5E5EA]">
                {vocabWord.simple_definition}
              </p>

              <p className="mt-1.5 text-sm font-medium text-[#2E7D5B] dark:text-[#3E9C73]">
                हिन्दी: {vocabWord.hindi_meaning}
              </p>

              <div className="mt-4 rounded-xl border border-[#E6E4DD]/80 bg-[#FAF9F6] p-3.5 text-xs italic leading-relaxed text-[#48484A] dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#AEAEB2]">
                &ldquo;{vocabWord.example_sentence}&rdquo;
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-[#6E6D68] dark:text-[#98989F]">
                  Synonyms:
                </span>
                {vocabWord.synonyms.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg bg-[#F2F0EA] px-2 py-0.5 text-[11px] text-[#1C1C1E] dark:bg-[#222327] dark:text-[#E5E5EA]"
                  >
                    {s}
                  </span>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[#F2F0EA] dark:border-[#222327] flex justify-end">
                <Link
                  href="/vocabulary"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3B6E8C] hover:underline dark:text-[#5B93B5]"
                >
                  Open Vocabulary Vault &amp; Revision{" "}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Daily Reflection & Notes */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-white p-5 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
            <div className="flex items-center justify-between mb-2.5">
              <label
                htmlFor="daily-reflection"
                className="text-sm font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]"
              >
                Daily Reflection
              </label>
              {notesSavedToast && (
                <span className="text-[11px] font-medium text-[#2E7D5B] dark:text-[#3E9C73] animate-in fade-in">
                  Saved
                </span>
              )}
            </div>
            <textarea
              id="daily-reflection"
              rows={4}
              placeholder="How did today go? Note key wins, mock insights, or adjustments for tomorrow..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={handleSaveNotes}
              className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F6] p-3 text-xs leading-relaxed text-[#1C1C1E] placeholder-[#8E8D87] focus:border-[#3B6E8C] focus:bg-white focus:outline-none dark:border-[#2A2B30] dark:bg-[#111214] dark:text-[#F2F2F7]"
            />
            <div className="mt-2.5 flex justify-end">
              <button
                onClick={handleSaveNotes}
                className="min-h-[38px] rounded-xl bg-[#1C1C1E] px-4 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 active:scale-95 dark:bg-[#F2F2F7] dark:text-[#111214]"
              >
                Save Reflection
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
