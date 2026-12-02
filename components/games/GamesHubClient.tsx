"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Crown,
  Gamepad2,
  Play,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { BackToTop } from "@/components/ui/BackToTop";
import { Button } from "@/components/ui/button";
import { CuteProgress } from "@/components/ui/cute-progress";
import { GAMES_CATALOG } from "@/data/games-catalog";
import { EASE_GAMING, SPRING_SNAPPY, staggerContainer, staggerItem } from "@/lib/motion";

interface StageProgressEntry {
  stars: number;
  bestScore: number;
}

const EMPTY_PROGRESS: Record<string, Record<number, StageProgressEntry>> = {};
let cachedJsonMap: string | null = null;
let cachedParsedMap: Record<string, Record<number, StageProgressEntry>> =
  EMPTY_PROGRESS;

function subscribeNoop(): () => void {
  return () => {};
}

function getAllGamesProgressSnapshot(): Record<
  string,
  Record<number, StageProgressEntry>
> {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  try {
    const rawParts = GAMES_CATALOG.map(
      (g) => `${g.id}:${window.localStorage.getItem(g.storageKey) ?? ""}`
    ).join("|");
    if (rawParts === cachedJsonMap) return cachedParsedMap;

    const next: Record<string, Record<number, StageProgressEntry>> = {};
    for (const game of GAMES_CATALOG) {
      const raw = window.localStorage.getItem(game.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const best = parsed.reduce(
            (acc: { totalScore: number; stars: number } | null, item: { totalScore?: number; stars?: number }) => {
              const score = item?.totalScore ?? 0;
              if (!acc || score > acc.totalScore) {
                return { totalScore: score, stars: item?.stars ?? 0 };
              }
              return acc;
            },
            null
          );
          if (best) {
            next[game.id] = {
              1: { stars: Math.min(1, best.stars), bestScore: best.totalScore },
              2: { stars: Math.min(1, Math.max(0, best.stars - 1)), bestScore: best.totalScore },
              3: { stars: Math.min(1, Math.max(0, best.stars - 2)), bestScore: best.totalScore },
            };
          }
        } else {
          next[game.id] = parsed as Record<number, StageProgressEntry>;
        }
      }
    }
    cachedJsonMap = rawParts;
    cachedParsedMap = next;
    return next;
  } catch {
    return EMPTY_PROGRESS;
  }
}

function getAllGamesProgressServerSnapshot(): Record<
  string,
  Record<number, StageProgressEntry>
> {
  return EMPTY_PROGRESS;
}

export function GamesHubClient() {
  const progressByGame = React.useSyncExternalStore(
    subscribeNoop,
    getAllGamesProgressSnapshot,
    getAllGamesProgressServerSnapshot
  );

  const summaryStats = React.useMemo(() => {
    let totalStages = 0;
    let clearedStages = 0;
    let totalStars = 0;

    for (const game of GAMES_CATALOG) {
      totalStages += game.totalStages;
      const saved = progressByGame[game.id] ?? {};
      const entries = Object.values(saved);
      clearedStages += entries.length;
      totalStars += entries.reduce((sum, item) => sum + (item.stars ?? 0), 0);
    }

    return { totalStages, clearedStages, totalStars };
  }, [progressByGame]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1 py-6 sm:py-8">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          {/* Illustrated Games Hub Banner */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_GAMING }}
            className="relative overflow-hidden rounded-[32px] border border-indigo-200/80 p-6 text-white shadow-lg sm:p-8"
          >
            <Image
              src="/images/hub/hero-academy.jpg"
              alt="คลังรวมเกม CS Student Hub"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#171242]/92 via-[#2b2373]/78 to-sky-900/45"
            />

            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-extrabold text-amber-200 backdrop-blur-sm">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>CS Game Hub</span>
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  🎮 คลังรวมเกม
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <Sparkles className="h-3.5 w-3.5 text-sky-200" />
                    {GAMES_CATALOG.length} เกมพร้อมเล่น
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <Trophy className="h-3.5 w-3.5 text-emerald-300" />
                    ผ่านแล้ว {summaryStats.clearedStages}/
                    {summaryStats.totalStages} ด่าน
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                    {summaryStats.totalStars} ดาว
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <Button
                  asChild
                  size="md"
                  className="rounded-2xl bg-amber-400 font-extrabold text-indigo-950 hover:bg-amber-300"
                >
                  <Link href="/ranking">
                    <Crown className="h-4 w-4" />
                    <span>ดูอันดับ Rank</span>
                  </Link>
                </Button>
              </div>
            </div>
          </motion.section>

          {/* Card View Grid */}
          <motion.section
            variants={staggerContainer(0.06, 0.04)}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {GAMES_CATALOG.map((game) => {
              const saved = progressByGame[game.id] ?? {};
              const clearedCount = Object.keys(saved).length;
              const earnedStars = Object.values(saved).reduce(
                (sum, item) => sum + (item.stars ?? 0),
                0
              );
              const maxStars = game.totalStages * 3;

              return (
                <motion.article
                  key={game.id}
                  variants={staggerItem}
                  whileHover={{ y: -6, transition: SPRING_SNAPPY }}
                  className="group flex flex-col overflow-hidden rounded-[28px] border border-slate-200/90 bg-white shadow-sm transition-shadow hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/12"
                >
                  {/* Visual Cover Image */}
                  <Link
                    href={game.href}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100"
                  >
                    <Image
                      src={game.image}
                      alt={game.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/60 to-transparent"
                    />

                    {/* Top Floating Badges */}
                    <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-[11px] font-extrabold text-indigo-900 shadow-sm backdrop-blur-sm">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span>{game.engineBadge}</span>
                    </span>

                    <span className="absolute right-3.5 top-3.5 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-indigo-950 shadow-sm">
                      {game.totalStages} ด่าน
                    </span>

                    {/* Bottom Floating Stars Pill */}
                    <div className="absolute bottom-3 left-3.5 flex items-center gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/95 text-2xl shadow-md">
                        {game.emoji}
                      </span>
                      <span className="rounded-full bg-slate-900/75 px-2.5 py-1 text-xs font-extrabold text-amber-300 backdrop-blur-sm">
                        ⭐ {earnedStars}/{maxStars}
                      </span>
                    </div>
                  </Link>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700">
                            ระดับ{game.difficulty}
                          </span>
                        </div>
                        <h2 className="mt-2 text-lg font-extrabold leading-snug text-slate-900 group-hover:text-indigo-700">
                          {game.title}
                        </h2>
                      </div>

                      {/* Compact Visual Concept Tags */}
                      <div className="flex flex-wrap gap-1.5">
                        {game.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Cute Stage Progress Bar */}
                      <CuteProgress
                        variant="berry"
                        size="sm"
                        mascot="🤖"
                        value={clearedCount}
                        max={game.totalStages}
                        label={`ผ่านแล้ว ${clearedCount}/${game.totalStages} ด่าน`}
                        showPercent
                        ariaLabel={`ความคืบหน้าเกม ${game.shortTitle}`}
                      />
                    </div>

                    <Button
                      asChild
                      variant="primary"
                      size="lg"
                      className="w-full rounded-2xl font-extrabold"
                    >
                      <Link href={game.href}>
                        <Play className="h-4 w-4" />
                        <span>เข้าเล่นเกมเลย</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </Button>
                  </div>
                </motion.article>
              );
            })}

            {/* Clean Upcoming Map Card Slot */}
            <motion.div
              variants={staggerItem}
              className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-slate-200 bg-white/75 p-6 text-center"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 text-3xl">
                🗺️
              </span>
              <p className="text-base font-extrabold text-slate-700">
                แผนที่ใหม่เร็ว ๆ นี้
              </p>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                Coming Soon
              </span>
            </motion.div>
          </motion.section>
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}
