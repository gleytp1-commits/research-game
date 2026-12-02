"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Crown } from "lucide-react";
import { EASE_GAMING } from "@/lib/motion";
import { StudentLoginCard } from "./StudentLoginCard";

const PAGE_SPARKLES = [
  { left: "10%", top: "18%", char: "✦", delay: 0, dur: 3.6 },
  { left: "22%", top: "74%", char: "★", delay: 0.7, dur: 4.1 },
  { left: "78%", top: "20%", char: "✦", delay: 0.4, dur: 3.4 },
  { left: "88%", top: "68%", char: "★", delay: 1.1, dur: 3.9 },
] as const;

export function StudentLoginPageClient() {
  const router = useRouter();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#E8EDFF] via-[#F4F0FF] to-[#FFFBEB] px-4 py-8">
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 22, -12, 0], y: [0, -14, 10, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-200/60 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -20, 14, 0], y: [0, 18, -12, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -right-24 top-12 h-96 w-96 rounded-full bg-sky-200/60 blur-3xl"
      />

      {PAGE_SPARKLES.map((s, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          animate={{ opacity: [0.35, 0.95, 0.35], y: [0, -6, 0] }}
          transition={{
            duration: s.dur,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ left: s.left, top: s.top }}
          className="pointer-events-none absolute text-base text-violet-400/75 select-none"
        >
          {s.char}
        </motion.span>
      ))}

      <div className="relative z-10 w-full max-w-[760px] space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-4 py-2 text-xs font-bold text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:border-violet-300 hover:text-violet-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>หน้าแรก</span>
          </Link>

          <div className="flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/90 px-3.5 py-1.5 text-sm font-bold text-slate-800 shadow-xs backdrop-blur-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-indigo-950">
              <Crown className="h-4 w-4" />
            </span>
            <span>CS Student Hub</span>
          </div>
        </div>

        {/* Visual Academy Welcome Cover Strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_GAMING }}
          className="relative h-32 w-full overflow-hidden rounded-[26px] border-2 border-white shadow-md sm:h-36"
        >
          <Image
            src="/images/hub/hero-academy.jpg"
            alt="CS Student Hub Academy"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 760px"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-indigo-950/60 via-transparent to-transparent"
          />
          <div className="absolute bottom-3 left-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-indigo-900 shadow-sm backdrop-blur-sm">
            <span>✨</span>
            <span>เลือกชั้น · เลือกชื่อ · ใส่ PIN 4 หลัก</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_GAMING }}
        >
          <StudentLoginCard
            title="ประตูสู่ CS Student Hub"
            onSuccess={() => router.push("/")}
          />
        </motion.div>
      </div>
    </div>
  );
}
