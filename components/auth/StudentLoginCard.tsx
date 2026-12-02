"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Crown,
  Delete,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  type StudentPrefix,
  type StudentProfile,
} from "@/data/students";
import {
  AVATAR_ICON_OPTIONS,
  AVATAR_THEME_META,
  getAvatarEmoji,
  type AvatarIconId,
  type AvatarThemeId,
} from "@/data/student-progress";
import { EASE_GAMING, SPRING_SNAPPY } from "@/lib/motion";
import { isValidPin } from "@/lib/pin-hash";
import { useStudentStore } from "@/store/useStudentStore";
import { PinCodeInput } from "@/components/auth/PinCodeInput";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface StudentLoginCardProps {
  onSuccess?: (student: StudentProfile) => void;
  onSkip?: () => void;
  showSkip?: boolean;
  title?: string;
}

const BANNER_STARS = [
  { left: "8%", top: "22%", char: "✦", size: "text-xs", delay: 0, dur: 2.8 },
  {
    left: "18%",
    top: "68%",
    char: "★",
    size: "text-[10px]",
    delay: 0.6,
    dur: 3.2,
  },
  {
    left: "34%",
    top: "18%",
    char: "✦",
    size: "text-[10px]",
    delay: 1.1,
    dur: 2.6,
  },
  { left: "54%", top: "16%", char: "★", size: "text-xs", delay: 0.3, dur: 3.4 },
  {
    left: "71%",
    top: "70%",
    char: "✦",
    size: "text-[11px]",
    delay: 0.9,
    dur: 2.9,
  },
  { left: "82%", top: "24%", char: "★", size: "text-sm", delay: 0.4, dur: 2.5 },
  { left: "91%", top: "58%", char: "✦", size: "text-xs", delay: 1.3, dur: 3.1 },
  {
    left: "63%",
    top: "30%",
    char: "✦",
    size: "text-[10px]",
    delay: 0.8,
    dur: 2.7,
  },
] as const;

const CLASS_TILE_EMOJI: Record<string, string> = {
  m1: "👑",
  m2: "🛡️",
  m3: "🧭",
  p4: "🪄",
  p5: "📚",
  p6: "🔥",
};

const PREFIX_OPTIONS: StudentPrefix[] = [
  "เด็กชาย",
  "เด็กหญิง",
  "นาย",
  "นางสาว",
];

const THEME_IDS: AvatarThemeId[] = ["indigo", "sky", "rose", "emerald"];

export function StudentLoginCard({
  onSuccess,
  onSkip,
  showSkip = false,
  title = "ประตูสู่หอคอยนักผจญภัย",
}: StudentLoginCardProps) {
  const {
    currentStudent,
    classrooms,
    progressByStudent,
    syncStatus,
    checkStudentPinStatus,
    completeLoginWithNewPin,
    verifyPinAndLogin,
    registerStudent,
  } = useStudentStore();

  const [mode, setMode] = React.useState<"login" | "register">("login");
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [selectedClassId, setSelectedClassId] = React.useState<string | null>(
    null
  );
  const [selectedStudent, setSelectedStudent] =
    React.useState<StudentProfile | null>(null);
  const [nameQuery, setNameQuery] = React.useState("");

  // 2-step PIN state (Step 3)
  const [pinMode, setPinMode] = React.useState<"setup" | "verify">("setup");
  const [checkingPin, setCheckingPin] = React.useState(false);
  const [remotePinHash, setRemotePinHash] = React.useState<string | null>(null);
  const [pinValue, setPinValue] = React.useState("");
  const [confirmPinValue, setConfirmPinValue] = React.useState("");
  const [showPinDigits, setShowPinDigits] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [wrongAttempts, setWrongAttempts] = React.useState(0);

  // Registration state
  const [regPrefix, setRegPrefix] = React.useState<StudentPrefix>("เด็กชาย");
  const [regFirstName, setRegFirstName] = React.useState("");
  const [regLastName, setRegLastName] = React.useState("");
  const [regNickname, setRegNickname] = React.useState("");
  const [regClassId, setRegClassId] = React.useState<string>("m1");
  const [regNumber, setRegNumber] = React.useState("");
  const [regAvatarIcon, setRegAvatarIcon] =
    React.useState<AvatarIconId>("sparkles");
  const [regAvatarTheme, setRegAvatarTheme] =
    React.useState<AvatarThemeId>("indigo");
  const [regPin, setRegPin] = React.useState("");
  const [regConfirmPin, setRegConfirmPin] = React.useState("");
  const [showRegPin, setShowRegPin] = React.useState(false);
  const [regError, setRegError] = React.useState<string | null>(null);

  const mergedClassrooms = classrooms;

  const selectedClass = React.useMemo(
    () => mergedClassrooms.find((c) => c.id === selectedClassId) ?? null,
    [mergedClassrooms, selectedClassId]
  );

  const filteredStudents = React.useMemo(() => {
    if (!selectedClass) return [];
    const q = nameQuery.trim().toLowerCase();
    if (!q) return selectedClass.students;
    return selectedClass.students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) || String(s.number).includes(q)
    );
  }, [selectedClass, nameQuery]);

  const handleSelectClass = (classId: string) => {
    setSelectedClassId(classId);
    setSelectedStudent(
      currentStudent?.classId === classId ? currentStudent : null
    );
    setNameQuery("");
    setStep(2);
  };

  const handleBackToClass = () => {
    setStep(1);
    setNameQuery("");
    setPinValue("");
    setConfirmPinValue("");
    setPinError(null);
  };

  const handleBackToStudents = () => {
    setStep(2);
    setPinValue("");
    setConfirmPinValue("");
    setPinError(null);
  };

  const handleProceedToPin = async (studentToLogin?: StudentProfile) => {
    const target = studentToLogin ?? selectedStudent;
    if (!target) return;

    setSelectedStudent(target);
    setCheckingPin(true);
    try {
      const status = await checkStudentPinStatus(target.id);
      setRemotePinHash(status.pinHash);
      setPinMode(status.hasPin ? "verify" : "setup");
      setPinValue("");
      setConfirmPinValue("");
      setPinError(null);
      setWrongAttempts(0);
      setStep(3);
    } finally {
      setCheckingPin(false);
    }
  };

  const handleSetupPinSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedStudent) return;

    if (!isValidPin(pinValue)) {
      setPinError("กรุณาตั้งรหัส 2 ชั้นเป็นตัวเลข 4 หลักให้ครบถ้วน");
      return;
    }
    if (pinValue !== confirmPinValue) {
      setPinError("รหัส 2 ชั้นทั้งสองช่องไม่ตรงกัน กรุณากรอกใหม่อีกครั้ง");
      return;
    }

    const res = completeLoginWithNewPin(selectedStudent, pinValue);
    if (!res.ok) {
      setPinError(res.error ?? "ไม่สามารถบันทึกรหัสได้");
      return;
    }
    setPinError(null);
    onSuccess?.(selectedStudent);
  };

  const handleVerifyPinSubmit = (pinOverride?: string) => {
    if (!selectedStudent) return;
    const candidate = pinOverride ?? pinValue;

    if (!isValidPin(candidate)) {
      setPinError("กรุณากรอกรหัส 2 ชั้นให้ครบทั้ง 4 ตัวเลข");
      return;
    }

    const res = verifyPinAndLogin(selectedStudent, candidate, remotePinHash);
    if (!res.ok) {
      setWrongAttempts((prev) => prev + 1);
      setPinValue("");
      setPinError(
        res.error ?? "รหัส 2 ชั้นไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง"
      );
      return;
    }

    setPinError(null);
    onSuccess?.(selectedStudent);
  };

  const handleKeypadDigit = (digit: string) => {
    if (pinValue.length >= 4) return;
    const next = `${pinValue}${digit}`;
    setPinValue(next);
    if (pinError) setPinError(null);
    if (next.length === 4) {
      handleVerifyPinSubmit(next);
    }
  };

  const handleKeypadBackspace = () => {
    setPinValue((prev) => prev.slice(0, -1));
    if (pinError) setPinError(null);
  };

  const handleKeypadClear = () => {
    setPinValue("");
    setPinError(null);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedFirst = regFirstName.trim();
    const trimmedLast = regLastName.trim();

    if (!trimmedFirst || !trimmedLast) {
      setRegError("กรุณากรอกทั้งชื่อจริงและนามสกุลให้ครบถ้วน");
      return;
    }
    if (!isValidPin(regPin)) {
      setRegError("กรุณาตั้งรหัส 2 ชั้นเป็นตัวเลข 4 หลัก");
      return;
    }
    if (regPin !== regConfirmPin) {
      setRegError("รหัส 2 ชั้นทั้งสองช่องไม่ตรงกัน");
      return;
    }

    const parsedNumber = Number.parseInt(regNumber, 10);
    const created = registerStudent({
      prefix: regPrefix,
      firstName: trimmedFirst,
      lastName: trimmedLast,
      nickname: regNickname.trim() || trimmedFirst,
      classId: regClassId,
      number:
        Number.isFinite(parsedNumber) && parsedNumber > 0
          ? parsedNumber
          : undefined,
      avatarIcon: regAvatarIcon,
      avatarTheme: regAvatarTheme,
      pin: regPin,
    });
    setRegError(null);
    onSuccess?.(created);
  };

  const previewThemeMeta = AVATAR_THEME_META[regAvatarTheme];

  return (
    <div className="w-full overflow-hidden rounded-[28px] border-2 border-amber-200/80 bg-gradient-to-b from-[#FFFDF9] via-white to-[#F6F4FF] shadow-[0_28px_80px_-18px_rgba(76,29,149,0.32)]">
      {/* Fantasy Twilight Crest Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#2E2269] via-[#5B3FD6] to-[#2563EB] px-6 py-5 text-white">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-300/85 to-transparent" />

        {BANNER_STARS.map((star, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            animate={{
              opacity: [0.35, 1, 0.35],
              scale: [0.85, 1.15, 0.85],
            }}
            transition={{
              duration: star.dur,
              delay: star.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ left: star.left, top: star.top }}
            className={cn(
              "pointer-events-none absolute text-amber-200/90 select-none",
              star.size
            )}
          >
            {star.char}
          </motion.span>
        ))}

        <div className="relative z-10 flex items-center gap-3.5 pr-8">
          <motion.div
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-indigo-950 shadow-lg shadow-amber-400/35 ring-2 ring-amber-200/60"
          >
            <Crown className="h-6 w-6" />
          </motion.div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-white drop-shadow-xs sm:text-2xl">
                {title}
              </h2>
              {syncStatus === "connected" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-100">
                  ☁️ ซิงค์ Supabase
                </span>
              ) : syncStatus === "schema-missing" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-100">
                  ☁️ Supabase พร้อมเชื่อมต่อ
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-indigo-100/95">
              {mode === "login"
                ? "🏫 เลือกชั้น → 🙋 เลือกชื่อ → 🔐 ใส่ PIN"
                : "✨ สร้างตัวละครใหม่ของคุณ"}
            </p>
          </div>
        </div>

        {/* Mode Switcher Tabs + Stepper */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex rounded-xl border border-white/20 bg-white/10 p-1 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                mode === "login"
                  ? "bg-amber-300 text-indigo-950 shadow-xs"
                  : "text-indigo-100 hover:bg-white/10"
              )}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>เข้าสู่ระบบ</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                mode === "register"
                  ? "bg-amber-300 text-indigo-950 shadow-xs"
                  : "text-indigo-100 hover:bg-white/10"
              )}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>สมัครสมาชิกใหม่</span>
            </button>
          </div>

          {mode === "login" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (step > 1) handleBackToClass();
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer",
                  step === 1
                    ? "bg-white/20 text-white ring-1 ring-white/40"
                    : "border border-emerald-300/60 bg-emerald-400/20 text-emerald-100 hover:bg-emerald-400/30"
                )}
              >
                <span>{step > 1 ? "✓" : "1."}</span>
                <span>{step > 1 ? "เลือกชั้นแล้ว" : "เลือกระดับชั้น"}</span>
              </button>

              <span className="text-xs text-amber-200/80" aria-hidden="true">
                ✦
              </span>

              <button
                type="button"
                onClick={() => {
                  if (step === 3) handleBackToStudents();
                }}
                disabled={step < 3}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all",
                  step === 2
                    ? "bg-white/20 text-white ring-1 ring-white/40"
                    : step === 3
                    ? "border border-emerald-300/60 bg-emerald-400/20 text-emerald-100 hover:bg-emerald-400/30 cursor-pointer"
                    : "border border-white/15 bg-white/5 text-indigo-100/75"
                )}
              >
                <span>{step === 3 ? "✓" : "2."}</span>
                <span>{step === 3 ? "เลือกชื่อแล้ว" : "เลือกชื่อ"}</span>
              </button>

              <span className="text-xs text-amber-200/80" aria-hidden="true">
                ✦
              </span>

              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all",
                  step === 3
                    ? "bg-amber-300 text-indigo-950 shadow-xs"
                    : "border border-white/15 bg-white/5 text-indigo-100/75"
                )}
              >
                <Lock className="h-3 w-3" />
                <span>3. รหัส 2 ชั้น</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {mode === "register" ? (
            <motion.form
              key="mode-register"
              onSubmit={handleRegisterSubmit}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: EASE_GAMING }}
              className="space-y-4"
            >
              {/* Live Avatar Preview Card */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-amber-50/70 p-3.5">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl shadow-md ring-2",
                      previewThemeMeta.gradientClass,
                      previewThemeMeta.ringClass
                    )}
                  >
                    {getAvatarEmoji(regAvatarIcon)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {regFirstName.trim()
                        ? `${regPrefix} ${regFirstName.trim()} ${regLastName.trim()}`
                        : "ตัวละครนักผจญภัยใหม่"}
                    </p>
                    <p className="text-xs text-slate-500">
                      ชื่อเล่น: {regNickname.trim() || regFirstName.trim() || "—"} •{" "}
                      {classrooms.find((c) => c.id === regClassId)?.shortName ?? "ม.1"}
                    </p>
                  </div>
                </div>
                <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 sm:inline-flex">
                  🎁 รับโบนัสแรกเข้า +25 XP
                </span>
              </div>

              {/* Prefix & Class */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    คำนำหน้าชื่อ
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {PREFIX_OPTIONS.map((prefix) => (
                      <button
                        key={prefix}
                        type="button"
                        onClick={() => setRegPrefix(prefix)}
                        className={cn(
                          "rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer",
                          regPrefix === prefix
                            ? "border-violet-500 bg-violet-50 text-violet-700 shadow-2xs"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {prefix}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label
                      htmlFor="reg-class-select"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      ระดับชั้นเรียน
                    </label>
                    <select
                      id="reg-class-select"
                      value={regClassId}
                      onChange={(e) => setRegClassId(e.target.value)}
                      className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                    >
                      {classrooms.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-number-input"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      เลขที่
                    </label>
                    <input
                      id="reg-number-input"
                      type="number"
                      min={1}
                      max={99}
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="อัตโนมัติ"
                      className="h-9.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                    />
                  </div>
                </div>
              </div>

              {/* Name Fields */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="reg-first-name"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    ชื่อจริง <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="reg-first-name"
                    type="text"
                    value={regFirstName}
                    onChange={(e) => {
                      setRegFirstName(e.target.value);
                      if (regError) setRegError(null);
                    }}
                    placeholder="เช่น ธนา"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-last-name"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    นามสกุล <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="reg-last-name"
                    type="text"
                    value={regLastName}
                    onChange={(e) => {
                      setRegLastName(e.target.value);
                      if (regError) setRegError(null);
                    }}
                    placeholder="เช่น ใจดี"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-nickname"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    ชื่อเล่น (ไม่บังคับ)
                  </label>
                  <input
                    id="reg-nickname"
                    type="text"
                    value={regNickname}
                    onChange={(e) => setRegNickname(e.target.value)}
                    placeholder="เช่น น้องไทม์"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  />
                </div>
              </div>

              {/* Avatar & Gem Picker */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-bold text-slate-700">
                    เลือกสัญลักษณ์อวตาร
                  </p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {AVATAR_ICON_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegAvatarIcon(opt.id)}
                        title={opt.label}
                        className={cn(
                          "flex h-10 items-center justify-center rounded-xl border text-lg transition-all cursor-pointer",
                          regAvatarIcon === opt.id
                            ? "border-2 border-violet-500 bg-violet-50 shadow-xs scale-105"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        )}
                      >
                        {opt.emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-bold text-slate-700">
                    เลือกสีอัญมณีประจำตัว
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {THEME_IDS.map((themeId) => {
                      const meta = AVATAR_THEME_META[themeId];
                      return (
                        <button
                          key={themeId}
                          type="button"
                          onClick={() => setRegAvatarTheme(themeId)}
                          title={meta.label}
                          className={cn(
                            "flex h-10 items-center justify-center rounded-xl border transition-all cursor-pointer",
                            regAvatarTheme === themeId
                              ? "border-2 border-slate-900 bg-slate-50 shadow-xs"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          )}
                        >
                          <span
                            className={cn(
                              "h-5 w-5 rounded-full shadow-inner",
                              meta.swatchClass
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2-Step Registration PIN Setup */}
              <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/60 via-white to-indigo-50/40 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-violet-600" />
                    <p className="text-xs font-bold text-slate-900">
                      ตั้งรหัส 2 ชั้น (ตัวเลข 4 หลัก){" "}
                      <span className="text-rose-500">*</span>
                    </p>
                    {isValidPin(regPin) && regPin === regConfirmPin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <Check className="h-3 w-3" />
                        ตรงกันแล้ว
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRegPin((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:text-violet-700 cursor-pointer"
                  >
                    {showRegPin ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                    <span>{showRegPin ? "ซ่อนตัวเลข" : "แสดงตัวเลข"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-violet-100/90 bg-white p-3.5 text-center shadow-2xs">
                    <p className="text-[11px] font-bold text-slate-700">
                      1. ตั้งรหัส 4 ตัว
                    </p>
                    <PinCodeInput
                      idPrefix="reg-pin"
                      size="sm"
                      value={regPin}
                      onChange={(next) => {
                        setRegPin(next);
                        if (regError) setRegError(null);
                      }}
                      onComplete={() => {
                        document.getElementById("reg-confirm-pin-0")?.focus();
                      }}
                      showDigits={showRegPin}
                      hasError={Boolean(regError && !isValidPin(regPin))}
                    />
                  </div>
                  <div className="space-y-2 rounded-xl border border-violet-100/90 bg-white p-3.5 text-center shadow-2xs">
                    <p className="text-[11px] font-bold text-slate-700">
                      2. ยืนยันรหัส 4 ตัวอีกครั้ง
                    </p>
                    <PinCodeInput
                      idPrefix="reg-confirm-pin"
                      size="sm"
                      value={regConfirmPin}
                      onChange={(next) => {
                        setRegConfirmPin(next);
                        if (regError) setRegError(null);
                      }}
                      showDigits={showRegPin}
                      status={
                        isValidPin(regPin) && regPin === regConfirmPin
                          ? "success"
                          : isValidPin(regConfirmPin) && regPin !== regConfirmPin
                          ? "error"
                          : "idle"
                      }
                      hasError={Boolean(
                        regError && regPin !== regConfirmPin
                      )}
                    />
                  </div>
                </div>
              </div>

              {regError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {regError}
                </p>
              )}

              <div className="flex flex-col-reverse items-center justify-between gap-2.5 border-t border-slate-200/80 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-xs font-semibold text-slate-500 hover:text-violet-700 cursor-pointer"
                >
                  ← มีชื่อในระบบแล้ว? กลับไปเลือกชื่อ
                </button>
                <Button
                  type="submit"
                  size="lg"
                  className="hero-btn-sheen w-full border-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25 hover:brightness-105 sm:w-auto sm:min-w-[215px]"
                >
                  <UserPlus className="h-4 w-4 text-amber-200" />
                  <span>✨ สมัครสมาชิก & เริ่มผจญภัย</span>
                </Button>
              </div>
            </motion.form>
          ) : step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22, ease: EASE_GAMING }}
              className="space-y-4"
            >
              <p className="text-sm font-extrabold text-slate-900">
                👆 แตะเลือกชั้นของคุณ
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {mergedClassrooms.map((classroom) => {
                  const hasStudents = classroom.students.length > 0;
                  const tileEmoji = CLASS_TILE_EMOJI[classroom.id] ?? "🏫";

                  return (
                    <motion.button
                      key={classroom.id}
                      type="button"
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => handleSelectClass(classroom.id)}
                      aria-label={`${classroom.name} ${classroom.students.length} คน`}
                      className={cn(
                        "group relative flex flex-col items-center justify-center gap-1.5 rounded-3xl border-2 px-3 py-5 text-center transition-all cursor-pointer",
                        hasStudents
                          ? "border-amber-300/90 bg-gradient-to-b from-amber-50 via-white to-violet-50 hover:border-violet-400 hover:shadow-lg hover:shadow-violet-500/15"
                          : "border-slate-200 bg-slate-50/80 opacity-80 hover:border-violet-200 hover:bg-white hover:opacity-100"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-16 w-16 items-center justify-center rounded-2xl text-4xl transition-transform group-hover:scale-110",
                          hasStudents
                            ? "bg-gradient-to-br from-violet-100 to-sky-100 shadow-xs"
                            : "bg-slate-200/70 grayscale"
                        )}
                      >
                        {tileEmoji}
                      </span>
                      <span className="text-2xl font-extrabold leading-none text-slate-900">
                        {classroom.shortName}
                      </span>
                      {hasStudents ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                          <Users className="h-3 w-3" />
                          {classroom.students.length}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-500">
                          <Lock className="h-3 w-3" />
                          ว่าง
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          ) : step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.22, ease: EASE_GAMING }}
              className="space-y-4"
            >
              {/* Selected Class Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleBackToClass}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>เปลี่ยนระดับชั้น</span>
                </button>

                {selectedClass && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-violet-50 px-3.5 py-1 text-xs font-bold text-indigo-900">
                    <Crown className="h-3.5 w-3.5 text-amber-500" />
                    <span>
                      {selectedClass.name} • {selectedClass.students.length}{" "}
                      นักผจญภัย
                    </span>
                  </span>
                )}
              </div>

              {selectedClass && selectedClass.students.length > 0 ? (
                <>
                  {/* Quick Name Search */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-400" />
                    <input
                      type="text"
                      value={nameQuery}
                      onChange={(e) => setNameQuery(e.target.value)}
                      placeholder="🔍 ค้นหาชื่อ หรือเลขที่"
                      aria-label="ค้นหารายชื่อนักเรียน"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-violet-400 focus:outline-none focus:ring-4 focus:ring-violet-100"
                    />
                    {nameQuery && (
                      <button
                        type="button"
                        onClick={() => setNameQuery("")}
                        aria-label="ล้างคำค้นหาชื่อ"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Adventurer Character Cards Grid */}
                  {filteredStudents.length > 0 ? (
                    <div className="grid max-h-[300px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                      {filteredStudents.map((student) => {
                        const isPicked = selectedStudent?.id === student.id;
                        const isFemale =
                          student.prefix === "เด็กหญิง" ||
                          student.prefix === "นางสาว";
                        const studentProg = progressByStudent[student.id];
                        const themeGradient = studentProg
                          ? AVATAR_THEME_META[studentProg.avatarTheme]
                              .gradientClass
                          : isFemale
                          ? "from-pink-400 to-rose-500"
                          : "from-sky-400 to-indigo-600";

                        return (
                          <motion.button
                            key={student.id}
                            type="button"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setSelectedStudent(student)}
                            onDoubleClick={() => void handleProceedToPin(student)}
                            className={cn(
                              "flex items-center justify-between gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer",
                              isPicked
                                ? "border-2 border-violet-500 bg-gradient-to-r from-violet-50 via-white to-amber-50/80 ring-2 ring-violet-100 shadow-sm"
                                : "border-slate-200/90 bg-white hover:border-violet-300 hover:bg-violet-50/35"
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={cn(
                                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-xl font-bold text-white shadow-xs ring-2 ring-white",
                                  themeGradient
                                )}
                              >
                                {studentProg
                                  ? getAvatarEmoji(studentProg.avatarIcon)
                                  : student.firstName.charAt(0)}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="truncate text-sm font-bold text-slate-900">
                                    {student.fullName}
                                  </p>
                                  {student.isCustomRegistered && (
                                    <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                                      ใหม่
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
                                  <span>
                                    เลขที่ {student.number} • {student.shortClass}
                                  </span>
                                  {studentProg?.pinHash ? (
                                    <span
                                      title="มีรหัส PIN แล้ว"
                                      className="inline-flex items-center rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700"
                                    >
                                      🔒
                                    </span>
                                  ) : (
                                    <span
                                      title="ตั้งรหัส PIN ครั้งแรก"
                                      className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700"
                                    >
                                      ✨ ใหม่
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {isPicked && (
                              <motion.span
                                initial={{ scale: 0.6 }}
                                animate={{ scale: 1 }}
                                transition={SPRING_SNAPPY}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </motion.span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-white py-8 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        ไม่พบรายชื่อที่ตรงกับ “{nameQuery}”
                      </p>
                      <button
                        type="button"
                        onClick={() => setNameQuery("")}
                        className="mt-2 text-xs font-semibold text-violet-600 hover:underline cursor-pointer"
                      >
                        แสดงรายชื่อทั้งหมดในห้องนี้
                      </button>
                    </div>
                  )}

                  {/* Magical Confirmation Footer */}
                  <div className="flex flex-col gap-3 border-t border-slate-200/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 text-xs">
                      {selectedStudent ? (
                        <p className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                          <span className="truncate">
                            พร้อมออกผจญภัย:{" "}
                            <strong className="text-slate-900">
                              {selectedStudent.fullName}
                            </strong>
                          </span>
                        </p>
                      ) : (
                        <p className="text-slate-500">
                          👆 แตะชื่อของคุณ หรือ{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setRegClassId(selectedClass.id);
                              setMode("register");
                            }}
                            className="font-semibold text-violet-600 hover:underline cursor-pointer"
                          >
                            สมัครสมาชิกใหม่
                          </button>
                        </p>
                      )}
                    </div>

                    <Button
                      type="button"
                      size="lg"
                      disabled={!selectedStudent || checkingPin}
                      onClick={() => void handleProceedToPin()}
                      className="hero-btn-sheen w-full border-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25 hover:brightness-105 sm:w-auto sm:min-w-[205px]"
                    >
                      <KeyRound className="h-4 w-4 text-amber-200" />
                      <span>
                        {checkingPin
                          ? "กำลังตรวจสอบสิทธิ์..."
                          : "ถัดไป: ใส่ PIN 🔐"}
                      </span>
                    </Button>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-violet-100 bg-white px-6 py-10 text-center shadow-2xs">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500">
                    <Lock className="h-5 w-5" />
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    ยังไม่มีรายชื่อนักเรียนในห้องนี้
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    คุณสามารถสมัครสมาชิกใหม่ใน{" "}
                    <strong className="text-violet-700">
                      {selectedClass?.name ?? "ห้องนี้"}
                    </strong>{" "}
                    ได้ทันที หรือกลับไปเลือกห้องที่มีรายชื่อแล้ว
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={handleBackToClass}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>กลับไปเลือกห้องอื่น</span>
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => {
                        if (selectedClass) setRegClassId(selectedClass.id);
                        setMode("register");
                      }}
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>สมัครสมาชิกในห้องนี้</span>
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            (() => {
              const pickedProg = selectedStudent
                ? progressByStudent[selectedStudent.id]
                : undefined;
              const isPickedFemale =
                selectedStudent?.prefix === "เด็กหญิง" ||
                selectedStudent?.prefix === "นางสาว";
              const pickedGradient = pickedProg
                ? AVATAR_THEME_META[pickedProg.avatarTheme].gradientClass
                : isPickedFemale
                ? "from-pink-400 to-rose-500"
                : "from-sky-400 to-indigo-600";

              const setupPinReady = isValidPin(pinValue);
              const setupPinMatched =
                setupPinReady &&
                isValidPin(confirmPinValue) &&
                pinValue === confirmPinValue;
              const setupPinMismatch =
                setupPinReady &&
                isValidPin(confirmPinValue) &&
                pinValue !== confirmPinValue;

              return (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.22, ease: EASE_GAMING }}
                  className="space-y-4"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleBackToStudents}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>เปลี่ยนชื่อนักเรียน</span>
                    </button>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1",
                        pinMode === "setup"
                          ? "border-amber-200 bg-amber-50 text-amber-800 ring-amber-200/80"
                          : "border-indigo-200 bg-indigo-50 text-indigo-800 ring-indigo-200/80"
                      )}
                    >
                      {pinMode === "setup" ? (
                        <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                      ) : (
                        <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                      )}
                      <span>
                        {pinMode === "setup"
                          ? "เข้าสู่ระบบรอบแรก • ตั้งรหัส 2 ชั้น"
                          : "ยืนยันตัวตน 2 ชั้น (4 หลัก)"}
                      </span>
                    </span>
                  </div>

                  {/* Redesigned 2-Column Split Vault Layout */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-stretch">
                    {/* Left Column: Adventurer Identity & Checklist */}
                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/85 via-white to-violet-50/75 p-5 md:col-span-5">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3.5 md:flex-col md:items-start">
                          <div className="relative shrink-0">
                            <div
                              className={cn(
                                "flex h-15 w-15 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl font-extrabold text-white shadow-md ring-4 ring-white",
                                pickedGradient
                              )}
                            >
                              {pickedProg
                                ? getAvatarEmoji(pickedProg.avatarIcon)
                                : selectedStudent?.firstName.charAt(0) ?? "🎒"}
                            </div>
                            <span
                              className={cn(
                                "absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-xl text-white shadow-sm ring-2 ring-white",
                                pinMode === "setup"
                                  ? "bg-gradient-to-br from-amber-400 to-orange-500"
                                  : "bg-gradient-to-br from-indigo-600 to-violet-600"
                              )}
                            >
                              {pinMode === "setup" ? (
                                <ShieldCheck className="h-4 w-4" />
                              ) : (
                                <KeyRound className="h-4 w-4" />
                              )}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-base font-extrabold text-slate-900">
                              {selectedStudent?.fullName}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-indigo-700">
                              {selectedStudent?.className} • เลขที่{" "}
                              {selectedStudent?.number}
                            </p>
                          </div>
                        </div>

                        <div className="border-t border-indigo-100/80 pt-3">
                          <h3 className="text-sm font-extrabold text-slate-900">
                            {pinMode === "setup"
                              ? "🔐 ตั้งรหัส 2 ชั้นครั้งแรก"
                              : "🔑 ปลดล็อกประตูนักผจญภัย"}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {pinMode === "setup"
                              ? "ตั้งรหัสตัวเลข 4 หลักที่จำง่าย เพื่อปกป้องคะแนน เหรียญ และโปรไฟล์ส่วนตัวของคุณ"
                              : "กรอกรหัสตัวเลข 4 หลักที่คุณตั้งไว้เพื่อยืนยันตัวตนก่อนเข้าสู่ระบบ"}
                          </p>
                        </div>
                      </div>

                      {/* Live Checklist / Progress Indicator */}
                      {pinMode === "setup" ? (
                        <div className="space-y-2 rounded-xl border border-indigo-100/90 bg-white/85 p-3">
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                                setupPinReady
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-200 text-slate-500"
                              )}
                            >
                              {setupPinReady ? "✓" : "1"}
                            </span>
                            <span
                              className={
                                setupPinReady
                                  ? "text-emerald-700"
                                  : "text-slate-600"
                              }
                            >
                              กำหนดรหัสผ่าน 4 หลัก
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs font-semibold">
                            <span
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]",
                                setupPinMatched
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-200 text-slate-500"
                              )}
                            >
                              {setupPinMatched ? "✓" : "2"}
                            </span>
                            <span
                              className={
                                setupPinMatched
                                  ? "text-emerald-700"
                                  : "text-slate-600"
                              }
                            >
                              ยืนยันรหัสทั้งสองช่องตรงกัน
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2 rounded-xl border border-indigo-100/90 bg-white/85 p-3">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                            <span>ความคืบหน้า</span>
                            <span className="text-indigo-600">
                              {pinValue.length} / 4 หลัก
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {[0, 1, 2, 3].map((dotIdx) => (
                              <span
                                key={dotIdx}
                                className={cn(
                                  "h-2 flex-1 rounded-full transition-colors",
                                  dotIdx < pinValue.length
                                    ? "bg-indigo-600"
                                    : "bg-slate-200"
                                )}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            พิมพ์ตัวเลขจากแป้นพิมพ์ หรือแตะปุ่มตัวเลขด้านขวา
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Right Column: Passcode Controls */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs md:col-span-7">
                      {pinMode === "setup" ? (
                        <form
                          onSubmit={handleSetupPinSubmit}
                          className="flex h-full flex-col justify-between gap-4"
                        >
                          <div className="space-y-3.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">
                                กรอกรหัส 2 ชั้น (ตัวเลข 0–9)
                              </span>
                              <div className="flex items-center gap-1.5">
                                {(pinValue || confirmPinValue) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPinValue("");
                                      setConfirmPinValue("");
                                      setPinError(null);
                                    }}
                                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                  >
                                    ล้าง
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowPinDigits((prev) => !prev)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 cursor-pointer"
                                >
                                  {showPinDigits ? (
                                    <EyeOff className="h-3.5 w-3.5" />
                                  ) : (
                                    <Eye className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {showPinDigits ? "ซ่อน" : "แสดง"}
                                  </span>
                                </button>
                              </div>
                            </div>

                            {/* Boxed Row 1 */}
                            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                              <div className="mb-2.5 flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700">
                                  1. ตั้งรหัส 4 หลักใหม่
                                </span>
                                {setupPinReady && (
                                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                    ครบ 4 หลัก ✓
                                  </span>
                                )}
                              </div>
                              <PinCodeInput
                                idPrefix="login-setup-pin"
                                size="md"
                                autoFocus
                                value={pinValue}
                                onChange={(next) => {
                                  setPinValue(next);
                                  if (pinError) setPinError(null);
                                }}
                                onComplete={() => {
                                  document
                                    .getElementById("login-setup-confirm-0")
                                    ?.focus();
                                }}
                                showDigits={showPinDigits}
                                hasError={Boolean(pinError && !setupPinReady)}
                              />
                            </div>

                            {/* Boxed Row 2 */}
                            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5">
                              <div className="mb-2.5 flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700">
                                  2. ยืนยันรหัส 4 หลักอีกครั้ง
                                </span>
                                {setupPinMatched ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    ตรงกันแล้ว ✓
                                  </span>
                                ) : setupPinMismatch ? (
                                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                    ยังไม่ตรงกัน
                                  </span>
                                ) : null}
                              </div>
                              <PinCodeInput
                                idPrefix="login-setup-confirm"
                                size="md"
                                value={confirmPinValue}
                                onChange={(next) => {
                                  setConfirmPinValue(next);
                                  if (pinError) setPinError(null);
                                }}
                                showDigits={showPinDigits}
                                status={
                                  setupPinMatched
                                    ? "success"
                                    : setupPinMismatch || pinError
                                    ? "error"
                                    : "idle"
                                }
                              />
                            </div>

                            {pinError && (
                              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700">
                                {pinError}
                              </p>
                            )}
                          </div>

                          <Button
                            type="submit"
                            size="lg"
                            disabled={!setupPinReady || !isValidPin(confirmPinValue)}
                            className="hero-btn-sheen w-full border-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25 hover:brightness-105"
                          >
                            <ShieldCheck className="h-4 w-4 text-amber-200" />
                            <span>✨ บันทึกรหัส 2 ชั้น & เข้าสู่ระบบ</span>
                          </Button>
                        </form>
                      ) : (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleVerifyPinSubmit();
                          }}
                          className="flex h-full flex-col justify-between gap-4"
                        >
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700">
                                รหัส 2 ชั้น (4 หลัก)
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setShowPinDigits((prev) => !prev)
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 cursor-pointer"
                              >
                                {showPinDigits ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {showPinDigits ? "ซ่อนตัวเลข" : "แสดงตัวเลข"}
                                </span>
                              </button>
                            </div>

                            <PinCodeInput
                              idPrefix="login-verify-pin"
                              size="lg"
                              autoFocus
                              value={pinValue}
                              onChange={(next) => {
                                setPinValue(next);
                                if (pinError) setPinError(null);
                              }}
                              showDigits={showPinDigits}
                              hasError={Boolean(pinError)}
                              onComplete={(completed) =>
                                handleVerifyPinSubmit(completed)
                              }
                            />

                            {/* Compact Touch Keypad */}
                            <div className="mx-auto grid max-w-[250px] grid-cols-3 gap-2 pt-1">
                              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                                (d) => (
                                  <button
                                    key={d}
                                    type="button"
                                    onClick={() => handleKeypadDigit(d)}
                                    className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-bold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 active:scale-95 cursor-pointer"
                                  >
                                    {d}
                                  </button>
                                )
                              )}
                              <button
                                type="button"
                                onClick={handleKeypadClear}
                                className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-[11px] font-bold text-slate-600 hover:bg-slate-200/70 active:scale-95 cursor-pointer"
                              >
                                ล้าง
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeypadDigit("0")}
                                className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-bold text-slate-800 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 active:scale-95 cursor-pointer"
                              >
                                0
                              </button>
                              <button
                                type="button"
                                onClick={handleKeypadBackspace}
                                aria-label="ลบตัวเลข"
                                className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70 active:scale-95 cursor-pointer"
                              >
                                <Delete className="h-4 w-4" />
                              </button>
                            </div>

                            {pinError && (
                              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700">
                                {pinError}
                                {wrongAttempts >= 2
                                  ? " (หากลืมรหัส ให้ครูผู้สอนช่วยรีเซ็ตหรือเคลียร์ข้อมูลเบราว์เซอร์ได้)"
                                  : ""}
                              </p>
                            )}
                          </div>

                          <Button
                            type="submit"
                            size="lg"
                            disabled={!isValidPin(pinValue)}
                            className="hero-btn-sheen w-full border-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25 hover:brightness-105"
                          >
                            <KeyRound className="h-4 w-4 text-amber-200" />
                            <span>✨ ยืนยันรหัส 2 ชั้น & เข้าสู่ระบบ</span>
                          </Button>
                        </form>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })()
          )}
        </AnimatePresence>

        {/* Optional Skip Action */}
        {showSkip && onSkip && (
          <div className="mt-4 flex justify-center border-t border-slate-200/70 pt-3">
            <button
              type="button"
              onClick={onSkip}
              className="text-xs font-medium text-slate-400 transition-colors hover:text-violet-600 cursor-pointer"
            >
              ข้ามไปดูหน้าเว็บก่อน (เข้าสู่ระบบภายหลังได้)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
