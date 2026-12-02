"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Award,
  Coins,
  Crown,
  GraduationCap,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CuteProgress } from "@/components/ui/cute-progress";
import { AnimatedCounter, TiltShowcase } from "@/components/ui/MotionEffects";
import {
  ACHIEVEMENTS,
  AVATAR_THEME_META,
  calculateLevelInfo,
  createDefaultProgress,
  getAvatarEmoji,
} from "@/data/student-progress";
import { computeRankedBoard } from "@/lib/ranking";
import { useStudentStore } from "@/store/useStudentStore";
import {
  EASE_GAMING,
  maskedLineReveal,
  SPRING_BOUNCY,
  staggerContainer,
  staggerItem,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

export function HeroSection() {
  const {
    currentStudent,
    classrooms,
    progressByStudent,
    leaderboard,
    openLoginModal,
  } = useStudentStore();

  const studentProgress = currentStudent
    ? progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent)
    : null;
  const studentLevel = studentProgress
    ? calculateLevelInfo(studentProgress.xp)
    : null;

  const myRankInfo = React.useMemo(() => {
    if (!currentStudent) return null;
    const { allRanked } = computeRankedBoard(leaderboard, {
      scope: "all",
      sortBy: "score",
    });
    return (
      allRanked.find((entry) => entry.studentId === currentStudent.id) ?? null
    );
  }, [currentStudent, leaderboard]);

  const sectionRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, -20]);

  const totalStudentsCount = React.useMemo(
    () => classrooms.reduce((sum, c) => sum + c.students.length, 0),
    [classrooms]
  );

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-14"
    >
      <div className="pointer-events-none absolute inset-0 dot-pattern-bg opacity-55 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,black_25%,transparent_80%)]" />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 18, -10, 0], y: [0, -14, 12, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-100/80 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -16, 12, 0], y: [0, 16, -10, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-sky-100/80 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Crisp Minimal Title + Big Visual CTA Buttons */}
          <motion.div
            variants={staggerContainer(0.06, 0.04)}
            initial="hidden"
            animate="visible"
            className="space-y-5 lg:col-span-5"
          >
            <motion.div variants={staggerItem}>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  {currentStudent && studentProgress
                    ? `สวัสดี น้อง${studentProgress.nickname} (${currentStudent.shortClass})`
                    : "CS Student Hub · ป.4 – ม.3"}
                </span>
              </span>
            </motion.div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-[52px]">
              <span className="block overflow-hidden pb-1">
                <motion.span
                  variants={maskedLineReveal}
                  className="block text-slate-900"
                >
                  โลกของนักเรียน
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-1">
                <motion.span
                  variants={maskedLineReveal}
                  className="block hero-gradient-text"
                >
                  CS Student Hub
                </motion.span>
              </span>
            </h1>

            <motion.div
              variants={staggerItem}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              {currentStudent ? (
                <Button
                  asChild
                  size="lg"
                  variant="primary"
                  className="group hero-btn-sheen h-12 rounded-2xl px-6"
                >
                  <Link href="/profile">
                    <User className="h-4 w-4" />
                    <span>โปรไฟล์ของฉัน</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  variant="primary"
                  onClick={openLoginModal}
                  className="group hero-btn-sheen h-12 rounded-2xl px-6"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>เข้าสู่ระบบเลย</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              )}

              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-2xl border-indigo-200 bg-indigo-50/80 px-5 text-indigo-800 hover:bg-indigo-100"
              >
                <Link href="/games">
                  <span>🎮 คลังรวมเกม</span>
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-2xl bg-white px-5"
              >
                <Link href="/ranking">
                  <Crown className="h-4 w-4 text-amber-500" />
                  <span>อันดับ Rank</span>
                </Link>
              </Button>
            </motion.div>

            {/* Compact Visual Icon Chips */}
            <motion.div
              variants={staggerItem}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 shadow-2xs">
                <motion.span
                  whileHover={{ rotate: -8, scale: 1.1 }}
                  transition={SPRING_BOUNCY}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
                >
                  <GraduationCap className="h-4 w-4" />
                </motion.span>
                <span className="text-sm font-extrabold text-slate-900">
                  <AnimatedCounter to={totalStudentsCount} suffix=" คน" />
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 shadow-2xs">
                <motion.span
                  whileHover={{ rotate: -8, scale: 1.1 }}
                  transition={SPRING_BOUNCY}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600"
                >
                  <Award className="h-4 w-4" />
                </motion.span>
                <span className="text-sm font-extrabold text-slate-900">
                  <AnimatedCounter to={ACHIEVEMENTS.length} suffix=" Badge" />
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 shadow-2xs">
                <motion.span
                  whileHover={{ rotate: -8, scale: 1.1 }}
                  transition={SPRING_BOUNCY}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"
                >
                  <ShieldCheck className="h-4 w-4" />
                </motion.span>
                <span className="text-sm font-extrabold text-slate-900">
                  PIN 4 หลัก
                </span>
              </div>
            </motion.div>
          </motion.div>

          {/* RIGHT: Big Illustrated 3D Academy Stage + Floating Glass Passport */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE_GAMING }}
            style={{ y: cardParallaxY }}
            className="lg:col-span-7"
          >
            <TiltShowcase>
              <div className="overflow-hidden rounded-[32px] border border-slate-200/90 bg-white shadow-[0_28px_70px_-20px_rgba(79,70,229,0.22)]">
                {/* Full-Bleed 3D Student Academy Artwork */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-indigo-100 to-amber-50">
                  <Image
                    src="/images/hub/hero-academy.jpg"
                    alt="ภาพประกอบสถาบันนักเรียน CS Student Hub"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent"
                  />

                  {/* Floating Top-Right Status Badge */}
                  {currentStudent && myRankInfo ? (
                    <Link
                      href="/ranking"
                      className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-amber-900 shadow-md backdrop-blur-md transition-transform hover:scale-105"
                    >
                      <Crown className="h-3.5 w-3.5 text-amber-500" />
                      <span>
                        รวม #{myRankInfo.metricOverallRank} ·{" "}
                        {currentStudent.shortClass} #
                        {myRankInfo.metricClassRank}
                      </span>
                    </Link>
                  ) : (
                    <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-indigo-800 shadow-md backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      <span>รับโบนัส +25 XP · +15 🪙</span>
                    </span>
                  )}

                  {/* Floating Bottom Identity Strip over Artwork */}
                  <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
                    {currentStudent && studentProgress && studentLevel ? (
                      <div className="flex items-center gap-3 rounded-2xl border border-white/30 bg-white/92 px-3.5 py-2 shadow-lg backdrop-blur-md">
                        <span
                          className={cn(
                            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-2xl text-white shadow-sm",
                            AVATAR_THEME_META[studentProgress.avatarTheme]
                              .gradientClass,
                            studentProgress.equippedGoldFrame &&
                              "ring-2 ring-amber-400"
                          )}
                        >
                          {getAvatarEmoji(studentProgress.avatarIcon)}
                        </span>
                        <div className="leading-tight">
                          <p className="text-sm font-extrabold text-slate-900">
                            น้อง{studentProgress.nickname}
                          </p>
                          <p className="text-[11px] font-bold text-indigo-600">
                            Lv.{studentLevel.level} · {currentStudent.shortClass}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={openLoginModal}
                        className="inline-flex items-center gap-2 rounded-2xl bg-white/95 px-4 py-2.5 text-xs font-extrabold text-indigo-900 shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
                      >
                        <span className="text-base">🎓</span>
                        <span>แตะเพื่อเลือกชื่อเข้าสู่ระบบ</span>
                        <ArrowRight className="h-3.5 w-3.5 text-indigo-600" />
                      </button>
                    )}

                    {currentStudent && studentProgress ? (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-xl bg-white/92 px-2.5 py-1.5 text-xs font-extrabold text-emerald-700 shadow-md backdrop-blur-md">
                          <Trophy className="h-3.5 w-3.5 text-emerald-500" />
                          {studentProgress.totalScore.toLocaleString("th-TH")}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-white/92 px-2.5 py-1.5 text-xs font-extrabold text-amber-800 shadow-md backdrop-blur-md">
                          <Coins className="h-3.5 w-3.5 text-amber-500" />
                          {studentProgress.coins}
                        </span>
                      </div>
                    ) : (
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-1 rounded-2xl border border-white/35 bg-slate-900/65 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-slate-900/80"
                      >
                        <span>หน้า Login</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Slim Bottom XP Progress Strip */}
                {currentStudent && studentProgress && studentLevel && (
                  <div className="border-t border-slate-100 bg-white px-5 py-3.5">
                    <CuteProgress
                      variant="berry"
                      size="sm"
                      mascot="🚀"
                      milestones={[25, 50, 75]}
                      value={studentLevel.currentLevelXp}
                      max={studentLevel.xpForNextLevel}
                      label={`Lv.${studentLevel.level} · ${studentLevel.rankTitle}`}
                      rightLabel={`${studentLevel.currentLevelXp}/${studentLevel.xpForNextLevel} XP`}
                      showPercent
                    />
                  </div>
                )}
              </div>
            </TiltShowcase>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
