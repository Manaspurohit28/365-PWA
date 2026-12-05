"use client";

import { useEffect, useState, useMemo } from "react";
import { repository } from "@/lib/db/repository";
import { DailyEntry } from "@/types";
import {
  getAllTrackingDates,
  getDayNumber,
  getEndDate,
  getTodayDateString,
} from "@/lib/date-utils";
import { DEFAULT_TIMEZONE, START_DATE } from "@/lib/constants";
import { TodayView } from "@/components/today/TodayView";
import { Skeleton } from "@/components/ui/Skeleton";
import { ArrowLeft, Calendar as CalIcon } from "lucide-react";
import { clsx } from "clsx";

export function CalendarView() {
  const [entriesMap, setEntriesMap] = useState<Record<string, DailyEntry>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [startDate, setStartDate] = useState<string>(START_DATE);
  const [todayStr, setTodayStr] = useState<string>(START_DATE);
  const [filter, setFilter] = useState<"all" | "completed" | "partial" | "missed">("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const allDates = useMemo(() => getAllTrackingDates(startDate), [startDate]);

  useEffect(() => {
    let mounted = true;
    repository.getProfile().then((p) => {
      if (!mounted) return;
      const tz = p?.timezone || DEFAULT_TIMEZONE;
      setTimezone(tz);
      if (p?.start_date) {
        setStartDate(p.start_date);
      }
      setTodayStr(getTodayDateString(tz));
    });

    repository.getAllEntries().then((entries) => {
      if (!mounted) return;
      const map: Record<string, DailyEntry> = {};
      entries.forEach((e) => {
        map[e.entry_date] = e;
      });
      setEntriesMap(map);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [selectedDate]);

  const stats = useMemo(() => {
    let completed = 0;
    let partial = 0;
    let missed = 0;
    let remaining = 0;

    allDates.forEach((d) => {
      const entry = entriesMap[d];
      const isPast = d < todayStr;
      const isFuture = d > todayStr;

      if (entry && entry.completion_percentage >= 70) {
        completed++;
      } else if (entry && entry.completion_percentage > 0) {
        partial++;
      } else if (isPast) {
        missed++;
      } else if (isFuture) {
        remaining++;
      }
    });

    return { completed, partial, missed, remaining };
  }, [allDates, entriesMap, todayStr]);

  if (selectedDate) {
    return (
      <div className="space-y-4 animate-in fade-in duration-200">
        <button
          onClick={() => setSelectedDate(null)}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1C1E] shadow-xs hover:bg-[#FAF9F6] transition dark:border-[#2A2B30] dark:bg-[#18191C] dark:text-[#F2F2F7] dark:hover:bg-[#222327]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to 365 Calendar
        </button>
        <TodayView initialDate={selectedDate} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Calendar Header & Summary */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalIcon className="h-5 w-5 text-[#3B6E8C] dark:text-[#5B93B5]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
                365-Day Heatmap
              </h2>
            </div>
            <p className="text-xs text-[#6E6D68] dark:text-[#98989F] mt-1">
              {startDate} through {getEndDate(startDate)} &bull; Tap any day to view or edit
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "all", label: `All (365)` },
                { key: "completed", label: `Completed (${stats.completed})` },
                { key: "partial", label: `Partial (${stats.partial})` },
                { key: "missed", label: `Missed (${stats.missed})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                onClick={() => setFilter(item.key)}
                className={clsx(
                  "min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium border transition-all",
                  filter === item.key
                    ? "bg-[#1C1C1E] text-white border-[#1C1C1E] dark:bg-[#F2F2F7] dark:text-[#111214] dark:border-[#F2F2F7]"
                    : "bg-[#FAF9F6] text-[#6E6D68] border-[#E6E4DD] hover:text-[#1C1C1E] dark:bg-[#111214] dark:text-[#98989F] dark:border-[#2A2B30]"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Heatmap Legend */}
        <div className="mt-4 pt-3.5 border-t border-[#F2F0EA] dark:border-[#222327] flex flex-wrap items-center gap-4 text-[11px] text-[#6E6D68] dark:text-[#98989F]">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#2E7D5B] dark:bg-[#3E9C73]" />
            <span>100%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#63A889] dark:bg-[#2C7254]" />
            <span>70–99%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#E5B87E] dark:bg-[#9E6A2B]" />
            <span>Partial (&gt;0%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#F5DCDC] border border-[#E6B8B8] dark:bg-[#331B1B] dark:border-[#4D2828]" />
            <span>Missed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border-2 border-[#3B6E8C] bg-[#EBF2F7] dark:border-[#5B93B5] dark:bg-[#16242E]" />
            <span>Today (Unfilled)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#F2F0EA] dark:bg-[#222327]" />
            <span>Future</span>
          </div>
        </div>
      </section>

      {/* 365 Days Heatmap Grid */}
      <section className="rounded-2xl border border-[#E6E4DD] bg-white p-4 sm:p-6 shadow-xs dark:border-[#2A2B30] dark:bg-[#18191C]">
        <div className="grid grid-cols-7 sm:grid-cols-10 md:grid-cols-14 gap-1.5">
          {allDates.map((dateStr) => {
            const dayNum = getDayNumber(dateStr, startDate);
            const entry = entriesMap[dateStr];
            const pct = entry?.completion_percentage ?? 0;
            const isToday = dateStr === todayStr;
            const isPast = dateStr < todayStr;

            const isCompleted = entry && pct >= 70;
            const isPartial = entry && pct > 0 && pct < 70;
            const isMissed = isPast && (!entry || pct === 0);

            // Dim non-matching cells when a filter is active
            const dimmed =
              (filter === "completed" && !isCompleted) ||
              (filter === "partial" && !isPartial) ||
              (filter === "missed" && !isMissed);

            let cellClass =
              "bg-[#F2F0EA] text-[#8E8D87] border-[#E6E4DD]/60 dark:bg-[#222327] dark:text-[#6E6D75] dark:border-[#2A2B30]";
            let statusText = "Future day";

            if (entry && pct >= 100) {
              cellClass =
                "bg-[#2E7D5B] text-white border-[#25664A] font-semibold dark:bg-[#3E9C73] dark:text-[#111214] dark:border-[#3E9C73]";
              statusText = "100% completed";
            } else if (isCompleted) {
              cellClass =
                "bg-[#63A889] text-white border-[#4F9475] font-semibold dark:bg-[#2C7254] dark:text-[#F2F2F7] dark:border-[#3E9C73]/40";
              statusText = `${pct}% completed`;
            } else if (isPartial) {
              cellClass =
                "bg-[#F3D8B3] text-[#6B4212] border-[#E5B87E] font-medium dark:bg-[#3D2B14] dark:text-[#E5B87E] dark:border-[#6B481B]";
              statusText = `${pct}% partial`;
            } else if (isToday) {
              cellClass =
                "border-2 border-[#3B6E8C] bg-[#EBF2F7] text-[#3B6E8C] font-bold dark:border-[#5B93B5] dark:bg-[#16242E] dark:text-[#5B93B5]";
              statusText = "Today — Not yet filled";
            } else if (isMissed) {
              cellClass =
                "bg-[#FBEEEE] text-[#B84444] border-[#F0D1D1] dark:bg-[#291414] dark:text-[#D96666] dark:border-[#422020]";
              statusText = "Missed (ended)";
            }

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                title={`Day ${dayNum} (${dateStr}): ${statusText}`}
                className={clsx(
                  "flex flex-col items-center justify-center p-1.5 rounded-lg border text-center transition-all active:scale-90 hover:ring-2 hover:ring-[#3B6E8C]/40 min-h-[46px]",
                  cellClass,
                  dimmed && "opacity-20"
                )}
              >
                <span className="text-[10px] font-mono tabular-nums leading-none">
                  {dayNum}
                </span>
                <span className="text-[9px] opacity-80 mt-0.5 tabular-nums truncate max-w-full">
                  {dateStr.slice(5)}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
