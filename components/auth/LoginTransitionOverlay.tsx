"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import {
  AVATAR_THEME_META,
  calculateLevelInfo,
  createDefaultProgress,
  getAvatarEmoji,
  type StudentProgressData,
} from "@/data/student-progress";
import { EASE_GAMING, SPRING_BOUNCY, SPRING_SNAPPY } from "@/lib/motion";
import { playPortalChime } from "@/lib/sound-fx";
import {
  useStudentStore,
  type LoginTransitionPayload,
} from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

const PORTAL_PARTICLES = [
  { left: "12%", top: "74%", size: "h-1 w-1", delay: 0, dur: 4.4, drift: -28 },
  { left: "24%", top: "82%", size: "h-1.5 w-1.5", delay: 0.6, dur: 5.0, drift: -36 },
  { left: "38%", top: "78%", size: "h-1 w-1", delay: 1.1, dur: 4.2, drift: -24 },
  { left: "62%", top: "80%", size: "h-1 w-1", delay: 0.3, dur: 4.8, drift: -32 },
  { left: "76%", top: "72%", size: "h-1.5 w-1.5", delay: 0.9, dur: 5.2, drift: -34 },
  { left: "88%", top: "68%", size: "h-1 w-1", delay: 0.2, dur: 4.5, drift: -26 },
  { left: "16%", top: "30%", size: "h-1 w-1", delay: 0.7, dur: 3.9, drift: -18 },
  { left: "82%", top: "28%", size: "h-1.5 w-1.5", delay: 0.4, dur: 4.6, drift: -22 },
  { left: "48%", top: "14%", size: "h-1 w-1", delay: 1.3, dur: 4.1, drift: -16 },
  { left: "70%", top: "48%", size: "h-1 w-1", delay: 0.8, dur: 4.3, drift: -20 },
] as const;

const BURST_PARTICLES = [
  { x: -64, y: -44, size: "h-1.5 w-1.5", color: "bg-cyan-300", delay: 0.12 },
  { x: 66, y: -40, size: "h-1.5 w-1.5", color: "bg-indigo-300", delay: 0.16 },
  { x: -76, y: 10, size: "h-1 w-1", color: "bg-sky-300", delay: 0.2 },
  { x: 78, y: 14, size: "h-1 w-1", color: "bg-emerald-300", delay: 0.24 },
  { x: -42, y: -68, size: "h-1.5 w-1.5", color: "bg-violet-300", delay: 0.18 },
  { x: 46, y: -66, size: "h-1.5 w-1.5", color: "bg-cyan-200", delay: 0.22 },
  { x: -50, y: 54, size: "h-1 w-1", color: "bg-teal-300", delay: 0.25 },
  { x: 52, y: 52, size: "h-1 w-1", color: "bg-sky-200", delay: 0.28 },
] as const;

const BADGE_COPY: Record<
  LoginTransitionPayload["kind"],
  { pill: string; headingPrefix: string }
> = {
  register: {
    pill: "NEW ACCOUNT • สมัครสมาชิกสำเร็จ",
    headingPrefix: "ยินดีต้อนรับสู่ CS Student Hub",
  },
  "first-login": {
    pill: "2FA SECURED • ตั้งรหัส 2 ชั้นสำเร็จ",
    headingPrefix: "พร้อมเริ่มต้นการใช้งาน CS Student Hub",
  },
  returning: {
    pill: "ACCESS GRANTED • ยืนยันตัวตนสำเร็จ",
    headingPrefix: "ยินดีต้อนรับกลับมา",
  },
};

const BOOT_STEPS = [
  { id: "verify", label: "ยืนยันตัวตน", threshold: 40 },
  { id: "sync", label: "ซิงก์โปรไฟล์", threshold: 80 },
  { id: "portal", label: "เปิดพอร์ทัล", threshold: 100 },
] as const;

function LoginTransitionStage({
  transitionData,
  progress,
  onFinish,
}: {
  transitionData: LoginTransitionPayload;
  progress: StudentProgressData;
  onFinish: () => void;
}) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [progressValue, setProgressValue] = React.useState(18);

  React.useEffect(() => {
    try {
      playPortalChime(false);
    } catch {
      // Ignore browser audio autoplay restrictions
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onFinish();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    const t1 = window.setTimeout(() => setProgressValue(48), 220);
    const t2 = window.setTimeout(() => setProgressValue(82), 860);
    const t3 = window.setTimeout(() => setProgressValue(100), 1460);
    const tDone = window.setTimeout(() => onFinish(), 2350);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tDone);
    };
  }, [onFinish]);

  const { student, kind } = transitionData;
  const themeMeta = AVATAR_THEME_META[progress.avatarTheme];
  const levelInfo = calculateLevelInfo(progress.xp);
  const copy = BADGE_COPY[kind];

  const statusText =
    progressValue < 48
      ? "กำลังตรวจสอบความปลอดภัยและการเชื่อมต่อ..."
      : progressValue < 100
      ? "กำลังซิงก์ข้อมูลโปรไฟล์และคะแนนของคุณ..."
      : "เชื่อมต่อสำเร็จ! กำลังเปิดเข้าสู่หน้าแรก";

  const flarePercent = Math.max(2, Math.min(99, progressValue));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 1.05, filter: "blur(8px)" }
      }
      transition={{ duration: 0.38, ease: EASE_GAMING }}
      role="dialog"
      aria-modal="true"
      aria-label="กำลังเข้าสู่หน้าแรก CS Student Hub"
      className="fixed inset-0 z-[95] flex items-center justify-center overflow-hidden bg-[#050816]/94 p-4 backdrop-blur-2xl"
    >
      {/* Ambient Deep-Space Aurora Orbs */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 32, -16, 0], y: [0, -22, 14, 0] }
        }
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/30 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, -28, 18, 0], y: [0, 20, -14, 0] }
        }
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-24 -right-24 h-[26rem] w-[26rem] rounded-full bg-cyan-400/22 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { scale: [0.95, 1.08, 0.95], opacity: [0.6, 0.95, 0.6] }
        }
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-500/18 blur-3xl"
      />

      {/* Architectural Holographic Grid Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 portal-tech-grid"
      />

      {/* Soft Central Radial Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-radial from-cyan-400/15 via-indigo-500/5 to-transparent blur-2xl"
      />

      {/* Deterministic Micro Light Particles */}
      {PORTAL_PARTICLES.map((particle, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? { opacity: 0.4 }
              : {
                  opacity: [0, 0.75, 0],
                  y: [0, particle.drift],
                  scale: [0.8, 1.15, 0.8],
                }
          }
          transition={{
            duration: particle.dur,
            delay: particle.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ left: particle.left, top: particle.top }}
          className={cn(
            "pointer-events-none absolute rounded-full bg-cyan-300/80 shadow-[0_0_8px_rgba(56,189,248,0.65)]",
            particle.size
          )}
        />
      ))}

      {/* Spatial Holographic Glass Card with Spinning Conic Border */}
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={
          prefersReducedMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.96, y: -14 }
        }
        transition={SPRING_SNAPPY}
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-[32px] p-[1.5px] shadow-[0_0_95px_-20px_rgba(56,189,248,0.45)]"
      >
        {/* Rotating Conic Gradient Luminous Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[-120%] portal-conic-ring opacity-90"
        />

        {/* Dark Frosted Console Body */}
        <div className="relative overflow-hidden rounded-[30.5px] bg-slate-950/85 px-6 py-6 backdrop-blur-2xl sm:px-8 sm:py-7">
          {/* Top Cyan Specular Highlight Hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/75 to-transparent"
          />

          {/* 4 HUD Geometric Corner L-Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-4 h-3.5 w-3.5 rounded-tl border-l border-t border-cyan-400/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-4 h-3.5 w-3.5 rounded-tr border-r border-t border-cyan-400/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-4 h-3.5 w-3.5 rounded-bl border-b border-l border-cyan-400/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 right-4 h-3.5 w-3.5 rounded-br border-b border-r border-cyan-400/45"
          />

          {/* One-Shot Diagonal Glass Light Sweep */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 portal-card-sheen"
          />

          {/* Top Telemetry Strip */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.28, ease: EASE_GAMING }}
            className="relative z-10 flex items-center justify-between gap-2"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold tracking-wide text-cyan-200">
              <span className="relative flex h-2 w-2">
                {!prefersReducedMotion && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>{copy.pill}</span>
            </div>

            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-300">
              {student.shortClass}
            </span>
          </motion.div>

          {/* SVG Biometric Orbital Reactor & Avatar Core */}
          <div className="relative mx-auto my-5 flex h-36 w-36 items-center justify-center">
            {/* Dual Counter-Rotating Telemetry SVG Rings */}
            <svg
              viewBox="0 0 144 144"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient
                  id="portalArcCyan"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#818cf8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.9" />
                </linearGradient>
              </defs>

              <motion.g
                style={{ originX: "72px", originY: "72px" }}
                animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
              >
                <circle
                  cx="72"
                  cy="72"
                  r="66"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.28)"
                  strokeWidth="1.25"
                  strokeDasharray="6 6 22 8"
                />
              </motion.g>

              <motion.g
                style={{ originX: "72px", originY: "72px" }}
                animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              >
                <circle
                  cx="72"
                  cy="72"
                  r="56"
                  fill="none"
                  stroke="url(#portalArcCyan)"
                  strokeWidth="1.75"
                  strokeDasharray="72 34 46 34"
                  strokeLinecap="round"
                />
                <circle
                  cx="72"
                  cy="16"
                  r="3"
                  fill="#67e8f9"
                />
              </motion.g>
            </svg>

            {/* Expanding Sonar Pulse Rings */}
            {!prefersReducedMotion && (
              <>
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [0.85, 1.32], opacity: [0.5, 0] }}
                  transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-4 rounded-full border border-cyan-400/50"
                />
                <motion.span
                  aria-hidden="true"
                  animate={{ scale: [0.85, 1.44], opacity: [0.4, 0] }}
                  transition={{
                    duration: 1.9,
                    delay: 0.65,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                  className="pointer-events-none absolute inset-4 rounded-full border border-indigo-400/45"
                />
              </>
            )}

            {/* Geometric Light Burst Particles */}
            {!prefersReducedMotion &&
              BURST_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    opacity: [0, 0.95, 0],
                    scale: [0.4, 1.25, 0.6],
                  }}
                  transition={{
                    duration: 1.2,
                    delay: p.delay,
                    ease: "easeOut",
                  }}
                  className={cn(
                    "pointer-events-none absolute rounded-full shadow-[0_0_8px_currentColor]",
                    p.size,
                    p.color
                  )}
                />
              ))}

            {/* Center Student Avatar Glass Core */}
            <motion.div
              initial={{ scale: 0.72, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_BOUNCY}
              className={cn(
                "relative z-10 flex h-24 w-24 items-center justify-center overflow-hidden rounded-[26px] bg-gradient-to-br text-4xl text-white shadow-[0_18px_40px_-10px_rgba(14,165,233,0.45)]",
                themeMeta.gradientClass,
                progress.equippedGoldFrame
                  ? "ring-2 ring-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.5)]"
                  : "ring-1 ring-white/30"
              )}
            >
              {/* Inner Top Specular Gloss */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-1 h-1/3 rounded-2xl bg-gradient-to-b from-white/30 to-transparent"
              />

              <span className="relative z-10 select-none">
                {getAvatarEmoji(progress.avatarIcon)}
              </span>

              {/* One-Shot Biometric Cyan Scan Laser */}
              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ top: "-10%", opacity: 0 }}
                  animate={{
                    top: ["-10%", "108%"],
                    opacity: [0, 1, 1, 0],
                  }}
                  transition={{
                    duration: 0.8,
                    delay: 0.15,
                    ease: "easeInOut",
                  }}
                  className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-gradient-to-r from-transparent via-cyan-200 to-transparent shadow-[0_0_12px_2px_rgba(103,232,249,0.9)]"
                />
              )}
            </motion.div>

            {/* Crown Frame Badge */}
            {progress.equippedGoldFrame && (
              <span className="absolute right-4 top-4 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-indigo-950 shadow-md ring-2 ring-slate-950">
                <Crown className="h-3.5 w-3.5" />
              </span>
            )}

            {/* Verified Security Pop Badge */}
            {progressValue >= 45 && (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING_BOUNCY}
                aria-label="ยืนยันสิทธิ์แล้ว"
                className="absolute bottom-4 right-4 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.75)] ring-2 ring-slate-950"
              >
                <ShieldCheck className="h-4 w-4" />
              </motion.span>
            )}
          </div>

          {/* Student Identity Header */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.3, ease: EASE_GAMING }}
            className="relative z-10 text-center"
          >
            <p className="text-xs font-semibold tracking-wide text-cyan-300">
              {copy.headingPrefix}
            </p>
            <h2 className="mt-1 bg-gradient-to-r from-white via-sky-100 to-indigo-200 bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
              น้อง{progress.nickname}
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-400">
              {student.fullName} · {student.className}
            </p>

            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-0.5 text-[11px] font-semibold text-indigo-200">
              <Sparkles className="h-3 w-3 text-cyan-300" />
              <span>{progress.titleBadge}</span>
            </div>
          </motion.div>

          {/* 3-Column Glass Bento HUD Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.32, ease: EASE_GAMING }}
            className="relative z-10 mt-5 grid grid-cols-3 gap-2.5"
          >
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-center backdrop-blur-sm">
              <div className="mx-auto flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 shadow-[0_0_12px_rgba(129,140,248,0.28)]">
                <Zap className="h-3.5 w-3.5" />
              </div>
              <p className="mt-1.5 text-sm font-extrabold text-white tabular-nums">
                Lv.{levelInfo.level}
              </p>
              <p className="truncate text-[10px] font-medium text-slate-400">
                {levelInfo.rankTitle}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-center backdrop-blur-sm">
              <div className="mx-auto flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.25)]">
                <Coins className="h-3.5 w-3.5" />
              </div>
              <p className="mt-1.5 text-sm font-extrabold text-white tabular-nums">
                {progress.coins.toLocaleString("th-TH")}
              </p>
              <p className="text-[10px] font-medium text-slate-400">
                เหรียญสะสม
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-center backdrop-blur-sm">
              <div className="mx-auto flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.25)]">
                <Trophy className="h-3.5 w-3.5" />
              </div>
              <p className="mt-1.5 text-sm font-extrabold text-white tabular-nums">
                {progress.totalScore.toLocaleString("th-TH")}
              </p>
              <p className="text-[10px] font-medium text-slate-400">
                คะแนนรวม
              </p>
            </div>
          </motion.div>

          {/* Multi-Stage Tech Boot Console */}
          <div className="relative z-10 mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            {/* 3 Stage Telemetry Steps */}
            <div className="mb-3 grid grid-cols-3 gap-2">
              {BOOT_STEPS.map((step, idx) => {
                const isDone = progressValue >= step.threshold;
                const prevThreshold = idx === 0 ? 0 : BOOT_STEPS[idx - 1].threshold;
                const isActive = !isDone && progressValue >= prevThreshold;

                return (
                  <div
                    key={step.id}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-semibold transition-colors",
                      isDone
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                        : isActive
                        ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-200"
                        : "border-white/5 bg-white/[0.02] text-slate-500"
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : isActive ? (
                      <Loader2
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 text-cyan-300",
                          !prefersReducedMotion && "animate-spin"
                        )}
                      />
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600" />
                    )}
                    <span className="truncate">{step.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Status Message & Tabular Percentage */}
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-medium text-slate-300">
                {statusText}
              </span>
              <span className="shrink-0 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300 tabular-nums">
                {progressValue}%
              </span>
            </div>

            {/* Luminous Plasma Progress Bar via @radix-ui/react-progress */}
            <div className="relative">
              <ProgressPrimitive.Root
                value={progressValue}
                max={100}
                aria-label="ความคืบหน้าการเข้าสู่หน้าแรก"
                className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-white/10"
              >
                <ProgressPrimitive.Indicator asChild>
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${progressValue}%` }}
                    transition={{ duration: 0.55, ease: EASE_GAMING }}
                    className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 shadow-[0_0_14px_rgba(34,211,238,0.5)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 portal-progress-shimmer"
                    />
                  </motion.div>
                </ProgressPrimitive.Indicator>
              </ProgressPrimitive.Root>

              {/* Glowing Leading Photon Tip */}
              <motion.span
                aria-hidden="true"
                initial={{ left: "2%" }}
                animate={{ left: `${flarePercent}%` }}
                transition={{ duration: 0.55, ease: EASE_GAMING }}
                className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_4px_rgba(56,189,248,0.9)]"
              />
            </div>
          </div>

          {/* Translucent Skip Action Pill */}
          <div className="relative z-10 mt-5 flex justify-center">
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-white cursor-pointer"
            >
              <span>เข้าสู่หน้าแรกทันที</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function LoginTransitionOverlay() {
  const { loginTransition, progressByStudent, clearLoginTransition } =
    useStudentStore();

  return (
    <AnimatePresence>
      {loginTransition && (
        <LoginTransitionStage
          key={loginTransition.id}
          transitionData={loginTransition}
          progress={
            progressByStudent[loginTransition.student.id] ??
            createDefaultProgress(loginTransition.student)
          }
          onFinish={clearLoginTransition}
        />
      )}
    </AnimatePresence>
  );
}
