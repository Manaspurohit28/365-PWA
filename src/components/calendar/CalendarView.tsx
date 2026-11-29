"use client";

import { useEffect, useState } from "react";
import { repository } from "@/lib/db/repository";
import { DailyEntry } from "@/types";
import { getAllTrackingDates, getDayNumber, formatDateDisplay, getTodayDateString, isFutureDate, isDateEnded } from "@/lib/date-utils";
import { DEFAULT_TIMEZONE, TOTAL_DAYS } from "@/lib/constants";
import { TodayView } from "@/components/today/TodayView";
import { ArrowLeft, Check, AlertTriangle, XCircle, Clock, Calendar as CalIcon } from "lucide-react";
import { clsx } from "clsx";

export function CalendarView() {
  const [entriesMap, setEntriesMap] = useState<Record<string, DailyEntry>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [todayStr, setTodayStr] = useState<string>("2026-11-28");
  const [filter, setFilter] = useState<"all" | "completed" | "partial" | "missed">("all");

  const allDates = getAllTrackingDates();

  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (p && mounted) {
        const tz = p.timezone || DEFAULT_TIMEZONE;
        setTimezone(tz);
        setTodayStr(getTodayDateString(tz));
      } else if (mounted) {
        setTodayStr(getTodayDateString(DEFAULT_TIMEZONE));
      }
    });

    repository.getAllEntries().then((entries) => {
      if (!mounted) return;
      const map: Record<string, DailyEntry> = {};
      entries.forEach((e) => {
        map[e.entry_date] = e;
      });
      setEntriesMap(map);
    });

    return () => {
      mounted = false;
    };
  }, [selectedDate]);



  // Stats calculation
  const pastDates = allDates.filter((d) => d <= todayStr);
  let completedCount = 0;
  let partialCount = 0;
  let missedCount = 0;

  allDates.forEach((d) => {
    const entry = entriesMap[d];
    const isPast = d < todayStr;
    const isToday = d === todayStr;

    if (entry && entry.completion_percentage >= 70) {
      completedCount++;
    } else if (entry && entry.completion_percentage > 0) {
      partialCount++;
    } else if (isPast && (!entry || entry.completion_percentage === 0)) {
      missedCount++;
    }
  });

  if (selectedDate) {
    return (
      <div className="space-y-4 animate-in fade-in duration-200">
        <button
          onClick={() => setSelectedDate(null)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to 365 Calendar
        </button>
        <TodayView initialDate={selectedDate} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Calendar Header Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CalIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                365-Day Journey
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              2026-11-28 through 2027-11-27 • Tap any date to view or edit entries
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
              {completedCount} Completed
            </span>
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
              {partialCount} Partial
            </span>
            <span className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
              {missedCount} Missed
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" /> Completed (≥70%)
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber-400" /> Partial (&gt;0%)
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-rose-400" /> Missed past day
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border-2 border-sky-500 bg-sky-50 dark:bg-sky-950" /> Today (Unfilled)
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-slate-200 dark:bg-slate-800" /> Future day
          </div>
        </div>
      </div>

      {/* 365 Days Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-14 gap-1.5">
          {allDates.map((dateStr) => {
            const dayNum = getDayNumber(dateStr);
            const entry = entriesMap[dateStr];
            const isToday = dateStr === todayStr;
            const isPast = dateStr < todayStr;
            const isFuture = dateStr > todayStr;

            let statusClass = "bg-slate-100 text-slate-400 border-slate-200 dark:bg-slate-800/50 dark:text-slate-500 dark:border-slate-800";
            let statusText = "Future day";

            if (entry && entry.completion_percentage >= 70) {
              statusClass = "bg-emerald-500 text-white border-emerald-600 font-semibold shadow-xs";
              statusText = `${entry.completion_percentage}% completed`;
            } else if (entry && entry.completion_percentage > 0) {
              statusClass = "bg-amber-400 text-slate-950 border-amber-500 font-semibold shadow-xs";
              statusText = `${entry.completion_percentage}% partial`;
            } else if (isToday) {
              statusClass = "border-2 border-sky-500 bg-sky-50 text-sky-800 font-bold dark:bg-sky-950/60 dark:text-sky-300";
              statusText = "Today — Not yet filled";
            } else if (isPast) {
              statusClass = "bg-rose-100/80 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900";
              statusText = "Missed (ended)";
            }

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                title={`Day ${dayNum} (${dateStr}): ${statusText}`}
                className={clsx(
                  "flex flex-col items-center justify-center p-1.5 rounded-lg border text-center transition active:scale-90 hover:ring-2 hover:ring-slate-400/50 min-h-[46px]",
                  statusClass
                )}
              >
                <span className="text-[10px] font-mono leading-none">{dayNum}</span>
                <span className="text-[9px] opacity-75 mt-0.5 truncate max-w-full">
                  {dateStr.slice(5)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
