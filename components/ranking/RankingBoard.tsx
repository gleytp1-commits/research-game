"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Award,
  Coins,
  Crown,
  Filter,
  Globe,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AVATAR_THEME_META, getAvatarEmoji } from "@/data/student-progress";
import { SPRING_SNAPPY } from "@/lib/motion";
import {
  buildClassroomRankSummaries,
  computeRankedBoard,
  getNextRankGap,
  type RankedStudentEntry,
  type RankingScope,
  type RankingSortBy,
} from "@/lib/ranking";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

interface RankingBoardProps {
  compact?: boolean;
  initialScope?: RankingScope;
  initialClassId?: string;
}

const SORT_OPTIONS: Array<{
  id: RankingSortBy;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "score", label: "คะแนนรวม", Icon: Trophy },
  { id: "xp", label: "เลเวล & XP", Icon: Zap },
  { id: "coins", label: "เหรียญรางวัล", Icon: Coins },
];

function formatPrimaryMetric(
  entry: RankedStudentEntry,
  sortBy: RankingSortBy
): string {
  if (sortBy === "xp") {
    return `${entry.xp.toLocaleString("th-TH")} XP`;
  }
  if (sortBy === "coins") {
    return `${entry.coins.toLocaleString("th-TH")} 🪙`;
  }
  return `${entry.totalScore.toLocaleString("th-TH")} คะแนน`;
}

function getMetricValue(
  entry: RankedStudentEntry,
  sortBy: RankingSortBy
): number {
  if (sortBy === "xp") return entry.xp;
  if (sortBy === "coins") return entry.coins;
  return entry.totalScore;
}

function PodiumCard({
  entry,
  slotOrderClass,
  isCenterFirst,
  isSelf,
  sortBy,
  scope,
}: {
  entry: RankedStudentEntry;
  slotOrderClass: string;
  isCenterFirst: boolean;
  isSelf: boolean;
  sortBy: RankingSortBy;
  scope: RankingScope;
}) {
  const rank = entry.displayRank;
  const themeMeta = AVATAR_THEME_META[entry.avatarTheme];

  const cardColors =
    rank === 1
      ? "border-amber-300 bg-gradient-to-b from-amber-50/90 via-white to-orange-50/45 shadow-md shadow-amber-500/12"
      : rank === 2
      ? "border-slate-300 bg-gradient-to-b from-slate-100/80 via-white to-slate-50 shadow-xs"
      : "border-orange-200 bg-gradient-to-b from-orange-50/80 via-white to-amber-50/30 shadow-xs";

  const badgeIcon = rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉";

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SNAPPY}
      className={cn(
        "relative flex flex-col items-center rounded-3xl border p-4 text-center transition-shadow",
        cardColors,
        isCenterFirst && "sm:-mt-3 sm:pb-6 sm:pt-5",
        isSelf && "ring-2 ring-indigo-500 ring-offset-2",
        slotOrderClass
      )}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-xl">{badgeIcon}</span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-extrabold",
            rank === 1
              ? "bg-amber-400/25 text-amber-900"
              : rank === 2
              ? "bg-slate-200 text-slate-800"
              : "bg-orange-200/70 text-orange-900"
          )}
        >
          อันดับ #{rank}
        </span>
      </div>

      <div className="relative mt-3">
        <div
          className={cn(
            "flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br text-3xl text-white shadow-md",
            themeMeta.gradientClass,
            entry.equippedGoldFrame
              ? "ring-3 ring-amber-400"
              : "ring-2 ring-white"
          )}
        >
          {getAvatarEmoji(entry.avatarIcon)}
        </div>
        {rank === 1 && (
          <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-indigo-950 shadow-xs ring-2 ring-white">
            <Crown className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <p className="mt-3 line-clamp-1 text-sm font-extrabold text-slate-900">
        {entry.fullName}
      </p>
      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
        น้อง{entry.nickname} •{" "}
        {scope === "all" ? entry.shortClass : `เลขที่ ${entry.studentNumber}`}
        {isSelf && (
          <span className="ml-1.5 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            คุณ
          </span>
        )}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/70">
          Lv.{entry.level}
        </span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 ring-1 ring-emerald-200/80">
          {formatPrimaryMetric(entry, sortBy)}
        </span>
      </div>
    </motion.div>
  );
}

export function RankingBoard({
  compact = false,
  initialScope = "all",
  initialClassId,
}: RankingBoardProps) {
  const {
    currentStudent,
    classrooms,
    leaderboard,
    syncStatus,
    lastSyncedAt,
    syncFromSupabase,
    openLoginModal,
  } = useStudentStore();

  const [scope, setScope] = React.useState<RankingScope>(initialScope);
  const [manualClassId, setManualClassId] = React.useState<string | null>(
    initialClassId ?? null
  );
  const [sortBy, setSortBy] = React.useState<RankingSortBy>("score");
  const [activeOnly, setActiveOnly] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  const boardTopRef = React.useRef<HTMLDivElement>(null);

  const selectedClassId =
    manualClassId ??
    currentStudent?.classId ??
    classrooms.find((c) => c.students.length > 0)?.id ??
    classrooms[0]?.id ??
    "m1";

  const selectedClassroom =
    classrooms.find((c) => c.id === selectedClassId) ?? classrooms[0];

  const { allRanked, scopedRanked, filtered } = React.useMemo(
    () =>
      computeRankedBoard(leaderboard, {
        scope,
        classId: selectedClassId,
        sortBy,
        activeOnly,
        searchQuery,
      }),
    [leaderboard, scope, selectedClassId, sortBy, activeOnly, searchQuery]
  );

  const classroomSummaries = React.useMemo(
    () => buildClassroomRankSummaries(classrooms, allRanked),
    [classrooms, allRanked]
  );

  const myAllEntry = React.useMemo(
    () =>
      currentStudent
        ? allRanked.find((e) => e.studentId === currentStudent.id) ?? null
        : null,
    [allRanked, currentStudent]
  );

  const myClassTotal = React.useMemo(
    () =>
      currentStudent
        ? allRanked.filter((e) => e.classId === currentStudent.classId).length
        : 0,
    [allRanked, currentStudent]
  );

  const myScopedEntry = React.useMemo(
    () =>
      currentStudent
        ? scopedRanked.find((e) => e.studentId === currentStudent.id) ?? null
        : null,
    [scopedRanked, currentStudent]
  );

  const nextRankGap = React.useMemo(
    () =>
      myScopedEntry
        ? getNextRankGap(myScopedEntry, scopedRanked, sortBy)
        : null,
    [myScopedEntry, scopedRanked, sortBy]
  );

  const topMetricMax = React.useMemo(() => {
    const leader = scopedRanked[0];
    if (!leader) return 1;
    return Math.max(1, getMetricValue(leader, sortBy));
  }, [scopedRanked, sortBy]);

  const showPodium = !searchQuery.trim() && filtered.length > 0;
  const podiumEntries = showPodium ? filtered.slice(0, 3) : [];
  const p1 = podiumEntries[0];
  const p2 = podiumEntries[1];
  const p3 = podiumEntries[2];

  const layoutPrefix = compact ? "ranking-scope-compact" : "ranking-scope-full";

  return (
    <div ref={boardTopRef} className="space-y-6 scroll-mt-24">
      <div className="space-y-5 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        {/* Header + Scope Switcher + Refresh */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                👑 ระบบจัดอันดับนักเรียน (Rank ทั้งหมด & เฉพาะชั้น)
              </h2>
              {syncStatus === "connected" && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  Supabase Live{lastSyncedAt ? ` • ${lastSyncedAt}` : ""}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              สลับดูอันดับรวมของนักเรียนทุกคน หรือดูอันดับแข่งขันภายในแต่ละห้องเรียน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Animated Scope Switcher */}
            <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-100/90 p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer",
                  scope === "all"
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {scope === "all" && (
                  <motion.span
                    layoutId={layoutPrefix}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  <span>อันดับทั้งหมด</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px]",
                      scope === "all"
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    )}
                  >
                    {allRanked.length}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setScope("class")}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer",
                  scope === "class"
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {scope === "class" && (
                  <motion.span
                    layoutId={layoutPrefix}
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>อันดับเฉพาะชั้น</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px]",
                      scope === "class"
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    )}
                  >
                    {selectedClassroom?.shortName ?? "ชั้น"}{" "}
                    {
                      allRanked.filter((e) => e.classId === selectedClassId)
                        .length
                    }
                  </span>
                </span>
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={syncStatus === "syncing"}
              onClick={() => void syncFromSupabase()}
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  syncStatus === "syncing" && "animate-spin"
                )}
              />
              <span>รีเฟรชอันดับ</span>
            </Button>
          </div>
        </div>

        {/* Supabase Schema Missing Notice */}
        {syncStatus === "schema-missing" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/85 p-4 text-xs text-amber-900">
            <p className="font-bold">
              เชื่อมต่อ Supabase Project สำเร็จแล้ว — รอสร้างตารางและ View จัดอันดับ
            </p>
            <p className="mt-1 leading-relaxed text-amber-800">
              เปิด Supabase Dashboard → SQL Editor แล้วนำไฟล์{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-semibold">
                supabase/schema.sql
              </code>{" "}
              ไปกด Run เพื่อให้ตารางและ View จัดอันดับทั้งทั้งหมดและรายห้องซิงค์ร่วมกันทุกอุปกรณ์ครับ
            </p>
          </div>
        )}

        {/* Classroom Selector Pills (when viewing Class Scope) */}
        {scope === "class" && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3">
            <p className="mb-2 text-[11px] font-bold text-indigo-800">
              เลือกห้องเรียนที่ต้องการดูอันดับเฉพาะชั้น:
            </p>
            <div className="flex flex-wrap gap-2">
              {classrooms.map((cls) => {
                const isSelected = cls.id === selectedClassId;
                const isMyRoom = currentStudent?.classId === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setManualClassId(cls.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                      isSelected
                        ? "border-indigo-500 bg-indigo-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                    )}
                  >
                    <span>{cls.shortName}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {cls.students.length}
                    </span>
                    {isMyRoom && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[9px]",
                          isSelected
                            ? "bg-amber-300 text-indigo-950"
                            : "bg-indigo-100 text-indigo-700"
                        )}
                      >
                        ห้องฉัน
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Sort Metric + Search + Active Only Controls */}
        <div className="flex flex-col justify-between gap-3 border-y border-slate-100 py-3.5 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-500">
              เรียงตาม:
            </span>
            {SORT_OPTIONS.map((opt) => {
              const isSelected = sortBy === opt.id;
              const Icon = opt.Icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    isSelected
                      ? "border-indigo-300 bg-indigo-50 text-indigo-700 shadow-2xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[210px] flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ ชื่อเล่น หรือเลขที่..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveOnly((prev) => !prev)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer",
                activeOnly
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>เฉพาะผู้ที่เริ่มสะสมคะแนน</span>
            </button>
          </div>
        </div>

        {/* Current Student Dual-Rank Banner */}
        {currentStudent && myAllEntry && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/85 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-1 text-white">
                  <Globe className="h-3 w-3" />
                  อันดับรวมทั้งหมด #{myAllEntry.metricOverallRank} /{" "}
                  {allRanked.length}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-sky-800 ring-1 ring-sky-200">
                  <Users className="h-3 w-3" />
                  อันดับในชั้น {currentStudent.shortClass} #
                  {myAllEntry.metricClassRank} / {myClassTotal}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-600">
                {myScopedEntry ? (
                  nextRankGap ? (
                    <>
                      อีก{" "}
                      <span className="font-bold text-indigo-700">
                        {nextRankGap.gapAmount.toLocaleString("th-TH")}{" "}
                        {nextRankGap.unitLabel}
                      </span>{" "}
                      จะแซงอันดับ #{nextRankGap.targetRank} (
                      {nextRankGap.aheadStudentName})
                    </>
                  ) : (
                    <span className="font-bold text-amber-700">
                      คุณครองอันดับ 1 ในมุมมองนี้อยู่ตอนนี้! 👑
                    </span>
                  )
                ) : (
                  <>
                    กำลังดูอันดับของ {selectedClassroom?.name ?? "ห้องเรียนอื่น"}
                  </>
                )}
              </p>
            </div>

            {(scope !== "class" ||
              selectedClassId !== currentStudent.classId) && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setScope("class");
                  setManualClassId(currentStudent.classId);
                }}
              >
                <Users className="h-3.5 w-3.5" />
                <span>ดูอันดับห้อง {currentStudent.shortClass}</span>
              </Button>
            )}
          </div>
        )}

        {/* Top 3 Champions Podium */}
        {showPodium && (
          <div className="pt-2">
            <div className="mb-3 flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Top 3 ผู้นำ
                  {scope === "all"
                    ? "รวมทุกชั้นเรียน"
                    : `ประจำ${selectedClassroom?.name ?? "ชั้นเรียน"}`}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
              {p2 && (
                <PodiumCard
                  entry={p2}
                  slotOrderClass="order-2 sm:order-1"
                  isCenterFirst={false}
                  isSelf={currentStudent?.id === p2.studentId}
                  sortBy={sortBy}
                  scope={scope}
                />
              )}
              {p1 && (
                <PodiumCard
                  entry={p1}
                  slotOrderClass={cn(
                    "order-1 sm:order-2",
                    !p2 && !p3 && "sm:col-start-2"
                  )}
                  isCenterFirst
                  isSelf={currentStudent?.id === p1.studentId}
                  sortBy={sortBy}
                  scope={scope}
                />
              )}
              {p3 && (
                <PodiumCard
                  entry={p3}
                  slotOrderClass="order-3"
                  isCenterFirst={false}
                  isSelf={currentStudent?.id === p3.studentId}
                  sortBy={sortBy}
                  scope={scope}
                />
              )}
            </div>
          </div>
        )}

        {/* Full Ranked Rows */}
        {filtered.length > 0 ? (
          <div className="space-y-2.5">
            {filtered.map((entry) => {
              const rank = entry.displayRank;
              const isSelf = currentStudent?.id === entry.studentId;
              const entryTheme = AVATAR_THEME_META[entry.avatarTheme];
              const metricPct = Math.min(
                100,
                Math.round((getMetricValue(entry, sortBy) / topMetricMax) * 100)
              );

              return (
                <div
                  key={entry.studentId}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-colors sm:flex-row sm:items-center",
                    isSelf
                      ? "border-2 border-indigo-400 bg-gradient-to-r from-indigo-50/85 via-white to-sky-50/75 shadow-xs"
                      : "border-slate-200/85 bg-slate-50/55 hover:bg-white"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold",
                        rank === 1
                          ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
                          : rank === 2
                          ? "bg-slate-200 text-slate-700"
                          : rank === 3
                          ? "bg-orange-100 text-orange-800"
                          : "bg-white text-slate-500 ring-1 ring-slate-200"
                      )}
                    >
                      {rank === 1
                        ? "🥇"
                        : rank === 2
                        ? "🥈"
                        : rank === 3
                        ? "🥉"
                        : `#${rank}`}
                    </span>

                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-base text-white shadow-2xs",
                        entryTheme.gradientClass,
                        entry.equippedGoldFrame && "ring-2 ring-amber-400"
                      )}
                    >
                      {getAvatarEmoji(entry.avatarIcon)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {entry.fullName}
                        </p>
                        <span className="text-[11px] font-medium text-slate-500">
                          (น้อง{entry.nickname})
                        </span>
                        {isSelf && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            คุณ
                          </span>
                        )}
                        {!entry.hasActivity && (
                          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            รอเริ่มสะสมคะแนน
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-slate-500">
                        {scope === "all"
                          ? `${entry.shortClass} • เลขที่ ${entry.studentNumber} • อันดับในชั้น #${entry.metricClassRank}`
                          : `เลขที่ ${entry.studentNumber} • อันดับรวม #${entry.metricOverallRank}`}{" "}
                        • {entry.titleBadge}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          style={{ width: `${metricPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold shrink-0">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
                      Lv.{entry.level}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1",
                        sortBy === "score"
                          ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                          : "bg-emerald-50 text-emerald-700"
                      )}
                    >
                      {entry.totalScore.toLocaleString("th-TH")} คะแนน
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1",
                        sortBy === "xp"
                          ? "bg-sky-100 text-sky-800 ring-1 ring-sky-300"
                          : "bg-sky-50 text-sky-700"
                      )}
                    >
                      {entry.xp.toLocaleString("th-TH")} XP
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1",
                        sortBy === "coins"
                          ? "bg-amber-100 text-amber-900 ring-1 ring-amber-300"
                          : "bg-amber-50 text-amber-800"
                      )}
                    >
                      {entry.coins} 🪙 • 🏅 {entry.totalMedals}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
            {scopedRanked.length === 0 && scope === "class" ? (
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-700">
                  ยังไม่มีรายชื่อนักเรียนใน{selectedClassroom?.name ?? "ชั้นเรียนนี้"}
                </p>
                <p className="text-xs text-slate-500">
                  นักเรียนสามารถสมัครสมาชิกเลือกห้องนี้ หรือครูสามารถเพิ่มรายชื่อได้ผ่าน SQL
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setScope("all")}
                  >
                    ดูอันดับทั้งหมด
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={openLoginModal}
                  >
                    สมัครสมาชิก / เข้าสู่ระบบ
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-slate-700">
                  ไม่พบรายชื่อนักเรียนที่ตรงกับตัวกรอง
                </p>
                <div className="flex justify-center gap-2">
                  {searchQuery && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                    >
                      ล้างคำค้นหา
                    </Button>
                  )}
                  {activeOnly && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveOnly(false)}
                    >
                      แสดงนักเรียนทุกคน
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Classroom Comparison Grid (Full Page View Only) */}
      {!compact && (
        <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Award className="h-5 w-5 text-indigo-600" />
                <span>เปรียบเทียบอันดับรายชั้นเรียน</span>
              </h3>
              <p className="text-xs text-slate-500">
                คลิกที่การ์ดห้องเรียนเพื่อดูอันดับนักเรียนเฉพาะชั้นนั้นทันที
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {classroomSummaries.map((summary) => {
              const isSelected =
                scope === "class" && selectedClassId === summary.classId;
              return (
                <button
                  key={summary.classId}
                  type="button"
                  onClick={() => {
                    setScope("class");
                    setManualClassId(summary.classId);
                    boardTopRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  className={cn(
                    "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-2 border-indigo-400 bg-indigo-50/40 shadow-xs"
                      : "border-slate-200/90 bg-slate-50/50 hover:border-indigo-300 hover:bg-white hover:shadow-xs"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-xl bg-indigo-600 px-2.5 py-1 text-xs font-extrabold text-white">
                        {summary.shortName}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {summary.levelGroup}
                      </span>
                    </div>
                    <h4 className="mt-2.5 text-sm font-extrabold text-slate-900">
                      {summary.className}
                    </h4>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white p-2 ring-1 ring-slate-200/70">
                        <p className="text-xs font-extrabold text-slate-900">
                          {summary.studentCount}
                        </p>
                        <p className="text-[10px] text-slate-500">นักเรียน</p>
                      </div>
                      <div className="rounded-xl bg-white p-2 ring-1 ring-slate-200/70">
                        <p className="text-xs font-extrabold text-emerald-700">
                          {summary.totalScore.toLocaleString("th-TH")}
                        </p>
                        <p className="text-[10px] text-slate-500">คะแนนรวม</p>
                      </div>
                      <div className="rounded-xl bg-white p-2 ring-1 ring-slate-200/70">
                        <p className="text-xs font-extrabold text-indigo-700">
                          {summary.averageScore.toLocaleString("th-TH")}
                        </p>
                        <p className="text-[10px] text-slate-500">เฉลี่ย/คน</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-slate-200/70 pt-2.5 text-[11px]">
                    {summary.topStudent ? (
                      <p className="truncate font-semibold text-slate-700">
                        🥇 อันดับ 1:{" "}
                        <span className="text-indigo-700">
                          {summary.topStudent.fullName}
                        </span>{" "}
                        ({summary.topStudent.totalScore.toLocaleString("th-TH")}{" "}
                        คะแนน)
                      </p>
                    ) : (
                      <p className="text-slate-400">
                        ยังไม่มีนักเรียนในห้องนี้
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
