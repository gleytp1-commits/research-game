"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  Check,
  Coins,
  Crown,
  GraduationCap,
  Home,
  KeyRound,
  Lock,
  Palette,
  Pencil,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ProfileAvatarStudio } from "@/components/profile/ProfileAvatarStudio";
import { ProfilePinPanel } from "@/components/profile/ProfilePinPanel";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { Button } from "@/components/ui/button";
import { CuteProgress } from "@/components/ui/cute-progress";
import {
  ACHIEVEMENTS,
  AVATAR_THEME_META,
  REWARD_SHOP_ITEMS,
  calculateLevelInfo,
  createDefaultProgress,
  getAvatarEmoji,
} from "@/data/student-progress";
import { EASE_GAMING, SPRING_SNAPPY } from "@/lib/motion";
import { computeRankedBoard } from "@/lib/ranking";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

type ProfileTabId = "rewards" | "ranking" | "style" | "security";

const PROFILE_TABS: Array<{
  id: ProfileTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "rewards", label: "รางวัล", Icon: Trophy },
  { id: "ranking", label: "อันดับ", Icon: Crown },
  { id: "style", label: "แต่งตัว", Icon: Palette },
  { id: "security", label: "รหัส PIN", Icon: KeyRound },
];

export function StudentProfileDashboard() {
  const {
    currentStudent,
    classrooms,
    isHydrated,
    progressByStudent,
    leaderboard,
    syncStatus,
    lastSyncedAt,
    syncFromSupabase,
    openLoginModal,
    updateProfile,
    changeStudentPin,
    redeemReward,
  } = useStudentStore();

  const [activeTab, setActiveTab] = React.useState<ProfileTabId>("rewards");

  const progress = React.useMemo(() => {
    if (!currentStudent) return null;
    return (
      progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent)
    );
  }, [currentStudent, progressByStudent]);

  const myRankEntry = React.useMemo(() => {
    if (!currentStudent) return null;
    const { allRanked } = computeRankedBoard(leaderboard, {
      scope: "all",
      sortBy: "score",
    });
    return (
      allRanked.find((entry) => entry.studentId === currentStudent.id) ?? null
    );
  }, [currentStudent, leaderboard]);

  const unlockedTitleOptions = React.useMemo(() => {
    const base = ["นักเรียนฝึกหัด CS Hub"];
    if (!progress) return base;
    for (const item of REWARD_SHOP_ITEMS) {
      if (
        item.unlocksTitle &&
        progress.redeemedRewardIds.includes(item.id) &&
        !base.includes(item.unlocksTitle)
      ) {
        base.push(item.unlocksTitle);
      }
    }
    if (!base.includes(progress.titleBadge)) {
      base.push(progress.titleBadge);
    }
    return base;
  }, [progress]);

  const syncTitleTooltip =
    syncStatus === "connected"
      ? `ซิงค์ Supabase แล้ว${lastSyncedAt ? ` (${lastSyncedAt})` : ""}`
      : syncStatus === "syncing"
      ? "กำลังซิงค์ข้อมูล..."
      : syncStatus === "schema-missing"
      ? "รอสร้างตารางใน Supabase"
      : "โหมดออฟไลน์";

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1 py-6 sm:py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {!isHydrated ? (
            <div className="space-y-5">
              <div className="h-56 animate-pulse rounded-[32px] border border-slate-200 bg-white p-6" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-3xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            </div>
          ) : !currentStudent || !progress ? (
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_GAMING }}
              className="mx-auto max-w-md overflow-hidden rounded-[32px] border border-indigo-100 bg-white text-center shadow-lg shadow-indigo-500/8"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-indigo-50">
                <Image
                  src="/images/hub/card-profile.jpg"
                  alt="โปรไฟล์นักเรียน CS Student Hub"
                  fill
                  sizes="(max-width: 640px) 100vw, 448px"
                  className="object-cover"
                />
              </div>
              <div className="p-7 sm:p-8">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  เข้าสู่โปรไฟล์ของคุณ
                </h1>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Button
                    type="button"
                    size="lg"
                    onClick={openLoginModal}
                    className="w-full rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white"
                  >
                    <Sparkles className="h-4 w-4 text-amber-200" />
                    <span>เข้าสู่ระบบเลย</span>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-slate-500"
                  >
                    <Link href="/">กลับหน้าแรก</Link>
                  </Button>
                </div>
              </div>
            </motion.section>
          ) : (
            (() => {
              const levelInfo = calculateLevelInfo(progress.xp);
              const themeMeta = AVATAR_THEME_META[progress.avatarTheme];
              const unlockedCount = progress.unlockedAchievementIds.length;

              return (
                <div className="space-y-5">
                  {/* Visual Student Passport Hero Card */}
                  <motion.section
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE_GAMING }}
                    className="relative overflow-hidden rounded-[32px] border border-slate-200/90 bg-white shadow-sm"
                  >
                    {/* Illustrated Passport Cover Strip */}
                    <div className="relative h-28 w-full overflow-hidden bg-indigo-100 sm:h-32">
                      <Image
                        src="/images/hub/card-profile.jpg"
                        alt="พื้นหลังโปรไฟล์นักเรียน"
                        fill
                        sizes="100vw"
                        className="object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-white"
                      />
                    </div>

                    <div className="relative z-10 -mt-10 p-5 pt-0 sm:p-7 sm:pt-0">
                    {/* Soft Avatar Theme Ambient Glow */}
                    <div
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br opacity-15 blur-3xl",
                        themeMeta.gradientClass
                      )}
                    />

                    {/* Top Row: Avatar + Friendly Name + Compact Utility Buttons */}
                    <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:text-left">
                        {/* Avatar + Quick Edit Pencil */}
                        <div className="relative shrink-0">
                          <div
                            className={cn(
                              "flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br text-5xl text-white shadow-lg sm:h-28 sm:w-28",
                              themeMeta.gradientClass,
                              progress.equippedGoldFrame
                                ? "ring-4 ring-amber-400 shadow-amber-400/35"
                                : "ring-4 ring-white"
                            )}
                          >
                            {getAvatarEmoji(progress.avatarIcon)}
                          </div>

                          {progress.equippedGoldFrame && (
                            <span
                              title="กรอบอวตารทองคำ"
                              className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-indigo-950 shadow-sm ring-2 ring-white"
                            >
                              <Crown className="h-4 w-4" />
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => setActiveTab("style")}
                            aria-label="แต่งตัวอวตาร"
                            title="แต่งตัวอวตาร"
                            className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Nickname + Concise Visual Pills */}
                        <div className="space-y-2">
                          <div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                              น้อง{progress.nickname}
                            </h1>
                            <p className="text-xs font-medium text-slate-500 sm:text-sm">
                              {currentStudent.fullName}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                              <GraduationCap className="h-3.5 w-3.5 text-indigo-500" />
                              {currentStudent.shortClass} · เลขที่{" "}
                              {currentStudent.number}
                            </span>

                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                              {progress.titleBadge}
                            </span>

                            {myRankEntry && (
                              <Link
                                href="/ranking"
                                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200 transition-colors hover:bg-amber-100"
                              >
                                <Crown className="h-3.5 w-3.5 text-amber-500" />
                                รวม #{myRankEntry.metricOverallRank} · ห้อง #
                                {myRankEntry.metricClassRank}
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Compact Icon Utility Strip */}
                      <div className="flex items-center justify-center gap-2 sm:justify-end">
                        <button
                          type="button"
                          onClick={() => void syncFromSupabase()}
                          disabled={syncStatus === "syncing"}
                          title={syncTitleTooltip}
                          aria-label={syncTitleTooltip}
                          className="inline-flex h-10 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                        >
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              syncStatus === "connected"
                                ? "bg-emerald-500"
                                : syncStatus === "syncing"
                                ? "bg-indigo-500"
                                : syncStatus === "schema-missing"
                                ? "bg-amber-500"
                                : "bg-slate-400"
                            )}
                          />
                          <RefreshCw
                            className={cn(
                              "h-3.5 w-3.5 text-slate-600",
                              syncStatus === "syncing" && "animate-spin"
                            )}
                          />
                          <span>ซิงค์</span>
                        </button>

                        <Link
                          href="/"
                          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                        >
                          <Home className="h-3.5 w-3.5 text-slate-500" />
                          <span>หน้าแรก</span>
                        </Link>
                      </div>
                    </div>

                    {/* Visual XP Level Progress Strip */}
                    <div className="relative z-10 mt-6 rounded-2xl border border-indigo-100/90 bg-gradient-to-r from-indigo-50/60 via-slate-50/75 to-sky-50/60 p-4">
                      <div className="mb-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          <span className="rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-3 py-1 font-extrabold text-white shadow-xs">
                            Lv.{levelInfo.level}
                          </span>
                          <span className="font-extrabold text-slate-800">
                            {levelInfo.rankTitle}
                          </span>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100 tabular-nums">
                          {levelInfo.currentLevelXp} / {levelInfo.xpForNextLevel}{" "}
                          XP
                        </span>
                      </div>

                      <CuteProgress
                        value={levelInfo.currentLevelXp}
                        max={levelInfo.xpForNextLevel}
                        variant="berry"
                        size="lg"
                        mascot="🚀"
                        milestones={[25, 50, 75]}
                        showPercent
                        ariaLabel="แถบเลเวลนักเรียน"
                      />
                    </div>
                    </div>
                  </motion.section>

                  {/* 4 Visual Bento Stat Tiles (Minimal Text, Tap to Navigate) */}
                  <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab("ranking")}
                      className="flex items-center gap-3.5 rounded-3xl border border-emerald-200/80 bg-white p-4 text-left shadow-2xs transition-all hover:border-emerald-300 hover:shadow-md cursor-pointer"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-2xl">
                        🏆
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-500">
                          คะแนน
                        </p>
                        <p className="truncate text-2xl font-extrabold text-emerald-600 tabular-nums">
                          {progress.totalScore.toLocaleString("th-TH")}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("rewards")}
                      className="flex items-center gap-3.5 rounded-3xl border border-amber-200/80 bg-white p-4 text-left shadow-2xs transition-all hover:border-amber-300 hover:shadow-md cursor-pointer"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-2xl">
                        🪙
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-500">
                          เหรียญ
                        </p>
                        <p className="truncate text-2xl font-extrabold text-amber-600 tabular-nums">
                          {progress.coins.toLocaleString("th-TH")}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("rewards")}
                      className="flex items-center gap-3.5 rounded-3xl border border-orange-200/80 bg-white p-4 text-left shadow-2xs transition-all hover:border-orange-300 hover:shadow-md cursor-pointer"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
                        🏅
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-500">
                          เหรียญรางวัล
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-sm font-extrabold text-slate-800 tabular-nums">
                          <span>🥇{progress.medals.gold}</span>
                          <span>🥈{progress.medals.silver}</span>
                          <span>🥉{progress.medals.bronze}</span>
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("rewards")}
                      className="flex items-center gap-3.5 rounded-3xl border border-rose-200/80 bg-white p-4 text-left shadow-2xs transition-all hover:border-rose-300 hover:shadow-md cursor-pointer"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
                        ⭐
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-slate-500">
                          Badge
                        </p>
                        <p className="text-xl font-extrabold text-rose-600 tabular-nums">
                          {unlockedCount} / {ACHIEVEMENTS.length}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1">
                          {ACHIEVEMENTS.map((ach) => (
                            <span
                              key={ach.id}
                              className={cn(
                                "h-1.5 flex-1 rounded-full",
                                progress.unlockedAchievementIds.includes(ach.id)
                                  ? "bg-amber-400"
                                  : "bg-slate-200"
                              )}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  </section>

                  {/* 4 Playful Icon-First Tabs */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-3xl border border-slate-200/90 bg-white p-1.5 shadow-2xs sm:grid-cols-4">
                    {PROFILE_TABS.map((tab) => {
                      const isActive = activeTab === tab.id;
                      const TabIcon = tab.Icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={cn(
                            "relative flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-extrabold transition-colors cursor-pointer sm:text-sm",
                            isActive
                              ? "text-white"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="profile-visual-tab"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 shadow-sm"
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5">
                            <TabIcon className="h-4 w-4" />
                            <span>{tab.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab Content */}
                  <AnimatePresence mode="wait">
                    {activeTab === "rewards" && (
                      <motion.div
                        key="tab-rewards"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-5"
                      >
                        {/* Sticker Badge Album */}
                        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                              ⭐ สติกเกอร์ Badge
                            </h2>
                            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
                              {unlockedCount} / {ACHIEVEMENTS.length}
                            </span>
                          </div>

                          <CuteProgress
                            className="mt-3"
                            variant="sunny"
                            size="sm"
                            mascot="🌟"
                            value={unlockedCount}
                            max={ACHIEVEMENTS.length}
                            showPercent
                            ariaLabel="ความคืบหน้าสติกเกอร์ Badge"
                          />

                          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                            {ACHIEVEMENTS.map((ach) => {
                              const unlocked =
                                progress.unlockedAchievementIds.includes(
                                  ach.id
                                );
                              return (
                                <div
                                  key={ach.id}
                                  title={ach.description}
                                  className={cn(
                                    "relative flex flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition-all",
                                    unlocked
                                      ? "border-amber-200 bg-gradient-to-b from-amber-50/70 to-white shadow-xs"
                                      : "border-slate-200/80 bg-slate-50/75 opacity-70"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full",
                                      unlocked
                                        ? "bg-emerald-500 text-white"
                                        : "bg-slate-200 text-slate-500"
                                    )}
                                  >
                                    {unlocked ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Lock className="h-2.5 w-2.5" />
                                    )}
                                  </span>

                                  <div
                                    className={cn(
                                      "mt-1 flex h-14 w-14 items-center justify-center rounded-2xl text-3xl",
                                      unlocked
                                        ? "bg-white shadow-xs ring-1 ring-amber-200"
                                        : "bg-slate-200/75 grayscale"
                                    )}
                                  >
                                    {ach.emoji}
                                  </div>

                                  <p className="mt-2.5 line-clamp-2 text-xs font-extrabold leading-snug text-slate-900">
                                    {ach.title}
                                  </p>

                                  <span className="mt-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                    +{ach.xpBonus} XP · +{ach.coinBonus} 🪙
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Visual Reward Shop */}
                        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <ShoppingBag className="h-5 w-5 text-indigo-600" />
                              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                                🛍️ ร้านแลกรางวัล
                              </h2>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                              <Coins className="h-3.5 w-3.5 text-amber-600" />
                              <span>{progress.coins} 🪙</span>
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {REWARD_SHOP_ITEMS.map((item) => {
                              const owned =
                                progress.redeemedRewardIds.includes(item.id);
                              const canAfford =
                                progress.coins >= item.costCoins;
                              const isEquipped =
                                (item.unlocksTitle &&
                                  progress.titleBadge === item.unlocksTitle) ||
                                (item.unlocksGoldFrame &&
                                  progress.equippedGoldFrame);

                              return (
                                <div
                                  key={item.id}
                                  title={item.description}
                                  className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-slate-50/55 p-4 text-center"
                                >
                                  <div className="flex w-full flex-col items-center">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-4xl shadow-2xs ring-1 ring-slate-200/80">
                                      {item.emoji}
                                    </div>
                                    <h3 className="mt-3 line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 sm:text-sm">
                                      {item.title}
                                    </h3>
                                    <span className="mt-2 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200">
                                      {item.costCoins} 🪙
                                    </span>
                                  </div>

                                  <div className="mt-4 w-full">
                                    {owned ? (
                                      !item.unlocksTitle &&
                                      !item.unlocksGoldFrame ? (
                                        <span className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-100 py-2.5 text-xs font-extrabold text-emerald-800">
                                          <Check className="h-3.5 w-3.5" />
                                          <span>สะสมแล้ว ✓</span>
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => redeemReward(item.id)}
                                          className={cn(
                                            "flex w-full items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-extrabold transition-colors cursor-pointer",
                                            isEquipped
                                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                              : "border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
                                          )}
                                        >
                                          <Award className="h-3.5 w-3.5" />
                                          <span>
                                            {isEquipped
                                              ? "กำลังใส่อยู่ ✓"
                                              : "กดสวมใส่"}
                                          </span>
                                        </button>
                                      )
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={!canAfford}
                                        onClick={() => redeemReward(item.id)}
                                        className={cn(
                                          "flex w-full items-center justify-center rounded-xl py-2.5 text-xs font-extrabold transition-all",
                                          canAfford
                                            ? "bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                                            : "cursor-not-allowed bg-slate-200 text-slate-500"
                                        )}
                                      >
                                        {canAfford
                                          ? "แลกเลย"
                                          : `ขาดอีก ${
                                              item.costCoins - progress.coins
                                            } 🪙`}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === "ranking" && (
                      <motion.div
                        key="tab-ranking"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/55 px-4 py-2.5">
                          <span className="text-xs font-bold text-indigo-900">
                            👑 อันดับทั้งหมด & เฉพาะชั้น
                          </span>
                          <Button asChild variant="secondary" size="sm">
                            <Link href="/ranking">
                              <span>เปิดเต็มจอ</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </div>

                        <RankingBoard compact />
                      </motion.div>
                    )}

                    {activeTab === "style" && (
                      <ProfileAvatarStudio
                        key={`${currentStudent.id}:${currentStudent.fullName}:${currentStudent.classId}:${currentStudent.number}:${progress.nickname}:${progress.avatarIcon}:${progress.avatarTheme}:${progress.titleBadge}`}
                        student={currentStudent}
                        classrooms={classrooms}
                        progress={progress}
                        unlockedTitleOptions={unlockedTitleOptions}
                        onSave={updateProfile}
                      />
                    )}

                    {activeTab === "security" && (
                      <ProfilePinPanel
                        key={`${currentStudent.id}:${progress.pinHash ?? "none"}`}
                        hasExistingPin={Boolean(progress.pinHash)}
                        onChangePin={changeStudentPin}
                      />
                    )}
                  </AnimatePresence>
                </div>
              );
            })()
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
