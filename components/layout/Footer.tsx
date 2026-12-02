"use client";

import Link from "next/link";
import { Crown, GraduationCap, Home, LogIn, User } from "lucide-react";
import { useStudentStore } from "@/store/useStudentStore";

export function Footer() {
  const { openLoginModal } = useStudentStore();

  return (
    <footer className="mt-14 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 sm:flex-row sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
            <GraduationCap className="h-4.5 w-4.5" />
          </span>
          <span className="text-base font-extrabold tracking-tight text-slate-900">
            🎓 CS Student Hub
          </span>
        </button>

        <nav className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-600">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Home className="h-3.5 w-3.5" />
            <span>หน้าแรก</span>
          </Link>
          <Link
            href="/games"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <span>🎮 คลังเกม</span>
          </Link>
          <Link
            href="/ranking"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Crown className="h-3.5 w-3.5 text-amber-500" />
            <span>อันดับ Rank</span>
          </Link>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <User className="h-3.5 w-3.5 text-indigo-500" />
            <span>โปรไฟล์</span>
          </Link>
          <button
            type="button"
            onClick={openLoginModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-indigo-700 transition-colors hover:bg-indigo-100 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>เข้าสู่ระบบ</span>
          </button>
        </nav>

        <p className="text-[11px] font-medium text-slate-400">
          © 2026 CS Student Hub
        </p>
      </div>
    </footer>
  );
}
