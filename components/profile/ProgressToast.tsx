"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, Sparkles, Trophy, X } from "lucide-react";
import { SPRING_SNAPPY } from "@/lib/motion";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

const TONE_STYLES = {
  achievement: {
    border: "border-amber-300/90",
    bg: "from-amber-50 via-white to-yellow-50/70",
    badge: "bg-amber-100 text-amber-800",
    label: "ปลดล็อกความสำเร็จ!",
    Icon: Trophy,
  },
  level: {
    border: "border-indigo-300/90",
    bg: "from-indigo-50 via-white to-sky-50/70",
    badge: "bg-indigo-100 text-indigo-800",
    label: "อัปเลเวลใหม่!",
    Icon: Sparkles,
  },
  reward: {
    border: "border-emerald-300/90",
    bg: "from-emerald-50 via-white to-teal-50/70",
    badge: "bg-emerald-100 text-emerald-800",
    label: "อัปเดตรางวัล",
    Icon: Award,
  },
  medal: {
    border: "border-sky-300/90",
    bg: "from-sky-50 via-white to-indigo-50/70",
    badge: "bg-sky-100 text-sky-800",
    label: "รับเหรียญรางวัล",
    Icon: Award,
  },
} as const;

export function ProgressToast() {
  const { recentToast, loginTransition, dismissToast } = useStudentStore();

  React.useEffect(() => {
    if (!recentToast || loginTransition) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [recentToast, loginTransition, dismissToast]);

  const style = recentToast
    ? TONE_STYLES[recentToast.tone]
    : TONE_STYLES.achievement;
  const ToneIcon = style.Icon;

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-2.5rem)] justify-end">
      <AnimatePresence>
        {recentToast && !loginTransition && (
          <motion.div
            key={recentToast.id}
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            role="status"
            aria-live="polite"
            className={cn(
              "pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border-2 bg-gradient-to-r p-4 shadow-xl shadow-slate-900/12",
              style.border,
              style.bg
            )}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-xs ring-1 ring-slate-200/70">
              {recentToast.emoji}
            </div>

            <div className="min-w-0 flex-1 pr-5">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                  style.badge
                )}
              >
                <ToneIcon className="h-3 w-3" />
                <span>{style.label}</span>
              </span>
              <p className="mt-1 text-sm font-bold leading-snug text-slate-900">
                {recentToast.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {recentToast.description}
              </p>
            </div>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="ปิดการแจ้งเตือน"
              className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/80 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
