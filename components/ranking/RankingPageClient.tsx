"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Crown, Sparkles, User, Users } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { BackToTop } from "@/components/ui/BackToTop";
import { Button } from "@/components/ui/button";
import { EASE_GAMING } from "@/lib/motion";
import { useStudentStore } from "@/store/useStudentStore";

export function RankingPageClient() {
  const { currentStudent, classrooms, leaderboard, openLoginModal } =
    useStudentStore();

  const activeRoomsCount = React.useMemo(
    () => classrooms.filter((c) => c.students.length > 0).length,
    [classrooms]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1 py-6 sm:py-8">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
          {/* Illustrated Champions Arena Banner */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_GAMING }}
            className="relative overflow-hidden rounded-[32px] border border-indigo-200/80 p-6 text-white shadow-lg sm:p-8"
          >
            <Image
              src="/images/hub/ranking-banner.jpg"
              alt="ภาพประกอบสนามจัดอันดับนักเรียน"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#130f38]/92 via-[#241d66]/78 to-sky-900/45"
            />

            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-extrabold text-amber-200 backdrop-blur-sm">
                  <Crown className="h-3.5 w-3.5" />
                  <span>Ranking Arena</span>
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  🏆 อันดับ Rank นักเรียน
                </h1>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <Users className="h-3.5 w-3.5 text-sky-200" />
                    {leaderboard.length} คน
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                    <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                    {activeRoomsCount} / {classrooms.length} ชั้นเรียน
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                {currentStudent ? (
                  <Button
                    asChild
                    size="md"
                    className="rounded-2xl bg-white font-extrabold text-indigo-900 hover:bg-indigo-50"
                  >
                    <Link href="/profile">
                      <User className="h-4 w-4" />
                      <span>โปรไฟล์ของฉัน</span>
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="md"
                    onClick={openLoginModal}
                    className="rounded-2xl bg-amber-400 font-extrabold text-indigo-950 hover:bg-amber-300"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>เข้าสู่ระบบ</span>
                  </Button>
                )}
              </div>
            </div>
          </motion.section>

          <RankingBoard />
        </div>
      </main>

      <Footer />
      <BackToTop />
    </div>
  );
}
