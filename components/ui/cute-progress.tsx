"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type CuteProgressVariant =
  | "rainbow"
  | "berry"
  | "mint"
  | "sunny"
  | "peach";

export type CuteProgressSize = "xs" | "sm" | "md" | "lg";

interface CuteProgressProps {
  value: number;
  max?: number;
  variant?: CuteProgressVariant;
  size?: CuteProgressSize;
  mascot?: string;
  milestones?: number[];
  label?: React.ReactNode;
  rightLabel?: React.ReactNode;
  showPercent?: boolean;
  striped?: boolean;
  className?: string;
  trackClassName?: string;
  ariaLabel?: string;
}

const VARIANT_META: Record<
  CuteProgressVariant,
  {
    track: string;
    fill: string;
    glow: string;
    percentPill: string;
  }
> = {
  rainbow: {
    track: "bg-slate-100 ring-slate-200/80",
    fill: "bg-[linear-gradient(90deg,#fb7185_0%,#fbbf24_33%,#34d399_66%,#38bdf8_85%,#6366f1_100%)]",
    glow: "shadow-sky-400/35",
    percentPill: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  },
  berry: {
    track: "bg-indigo-50/95 ring-indigo-200/75",
    fill: "bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500",
    glow: "shadow-indigo-500/30",
    percentPill: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  },
  mint: {
    track: "bg-emerald-50/90 ring-emerald-200/75",
    fill: "bg-gradient-to-r from-emerald-400 via-teal-400 to-sky-500",
    glow: "shadow-emerald-500/30",
    percentPill: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  },
  sunny: {
    track: "bg-amber-50/95 ring-amber-200/80",
    fill: "bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400",
    glow: "shadow-amber-500/30",
    percentPill: "bg-amber-50 text-amber-800 ring-amber-200/80",
  },
  peach: {
    track: "bg-rose-50/95 ring-rose-200/80",
    fill: "bg-gradient-to-r from-pink-400 via-rose-400 to-orange-400",
    glow: "shadow-rose-500/30",
    percentPill: "bg-rose-50 text-rose-700 ring-rose-200/80",
  },
};

const SIZE_META: Record<
  CuteProgressSize,
  {
    height: string;
    mascotBox: string;
    mascotWrapperPad: string;
    starDot: string;
  }
> = {
  xs: {
    height: "h-2",
    mascotBox: "h-4 w-4 text-[10px]",
    mascotWrapperPad: "",
    starDot: "h-1 w-1",
  },
  sm: {
    height: "h-3",
    mascotBox: "h-5 w-5 text-xs",
    mascotWrapperPad: "pt-1",
    starDot: "h-1.5 w-1.5",
  },
  md: {
    height: "h-4",
    mascotBox: "h-6.5 w-6.5 text-sm",
    mascotWrapperPad: "pt-1.5",
    starDot: "h-1.5 w-1.5",
  },
  lg: {
    height: "h-5",
    mascotBox: "h-7.5 w-7.5 text-base",
    mascotWrapperPad: "pt-2",
    starDot: "h-2 w-2",
  },
};

export function CuteProgress({
  value,
  max = 100,
  variant = "berry",
  size = "md",
  mascot,
  milestones,
  label,
  rightLabel,
  showPercent = false,
  striped = true,
  className,
  trackClassName,
  ariaLabel,
}: CuteProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.max(0, Math.min(safeMax, value));
  const percent = Math.round((clampedValue / safeMax) * 100);
  const style = VARIANT_META[variant];
  const sizeStyle = SIZE_META[size];

  const mascotLeftPercent = Math.max(4, Math.min(98, percent));

  return (
    <div className={cn("w-full", className)}>
      {(label || rightLabel || showPercent) && (
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="min-w-0 font-bold text-slate-700">{label}</div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-600">
            {rightLabel}
            {showPercent && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-extrabold ring-1",
                  style.percentPill
                )}
              >
                {percent}%
              </span>
            )}
          </div>
        </div>
      )}

      <div className={cn("relative", mascot ? sizeStyle.mascotWrapperPad : "")}>
        <ProgressPrimitive.Root
          value={clampedValue}
          max={safeMax}
          aria-label={ariaLabel}
          className={cn(
            "relative w-full overflow-hidden rounded-full p-[2px] ring-1 ring-inset",
            sizeStyle.height,
            style.track,
            trackClassName
          )}
        >
          <ProgressPrimitive.Indicator asChild>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percent}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "relative h-full overflow-hidden rounded-full shadow-xs",
                style.fill,
                style.glow
              )}
            >
              {/* Glossy Candy Top Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1 top-[1px] h-[35%] rounded-full bg-white/35"
              />
              {/* Animated Candy Diagonal Stripes */}
              {striped && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 cute-progress-stripes"
                />
              )}
            </motion.div>
          </ProgressPrimitive.Indicator>

          {/* Optional Milestone Dots along Track */}
          {milestones?.map((mark) => {
            const safeMark = Math.max(5, Math.min(95, mark));
            const reached = percent >= safeMark;
            return (
              <span
                key={mark}
                aria-hidden="true"
                style={{ left: `${safeMark}%` }}
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors",
                  sizeStyle.starDot,
                  reached
                    ? "bg-white/95 ring-1 ring-white"
                    : "bg-slate-400/45"
                )}
              />
            );
          })}
        </ProgressPrimitive.Root>

        {/* Cute Floating Mascot Riding Progress Tip */}
        {mascot && (
          <motion.div
            aria-hidden="true"
            initial={{ left: "4%" }}
            animate={{ left: `${mascotLeftPercent}%` }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <motion.span
              animate={{ y: [0, -2.5, 0] }}
              transition={{
                duration: 2.1,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className={cn(
                "flex items-center justify-center rounded-full bg-white shadow-sm ring-2 select-none",
                percent >= 100
                  ? "ring-amber-300 shadow-amber-300/45"
                  : "ring-white",
                sizeStyle.mascotBox
              )}
            >
              {mascot}
            </motion.span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
