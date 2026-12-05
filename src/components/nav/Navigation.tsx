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
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAF9F6] text-[#1C1C1E] dark:bg-[#111214] dark:text-[#F2F2F7]">
      {/* Desktop Sidebar (Left) */}
      <aside className="hidden md:flex flex-col w-60 border-r border-[#E6E4DD] bg-[#F5F3EE]/60 dark:border-[#2A2B30] dark:bg-[#151619] p-5 shrink-0 justify-between sticky top-0 h-screen">
        <div>
          {/* Brand Mark */}
          <div className="mb-8 px-1">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1C1C1E] text-[#FAF9F6] font-semibold text-sm tracking-tight shadow-xs transition-transform group-hover:scale-105 dark:bg-[#F2F2F7] dark:text-[#111214]">
                365
              </div>
              <div>
                <h1 className="font-semibold text-sm tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
                  365
                </h1>
                <p className="text-[11px] text-[#6E6D68] dark:text-[#98989F]">
                  One Day at a Time
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all",
                    isActive
                      ? "bg-white text-[#1C1C1E] shadow-xs border border-[#E6E4DD]/80 dark:bg-[#222327] dark:text-[#F2F2F7] dark:border-[#2A2B30]"
                      : "text-[#6E6D68] hover:text-[#1C1C1E] hover:bg-[#EAE8E1]/50 dark:text-[#98989F] dark:hover:text-[#F2F2F7] dark:hover:bg-[#1E1F23]"
                  )}
                >
                  <Icon
                    className={clsx(
                      "h-4 w-4 transition-colors",
                      isActive
                        ? "text-[#3B6E8C] dark:text-[#5B93B5]"
                        : "text-[#8E8D87] dark:text-[#6E6D75]"
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Desktop Footer with subtle Sync State */}
        <div className="pt-4 border-t border-[#E6E4DD] dark:border-[#2A2B30] flex items-center justify-between">
          <SyncIndicator />
          <span className="text-[11px] text-[#8E8D87] dark:text-[#6E6D75] tabular-nums">
            v1.0
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header Bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#FAF9F6]/85 backdrop-blur-md border-b border-[#E6E4DD]/80 dark:bg-[#111214]/85 dark:border-[#2A2B30]/80">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1C1C1E] text-[#FAF9F6] font-semibold text-xs dark:bg-[#F2F2F7] dark:text-[#111214]">
              365
            </span>
            <span className="font-semibold text-sm tracking-tight text-[#1C1C1E] dark:text-[#F2F2F7]">
              One Day at a Time
            </span>
          </Link>
          <SyncIndicator />
        </header>

        {/* Page Content */}
        <main className="flex-1 pb-24 md:pb-10 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation (Persistent, 44px+ touch targets) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FAF9F6]/92 dark:bg-[#151619]/92 backdrop-blur-lg border-t border-[#E6E4DD] dark:border-[#2A2B30] px-2 py-1 pb-safe"
        >
          <div className="flex justify-around items-center">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex flex-col items-center justify-center min-h-[46px] min-w-[56px] px-2.5 py-1 rounded-xl text-[10px] font-medium transition-colors",
                    isActive
                      ? "text-[#3B6E8C] dark:text-[#5B93B5] font-semibold"
                      : "text-[#8E8D87] hover:text-[#1C1C1E] dark:text-[#787880] dark:hover:text-[#F2F2F7]"
                  )}
                >
                  <Icon
                    className={clsx(
                      "h-5 w-5 mb-0.5 transition-transform",
                      isActive ? "stroke-[2.25] scale-105" : "stroke-[1.75]"
                    )}
                  />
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
