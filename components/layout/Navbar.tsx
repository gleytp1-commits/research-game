"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coins,
  Crown,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  Trophy,
  User,
  UserCog,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import {
  AVATAR_THEME_META,
  calculateLevelInfo,
  createDefaultProgress,
  getAvatarEmoji,
} from "@/data/student-progress";
import { useStudentStore } from "@/store/useStudentStore";
import { CuteProgress } from "@/components/ui/cute-progress";
import {
  SPRING_BOUNCY,
  SPRING_SNAPPY,
  staggerContainer,
  staggerItem,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "hero", label: "หน้าแรก", href: "/" },
  { id: "games", label: "🎮 คลังเกม", href: "/games" },
  { id: "ranking", label: "อันดับ Rank", href: "/ranking" },
  { id: "profile", label: "โปรไฟล์", href: "/profile" },
] as const;

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentStudent, progressByStudent, openLoginModal, logout } =
    useStudentStore();

  const studentProgress = currentStudent
    ? progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent)
    : null;
  const levelInfo = studentProgress
    ? calculateLevelInfo(studentProgress.xp)
    : null;
  const avatarThemeMeta = studentProgress
    ? AVATAR_THEME_META[studentProgress.avatarTheme]
    : null;

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [activeNav, setActiveNav] = React.useState<string>("hero");
  const [scrolled, setScrolled] = React.useState(false);
  const profileRef = React.useRef<HTMLDivElement>(null);

  const currentNav =
    pathname?.startsWith("/games")
      ? "games"
      : pathname === "/ranking"
      ? "ranking"
      : pathname === "/profile"
      ? "profile"
      : activeNav;

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 18);
  });

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavClick = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileMenuOpen(false);
    setActiveNav(item.id);

    if (item.id === "games") {
      router.push("/games");
      return;
    }

    if (item.id === "ranking") {
      router.push("/ranking");
      return;
    }

    if (item.id === "profile") {
      router.push("/profile");
      return;
    }

    if (item.id === "hero") {
      if (typeof window !== "undefined" && window.location.pathname !== "/") {
        router.push("/");
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
  };

  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35 }}
      className={cn(
        "sticky top-0 z-40 w-full glass-nav transition-shadow duration-300",
        scrolled && "shadow-md shadow-slate-900/[0.04]"
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => {
            setActiveNav("hero");
            if (
              typeof window !== "undefined" &&
              window.location.pathname !== "/"
            ) {
              router.push("/");
            } else {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className="group flex shrink-0 items-center gap-2.5 text-left cursor-pointer focus:outline-none"
        >
          <motion.span
            whileHover={{ rotate: -8, scale: 1.08 }}
            transition={SPRING_BOUNCY}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm"
          >
            <GraduationCap className="h-5 w-5" />
          </motion.span>
          <div className="flex flex-col leading-none">
            <span className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight text-slate-900">
              <span>🎓 CS Student Hub</span>
            </span>
          </div>
        </motion.button>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = currentNav === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => handleNavClick(item)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                  isActive
                    ? "text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl border border-indigo-200/80 bg-indigo-50"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.id === "ranking" && (
                    <Crown className="h-3.5 w-3.5 text-amber-500" />
                  )}
                  {item.id === "profile" && (
                    <User className="h-3.5 w-3.5 text-indigo-600" />
                  )}
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </nav>

        {/* Right Controls: Student Login / Profile Popover + Mobile Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="relative" ref={profileRef}>
            {currentStudent &&
            studentProgress &&
            levelInfo &&
            avatarThemeMeta ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-label="โปรไฟล์นักเรียน"
                className="group relative flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-3 shadow-xs transition-all hover:border-indigo-200 hover:bg-slate-50 cursor-pointer"
              >
                <span
                  className={cn(
                    "relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr text-sm font-bold text-white",
                    avatarThemeMeta.gradientClass,
                    studentProgress.equippedGoldFrame &&
                      "ring-2 ring-amber-400 shadow-xs"
                  )}
                >
                  {getAvatarEmoji(studentProgress.avatarIcon)}
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </span>
                <div className="hidden text-left leading-tight sm:block">
                  <p className="text-xs font-semibold text-slate-800">
                    {studentProgress.nickname}
                  </p>
                  <p className="text-[10px] font-bold text-indigo-600">
                    Lv.{levelInfo.level} • {currentStudent.shortClass} •{" "}
                    {studentProgress.coins} 🪙
                  </p>
                </div>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={openLoginModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 cursor-pointer sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>เข้าสู่ระบบ</span>
              </motion.button>
            )}

            <AnimatePresence>
              {profileOpen &&
                currentStudent &&
                studentProgress &&
                levelInfo &&
                avatarThemeMeta && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2.5 w-76 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
                  >
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                      <div
                        className={cn(
                          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr text-lg font-bold text-white",
                          avatarThemeMeta.gradientClass,
                          studentProgress.equippedGoldFrame &&
                            "ring-2 ring-amber-400"
                        )}
                      >
                        {getAvatarEmoji(studentProgress.avatarIcon)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {currentStudent.fullName}
                        </p>
                        <p className="text-xs font-medium text-indigo-600">
                          Lv.{levelInfo.level} • {studentProgress.titleBadge}
                        </p>
                      </div>
                    </div>

                    <CuteProgress
                      className="mt-3"
                      variant="berry"
                      size="xs"
                      value={levelInfo.currentLevelXp}
                      max={levelInfo.xpForNextLevel}
                      label={`Lv.${levelInfo.level} • ${levelInfo.rankTitle}`}
                      rightLabel={`${levelInfo.currentLevelXp}/${levelInfo.xpForNextLevel} XP`}
                    />

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                        <div className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Trophy className="h-3 w-3 text-emerald-500" />
                          คะแนน
                        </div>
                        <p className="mt-0.5 text-sm font-bold text-slate-900">
                          {studentProgress.totalScore.toLocaleString("th-TH")}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                        <div className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Coins className="h-3 w-3 text-amber-500" />
                          เหรียญ
                        </div>
                        <p className="mt-0.5 text-sm font-bold text-slate-900">
                          {studentProgress.coins} 🪙
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                        <div className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Sparkles className="h-3 w-3 text-indigo-500" />
                          Badge
                        </div>
                        <p className="mt-0.5 text-sm font-bold text-slate-900">
                          {studentProgress.unlockedAchievementIds.length}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <Link
                        href="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 py-2.5 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-95"
                      >
                        <User className="h-3.5 w-3.5" />
                        โปรไฟล์ส่วนตัว & เหรียญรางวัล
                      </Link>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            openLoginModal();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
                        >
                          <UserCog className="h-3.5 w-3.5 text-sky-500" />
                          เปลี่ยนผู้ใช้
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            logout();
                          }}
                          className="flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          ออกจากระบบ
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="เปิดเมนูนำทาง"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </motion.button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-slate-200 bg-white lg:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6">
              <motion.div
                variants={staggerContainer(0.04, 0.04)}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 gap-1.5"
              >
                {NAV_ITEMS.map((item) => {
                  const isActive = currentNav === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      variants={staggerItem}
                      onClick={() => handleNavClick(item)}
                      className={cn(
                        "flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer",
                        isActive
                          ? "border border-indigo-200 bg-indigo-50 text-indigo-700"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      )}
                    >
                      <span>{item.label}</span>
                    </motion.button>
                  );
                })}
              </motion.div>

              <div className="border-t border-slate-100 pt-2">
                {currentStudent && studentProgress && levelInfo ? (
                  <div className="space-y-2 rounded-xl bg-indigo-50/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {currentStudent.fullName}
                        </p>
                        <p className="text-[11px] font-medium text-indigo-600">
                          Lv.{levelInfo.level} • {currentStudent.shortClass} •{" "}
                          {studentProgress.coins} 🪙
                        </p>
                      </div>
                      <Link
                        href="/profile"
                        onClick={() => setMobileMenuOpen(false)}
                        className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                      >
                        โปรไฟล์
                      </Link>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openLoginModal();
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                      >
                        เปลี่ยนผู้ใช้
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          logout();
                        }}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-600 cursor-pointer"
                      >
                        ออก
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openLoginModal();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>เข้าสู่ระบบนักเรียน</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
