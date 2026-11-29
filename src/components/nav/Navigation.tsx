"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, CalendarDays, BookOpen, BarChart3, Settings } from "lucide-react";
import { clsx } from "clsx";
import { SyncIndicator } from "./SyncIndicator";

const NAV_ITEMS = [
  { href: "/", label: "Today", icon: CheckCircle2 },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/vocabulary", label: "Vocabulary", icon: BookOpen },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Navigation({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      {/* Desktop Sidebar (Left) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-200 bg-white/70 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c121e]/80 p-5 shrink-0 justify-between">
        <div>
          {/* Logo & Tagline */}
          <div className="mb-8">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-sm tracking-tight shadow-md dark:bg-emerald-500 dark:text-slate-950">
                365
              </div>
              <div>
                <h1 className="font-semibold text-sm tracking-tight text-slate-900 dark:text-slate-100">
                  365
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  One Day at a Time
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors",
                    isActive
                      ? "bg-slate-900 text-white shadow-sm dark:bg-slate-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50"
                  )}
                >
                  <Icon className={clsx("h-4 w-4", isActive ? "text-emerald-400" : "text-slate-400")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Footer with Sync State */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <SyncIndicator />
          <span className="text-[11px] text-slate-400 font-mono">v1.0</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header Bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur border-b border-slate-200/80 dark:bg-[#0c121e]/80 dark:border-slate-800/80">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white font-bold text-xs dark:bg-emerald-500 dark:text-slate-950">
              365
            </span>
            <span className="font-semibold text-sm tracking-tight">One Day at a Time</span>
          </Link>
          <SyncIndicator />
        </header>

        {/* Page Content */}
        <main className="flex-1 pb-24 md:pb-8 max-w-4xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
          {children}
        </main>

        {/* Mobile Bottom Navigation (Persistent) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/90 dark:bg-[#0c121e]/90 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 pb-safe">
          <div className="flex justify-around items-center">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex flex-col items-center justify-center py-1 px-3 rounded-lg min-w-[56px] text-[10px] font-medium transition-colors",
                    isActive
                      ? "text-slate-950 dark:text-emerald-400 font-semibold"
                      : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                  )}
                >
                  <Icon className={clsx("h-5 w-5 mb-0.5", isActive ? "text-slate-950 dark:text-emerald-400 stroke-[2.5]" : "stroke-[1.75]")} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
