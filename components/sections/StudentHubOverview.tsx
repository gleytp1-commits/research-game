"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Crown,
  Globe,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AVATAR_THEME_META, getAvatarEmoji } from "@/data/student-progress";
import { computeRankedBoard, type RankingScope } from "@/lib/ranking";
import { useStudentStore } from "@/store/useStudentStore";
import {
  SPRING_SNAPPY,
  staggerContainer,
  staggerItem,
  VIEWPORT_ONCE,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

const VISUAL_MENU_CARDS = [
  {
    id: "games",
    title: "คลังรวมเกม",
    subtitle: "Logic Maze 3D · 10 ด่าน",
    emoji: "🎮",
    image: "/images/hub/card-logic-maze.jpg",
    href: "/games",
    accent: "from-sky-600/80 to-indigo-600/70",
  },
  {
    id: "profile",
    title: "โปรไฟล์ & แต่งตัว",
    subtitle: "อวตาร · สีธีม · ฉายา",
    emoji: "🎨",
    image: "/images/hub/card-profile.jpg",
    href: "/profile",
    accent: "from-indigo-600/80 to-violet-600/70",
  },
  {
    id: "ranking",
    title: "อันดับ Rank",
    subtitle: "ทั้งหมด & เฉพาะชั้น",
    emoji: "🏆",
    image: "/images/hub/card-ranking.jpg",
    href: "/ranking",
    accent: "from-amber-500/85 to-orange-500/70",
  },
  {
    id: "rewards",
    title: "เหรียญ & รางวัล",
    subtitle: "Badge · ร้านแลกของ",
    emoji: "🎁",
    image: "/images/hub/card-rewards.jpg",
    href: "/profile",
    accent: "from-emerald-600/80 to-teal-500/70",
  },
] as const;

export function StudentHubOverview() {
  const { currentStudent, classrooms, leaderboard, openLoginModal } =
    useStudentStore();

  const [scope, setScope] = React.useState<RankingScope>("all");
  const [manualClassId, setManualClassId] = React.useState<string | null>(null);

  const selectedClassId =
    manualClassId ??
    currentStudent?.classId ??
    classrooms.find((c) => c.students.length > 0)?.id ??
    classrooms[0]?.id ??
    "m1";

  const selectedClassroom =
    classrooms.find((c) => c.id === selectedClassId) ?? classrooms[0];

  const topFive = React.useMemo(
    () =>
      computeRankedBoard(leaderboard, {
        scope,
        classId: selectedClassId,
        sortBy: "score",
      }).filtered.slice(0, 5),
    [leaderboard, scope, selectedClassId]
  );

  return (
    <section
      id="student-overview"
      className="relative border-y border-slate-200/75 bg-white py-12 sm:py-16 scroll-mt-20"
    >
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        {/* Compact Visual Section Title */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            <span>เลือกเมนูที่ต้องการ</span>
          </h2>
          {!currentStudent && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={openLoginModal}
            >
              เข้าสู่ระบบ
            </Button>
          )}
        </div>

        {/* 4 Big Illustrated Picture Cards */}
        <motion.div
          variants={staggerContainer(0.06, 0.04)}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {VISUAL_MENU_CARDS.map((card) => {
            const targetHref = card.href;

            return (
              <motion.div
                key={card.id}
                variants={staggerItem}
                whileHover={{ y: -6, transition: SPRING_SNAPPY }}
              >
                <Link
                  href={targetHref}
                  className="group block overflow-hidden rounded-[26px] border border-slate-200/90 bg-white shadow-sm transition-shadow hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/12"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <Image
                      src={card.image}
                      alt={card.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/92 text-xl shadow-md backdrop-blur-sm">
                      {card.emoji}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-4">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-700">
                        {card.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Illustrated Top 5 Champions Preview */}
        <div className="overflow-hidden rounded-[30px] border border-slate-200/90 bg-slate-50/75 shadow-sm">
          {/* Illustrated Header Banner */}
          <div className="relative overflow-hidden px-5 py-5 text-white sm:px-7 sm:py-6">
            <Image
              src="/images/hub/ranking-banner.jpg"
              alt="เวทีจัดอันดับนักเรียน CS Student Hub"
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#171242]/92 via-[#2b2373]/80 to-sky-900/55"
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-indigo-950 shadow-md">
                  <Crown className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg font-extrabold sm:text-xl">
                    🏆 Top 5 นักเรียน
                  </h3>
                  <p className="text-xs text-indigo-100">
                    {scope === "all"
                      ? "อันดับรวมทุกชั้นเรียน"
                      : `อันดับประจำ${selectedClassroom?.shortName ?? "ชั้นเรียน"}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-white/25 bg-white/15 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setScope("all")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                      scope === "all"
                        ? "bg-white text-indigo-900 shadow-xs"
                        : "text-white hover:bg-white/10"
                    )}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>ทั้งหมด</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("class")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                      scope === "class"
                        ? "bg-white text-indigo-900 shadow-xs"
                        : "text-white hover:bg-white/10"
                    )}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>เฉพาะชั้น</span>
                  </button>
                </div>

                <Button
                  asChild
                  size="sm"
                  className="bg-amber-400 font-extrabold text-indigo-950 hover:bg-amber-300"
                >
                  <Link href="/ranking">
                    <span>ดูอันดับทั้งหมด</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {scope === "class" && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {classrooms.map((cls) => (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setManualClassId(cls.id)}
                    className={cn(
                      "rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                      cls.id === selectedClassId
                        ? "border-indigo-500 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                    )}
                  >
                    {cls.shortName} ({cls.students.length})
                  </button>
                ))}
              </div>
            )}

            {topFive.length > 0 ? (
              <div className="space-y-2.5">
                {topFive.map((entry) => {
                  const rank = entry.displayRank;
                  const isSelf = currentStudent?.id === entry.studentId;
                  return (
                    <div
                      key={entry.studentId}
                      className={cn(
                        "flex flex-col justify-between gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center",
                        isSelf
                          ? "border-2 border-indigo-400 bg-white shadow-xs"
                          : "border-slate-200/80 bg-white"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold",
                            rank === 1
                              ? "bg-amber-100 text-amber-800 ring-1 ring-amber-300"
                              : rank === 2
                              ? "bg-slate-200 text-slate-700"
                              : rank === 3
                              ? "bg-orange-100 text-orange-800"
                              : "bg-slate-100 text-slate-600"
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
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-base text-white",
                            AVATAR_THEME_META[entry.avatarTheme].gradientClass
                          )}
                        >
                          {getAvatarEmoji(entry.avatarIcon)}
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">
                            น้อง{entry.nickname}
                            <span className="ml-1.5 text-xs font-medium text-slate-500">
                              ({entry.fullName})
                            </span>
                            {isSelf && (
                              <span className="ml-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                คุณ
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {scope === "all"
                              ? `${entry.shortClass} · ในชั้น #${entry.metricClassRank}`
                              : `เลขที่ ${entry.studentNumber} · รวม #${entry.metricOverallRank}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
                          Lv.{entry.level}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
                          {entry.totalScore.toLocaleString("th-TH")} คะแนน
                        </span>
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800">
                          {entry.coins} 🪙
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-8 text-center text-xs font-semibold text-slate-500">
                ยังไม่มีรายชื่อใน{selectedClassroom?.shortName ?? "ชั้นเรียนนี้"}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
