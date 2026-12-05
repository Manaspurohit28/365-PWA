"use client";

import React from "react";
import { clsx } from "clsx";

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percentage,
  size = 88,
  strokeWidth = 7,
  className,
  label,
  sublabel,
}: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const isComplete = clamped >= 100;
  const isStrong = clamped >= 70;

  return (
    <div
      className={clsx("relative inline-flex items-center justify-center shrink-0", className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} className="-rotate-90 transform">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#EAE8E1] dark:text-[#25262B]"
        />
        {/* Active progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className={clsx(
            "transition-all duration-700 ease-out",
            isComplete
              ? "text-[#2E7D5B] dark:text-[#3E9C73]"
              : isStrong
              ? "text-[#3B6E8C] dark:text-[#5B93B5]"
              : clamped > 0
              ? "text-[#B87324] dark:text-[#D9913B]"
              : "text-transparent"
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-base font-semibold tracking-tight tabular-nums text-[#1C1C1E] dark:text-[#F2F2F7]">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] font-medium text-[#6E6D68] dark:text-[#98989F] leading-none mt-0.5">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
