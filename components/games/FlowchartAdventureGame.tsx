"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  Clock,
  HelpCircle,
  Home,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import {
  FlowchartAdventureCanvas3D,
  type AdventureCameraFocus,
  type CharacterMood,
} from "@/components/games/FlowchartAdventureCanvas3D";
import {
  FLOWCHART_SYMBOLS,
  Mission1SymbolMatching,
} from "@/components/games/adventure/Mission1SymbolMatching";
import { Mission2FlowchartOrdering } from "@/components/games/adventure/Mission2FlowchartOrdering";
import { Mission3FlowchartBuilder } from "@/components/games/adventure/Mission3FlowchartBuilder";
import {
  computeAdventureStars,
  saveAdventureSession,
  type AdventureGameSession,
  type AdventureMissionResult,
} from "@/lib/flowchart-adventure-service";
import { recordLearningSession } from "@/lib/analytics/learning-analytics-client";
import {
  playClick,
  playError,
  playStepPulse,
  playVictory,
} from "@/lib/sound-fx";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

type AdventureScreen =
  | "menu"
  | "briefing"
  | "mission-1"
  | "mission-2"
  | "mission-3"
  | "result";

export function FlowchartAdventureGame() {
  const { currentStudent, recordMazeStageResult } = useStudentStore();

  const [screen, setScreen] = React.useState<AdventureScreen>("menu");
  const [cameraFocus, setCameraFocus] =
    React.useState<AdventureCameraFocus>("menu");
  const [mood, setMood] = React.useState<CharacterMood>("idle");
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [showHowToPlay, setShowHowToPlay] = React.useState(false);
  const [isPaused, setIsPaused] = React.useState(false);
  const [showSolutions, setShowSolutions] = React.useState(false);

  const [missionResults, setMissionResults] = React.useState<
    AdventureMissionResult[]
  >([]);
  const [finalSession, setFinalSession] =
    React.useState<AdventureGameSession | null>(null);
  const sessionStartIsoRef = React.useRef<string>("");
  const sessionStartMsRef = React.useRef<number>(0);

  const playFx = React.useCallback(
    (kind: "click" | "ok" | "err" | "win") => {
      if (!soundEnabled) return;
      if (kind === "click") playClick();
      else if (kind === "ok") playStepPulse(2);
      else if (kind === "err") playError();
      else playVictory();
    },
    [soundEnabled]
  );

  const handleEnterIsland1 = () => {
    playFx("click");
    setCameraFocus("island1-zoom");
    setMood("jump");
    window.setTimeout(() => {
      setScreen("briefing");
      setCameraFocus("briefing");
      setMood("idle");
    }, 620);
  };

  const handleStartMissions = () => {
    playFx("click");
    sessionStartIsoRef.current = new Date().toISOString();
    sessionStartMsRef.current = Date.now();
    setMissionResults([]);
    setFinalSession(null);
    setShowSolutions(false);
    setScreen("mission-1");
    setCameraFocus("mission1");
    setMood("walk");
  };

  const handleMission1Complete = (res: AdventureMissionResult) => {
    setMissionResults([res]);
    setScreen("mission-2");
    setCameraFocus("mission2");
    setMood("walk");
  };

  const handleMission2Complete = (res: AdventureMissionResult) => {
    setMissionResults((prev) => [...prev, res]);
    setScreen("mission-3");
    setCameraFocus("mission3");
    setMood("walk");
  };

  const handleMission3Complete = async (res: AdventureMissionResult) => {
    const allResults = [...missionResults, res];
    setMissionResults(allResults);

    const totalScore = allResults.reduce((s, r) => s + r.score, 0);
    const stars = computeAdventureStars(totalScore);
    const coinsEarned = totalScore >= 90 ? 60 : totalScore >= 70 ? 40 : 25;
    const totalTimeSeconds = Math.max(
      1,
      Math.round((Date.now() - sessionStartMsRef.current) / 1000)
    );

    const session: AdventureGameSession = {
      id: `fa-${Date.now()}`,
      studentId: currentStudent?.id ?? "guest-student",
      studentCode: currentStudent ? `M1-${String(currentStudent.number).padStart(2, "0")}` : "GUEST",
      displayName: currentStudent?.fullName ?? "นักผจญภัยทั่วไป",
      classroom: currentStudent?.shortClass ?? "ม.1",
      lessonId: "island-1-flowchart-symbols",
      startedAt: sessionStartIsoRef.current || new Date().toISOString(),
      completedAt: new Date().toISOString(),
      totalScore,
      stars,
      coinsEarned,
      completionStatus: totalScore >= 50 ? "completed" : "retry-recommended",
      totalTimeSeconds,
      missionResults: allResults,
    };

    setFinalSession(session);
    setScreen("result");
    setCameraFocus("celebrate");
    setMood("celebrate");

    await saveAdventureSession(session);

    if (currentStudent) {
      recordMazeStageResult({
        stageId: 201,
        stageTitle: "Flowchart Adventure: เกาะที่ 1",
        won: totalScore >= 50,
        score: totalScore,
        xpEarned: Math.max(30, totalScore),
        coinsEarned,
        medal: stars === 3 ? "gold" : stars === 2 ? "silver" : "bronze",
      });
      void recordLearningSession({
        studentId: currentStudent.id,
        activityId: "flowchart-adventure",
        activityTitle: "Flowchart Adventure เกาะที่ 1: นักล่าสัญลักษณ์ผังงาน",
        stageCode: "island-1",
        skillId: "algorithm-design",
        score: totalScore,
        maxScore: 100,
        durationSeconds: totalTimeSeconds,
        passed: totalScore >= 50,
        mistakesCount: allResults.reduce((s, r) => s + r.incorrectCount, 0),
        metadata: {
          stars,
          hintsUsed: allResults.reduce((s, r) => s + r.hintsUsed, 0),
        },
      });
    }
  };

  const progressPct =
    screen === "mission-1"
      ? 33
      : screen === "mission-2"
      ? 66
      : screen === "mission-3"
      ? 92
      : screen === "result"
      ? 100
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#EAF6FF]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8">
        {/* Top Game Header HUD */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#FFC83D]/70 bg-white/95 px-5 py-3.5 shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/games"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-[#2463B7] hover:bg-sky-100"
              aria-label="กลับหน้ารวมเกม"
            >
              <Home className="h-5 w-5" />
            </Link>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF914D]">
                3D Cartoon Educational Adventure • ม.1
              </p>
              <h1 className="text-lg font-black text-[#2463B7] sm:text-xl">
                FLOWCHART ADVENTURE: ผจญภัยพิชิตโลกผังงาน
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentStudent && (
              <span className="rounded-2xl bg-[#EAF6FF] px-3 py-1.5 text-xs font-extrabold text-[#2463B7]">
                🧭 {currentStudent.fullName} ({currentStudent.shortClass})
              </span>
            )}
            <Link
              href="/games/flowchart-adventure/teacher"
              className="inline-flex h-10 items-center gap-1.5 rounded-2xl border-2 border-purple-200 bg-purple-50 px-3.5 text-xs font-extrabold text-[#9865D8] hover:bg-purple-100"
            >
              <BarChart3 className="h-4 w-4" /> Dashboard ครู
            </Link>
            {(screen === "mission-1" ||
              screen === "mission-2" ||
              screen === "mission-3") && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsPaused((p) => !p)}
                aria-label="หยุดชั่วคราว"
                className="rounded-2xl"
              >
                {isPaused ? (
                  <Play className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Pause className="h-4 w-4 text-amber-600" />
                )}
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label="เปิด/ปิดเสียง"
              className="rounded-2xl"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#2463B7]" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </Button>
          </div>
        </div>

        {/* Mission Progress Bar */}
        {progressPct > 0 && (
          <div className="mb-4 rounded-2xl border border-sky-200 bg-white px-4 py-2.5 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-extrabold text-[#2463B7]">
              <span>ความคืบหน้าเกาะที่ 1: นักล่าสัญลักษณ์ผังงาน</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#49B9F5] via-[#38B77B] to-[#FFC83D] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Persistent 3D Fantasy World Stage */}
        <div className="relative mb-5 h-[300px] w-full overflow-hidden rounded-[30px] border-4 border-[#FFC83D] shadow-xl sm:h-[360px]">
          <FlowchartAdventureCanvas3D focus={cameraFocus} mood={mood} />

          {/* Floating Island Quick Badges on Main Menu */}
          {screen === "menu" && (
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
              <div className="pointer-events-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleEnterIsland1}
                  className="flex items-center gap-2 rounded-2xl border-2 border-[#FFC83D] bg-[#38B77B] px-4 py-2.5 text-left text-white shadow-lg transition hover:scale-105 cursor-pointer"
                >
                  <span className="text-xl">🏝️</span>
                  <div>
                    <p className="text-[10px] font-bold uppercase opacity-90">
                      เกาะที่ 1 • ปลดล็อกแล้ว
                    </p>
                    <p className="text-sm font-black">รู้จักสัญลักษณ์ผังงาน</p>
                  </div>
                </button>

                <div className="flex items-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-800/75 px-3.5 py-2 text-white backdrop-blur-sm">
                  <Lock className="h-4 w-4 text-[#FFC83D]" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-300">
                      เกาะที่ 2 • ล็อก
                    </p>
                    <p className="text-xs font-extrabold">เงื่อนไขและการทำซ้ำ</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-800/75 px-3.5 py-2 text-white backdrop-blur-sm">
                  <Lock className="h-4 w-4 text-[#FFC83D]" />
                  <div>
                    <p className="text-[10px] font-bold text-slate-300">
                      เกาะที่ 3 • ล็อก
                    </p>
                    <p className="text-xs font-extrabold">สร้างผังงานแก้ปัญหา</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pause Overlay */}
        {isPaused && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-amber-400 bg-amber-50 p-5 shadow-md">
            <div>
              <h2 className="text-lg font-black text-amber-900">
                ⏸️ หยุดเกมชั่วคราว (Paused)
              </h2>
              <p className="text-xs font-bold text-amber-800">
                พักสายตาได้เลย เมื่อพร้อมแล้วกดปุ่มเล่นต่อได้ทันที
              </p>
            </div>
            <Button
              onClick={() => setIsPaused(false)}
              className="rounded-2xl bg-[#38B77B] px-6 font-black text-white hover:bg-emerald-600"
            >
              <Play className="mr-1.5 h-4 w-4" /> เล่นต่อ (Resume)
            </Button>
          </div>
        )}

        {/* SCREEN 1: MAIN MENU PANEL */}
        {screen === "menu" && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border-2 border-[#FFC83D] bg-white p-6 shadow-lg"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#2463B7] sm:text-2xl">
                  🌟 ยินดีต้อนรับสู่โลกแห่งผังงาน (Flowchart World)
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  เลือกเกาะที่ 1 <strong>&ldquo;รู้จักสัญลักษณ์ผังงาน&rdquo;</strong> เพื่อออกตามหาคริสตัลแห่งผังงานพร้อมหุ่นยนต์คู่ใจ Logic Bot!
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  size="lg"
                  onClick={handleEnterIsland1}
                  className="rounded-2xl bg-gradient-to-r from-[#2463B7] to-[#49B9F5] px-7 font-black text-white shadow-lg hover:opacity-95"
                >
                  <Play className="mr-1.5 h-5 w-5" /> เริ่มผจญภัยเกาะที่ 1
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => setShowHowToPlay((v) => !v)}
                  className="rounded-2xl border-2 border-[#FFC83D] bg-amber-50 font-extrabold text-amber-900 hover:bg-amber-100"
                >
                  <HelpCircle className="mr-1.5 h-5 w-5" /> วิธีเล่น
                </Button>
              </div>
            </div>

            {showHowToPlay && (
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-sky-200 bg-[#EAF6FF]/70 p-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                  <p className="text-xs font-black text-[#2463B7]">
                    1. ภารกิจจับคู่ (30 คะแนน)
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    ลากสัญลักษณ์ผังงานทั้ง 5 แบบไปวางให้ตรงกับความหมายที่ถูกต้อง
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                  <p className="text-xs font-black text-[#38B77B]">
                    2. ภารกิจเรียงลำดับ (30 คะแนน)
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    ลากจัดลำดับขั้นตอนการแปรงฟันตั้งแต่เริ่มต้นจนสิ้นสุด
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-3.5 shadow-xs">
                  <p className="text-xs font-black text-[#9865D8]">
                    3. นักออกแบบผังงาน (40 คะแนน)
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    สร้างผังงานขั้นตอนการล้างมือบนกระดาน Canvas และเชื่อมลูกศรให้ครบ
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* SCREEN 2: MISSION BRIEFING */}
        {screen === "briefing" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border-2 border-[#FFC83D] bg-white p-6 shadow-xl"
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-[#49B9F5] to-[#2463B7] text-4xl shadow-md">
                🤖
              </div>
              <div className="flex-1">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                  Logic Bot ผู้ช่วยอัจฉริยะ • เกาะที่ 1: นักล่าสัญลักษณ์ผังงาน
                </span>
                <p className="mt-2 rounded-2xl border border-sky-200 bg-[#EAF6FF] p-4 text-base font-bold text-[#2463B7]">
                  &ldquo;ยินดีต้อนรับนักผจญภัย! วันนี้เราจะออกตามหาคริสตัลแห่งผังงาน โดยต้องเรียนรู้สัญลักษณ์ต่าง ๆ และนำมาเรียงลำดับให้ถูกต้อง พร้อมแล้วหรือยัง?&rdquo;
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <BookOpen className="h-6 w-6 text-[#2463B7]" />
                <div>
                  <p className="text-xs font-bold text-slate-500">เป้าหมายการเรียนรู้</p>
                  <p className="text-sm font-black text-slate-800">รู้จักและสร้างผังงานเบื้องต้น</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <Sparkles className="h-6 w-6 text-[#FF914D]" />
                <div>
                  <p className="text-xs font-bold text-slate-500">จำนวนภารกิจ</p>
                  <p className="text-sm font-black text-slate-800">3 ภารกิจ (100 คะแนนเต็ม)</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
                <Clock className="h-6 w-6 text-[#38B77B]" />
                <div>
                  <p className="text-xs font-bold text-slate-500">ระยะเวลาโดยประมาณ</p>
                  <p className="text-sm font-black text-slate-800">30–40 นาที</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setScreen("menu");
                  setCameraFocus("menu");
                }}
                className="rounded-2xl font-bold"
              >
                ← กลับหน้าเกาะลอยฟ้า
              </Button>
              <Button
                size="lg"
                onClick={handleStartMissions}
                className="rounded-2xl bg-gradient-to-r from-[#38B77B] to-emerald-500 px-8 font-black text-white shadow-lg hover:opacity-95"
              >
                <Play className="mr-1.5 h-5 w-5" /> เริ่มภารกิจเลย!
              </Button>
            </div>
          </motion.div>
        )}

        {/* MISSIONS 1–3 */}
        {!isPaused && screen === "mission-1" && (
          <Mission1SymbolMatching
            onComplete={handleMission1Complete}
            onFeedbackMood={(m) => setMood(m)}
            playFx={playFx}
          />
        )}
        {!isPaused && screen === "mission-2" && (
          <Mission2FlowchartOrdering
            onComplete={handleMission2Complete}
            onFeedbackMood={(m) => setMood(m)}
            playFx={playFx}
          />
        )}
        {!isPaused && screen === "mission-3" && (
          <Mission3FlowchartBuilder
            onComplete={handleMission3Complete}
            onFeedbackMood={(m) => setMood(m)}
            playFx={playFx}
          />
        )}

        {/* SCREEN 9: RESULT SCREEN */}
        {screen === "result" && finalSession && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border-4 border-[#FFC83D] bg-white p-6 shadow-xl"
          >
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-100 text-amber-500 shadow-inner">
                <Trophy className="h-9 w-9" />
              </div>
              <h2 className="text-2xl font-black text-[#2463B7]">
                {finalSession.totalScore >= 50
                  ? "ยอดเยี่ยม! คุณผ่านภารกิจนักล่าสัญลักษณ์ผังงานแล้ว"
                  : "พยายามได้ดีมาก! ลองฝึกใหม่อีกครั้งเพื่อเก็บดาวเพิ่มนะ"}
              </h2>
              <div className="mt-3 flex items-center justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "h-10 w-10",
                      n <= finalSession.stars
                        ? "fill-[#FFC83D] text-[#FFC83D]"
                        : "text-slate-200"
                    )}
                  />
                ))}
              </div>
              <p className="mt-2 text-3xl font-black text-[#38B77B]">
                {finalSession.totalScore} / 100 คะแนน
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500">
                เวลาที่ใช้ {finalSession.totalTimeSeconds} วินาที • เหรียญที่ได้รับ +{finalSession.coinsEarned} 🪙
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
              {finalSession.missionResults.map((m) => (
                <div
                  key={m.missionId}
                  className="rounded-2xl border border-sky-100 bg-[#EAF6FF]/60 p-4"
                >
                  <p className="text-xs font-extrabold text-[#2463B7]">
                    {m.missionTitle}
                  </p>
                  <p className="mt-1 text-xl font-black text-slate-900">
                    {m.score} / {m.maxScore}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-600">
                    ตอบผิด {m.incorrectCount} ครั้ง • คำใบ้ {m.hintsUsed} ครั้ง •{" "}
                    {m.completionTime} วิ
                  </p>
                </div>
              ))}
            </div>

            {/* Wrong items & Advice */}
            {finalSession.missionResults.some((m) => m.wrongItems.length > 0) && (
              <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-xs font-bold text-orange-900">
                <p>📌 จุดที่ควรทบทวนเพิ่มเติม:</p>
                <p className="mt-1 font-semibold">
                  {Array.from(
                    new Set(
                      finalSession.missionResults.flatMap((m) => m.wrongItems)
                    )
                  ).join(", ")}{" "}
                  — แนะนำให้ทบทวนรูปร่างของสัญลักษณ์ผังงานแต่ละประเภทและลำดับลูกศรจากบนลงล่าง
                </p>
              </div>
            )}

            {showSolutions && (
              <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-slate-800 space-y-2">
                <p className="font-black text-[#2463B7]">📖 เฉลยสรุปครบทั้ง 3 ภารกิจ:</p>
                <p>
                  <strong>Mission 1:</strong>{" "}
                  {FLOWCHART_SYMBOLS.map((s) => `${s.name} (${s.meaning})`).join(" | ")}
                </p>
                <p>
                  <strong>Mission 2:</strong> เริ่มต้น → หยิบแปรงสีฟัน → บีบยาสีฟัน → แปรงฟัน → บ้วนปาก → สิ้นสุด
                </p>
                <p>
                  <strong>Mission 3:</strong> เริ่มต้น (วงรี) → เปิดน้ำล้างมือ → ฟอกสบู่ให้ทั่ว → ล้างออกด้วยน้ำสะอาด → เช็ดมือให้แห้ง (Process) → สิ้นสุด (วงรี)
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                onClick={handleStartMissions}
                className="rounded-2xl bg-[#2463B7] px-6 font-black text-white hover:bg-blue-700"
              >
                <RotateCcw className="mr-1.5 h-4 w-4" /> เล่นอีกครั้ง
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowSolutions((v) => !v)}
                className="rounded-2xl border-[#9865D8] text-[#9865D8] font-extrabold"
              >
                📖 ดูเฉลย
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setScreen("menu");
                  setCameraFocus("menu");
                  setMood("idle");
                }}
                className="rounded-2xl font-extrabold"
              >
                🏠 กลับหน้าหลัก
              </Button>
            </div>
          </motion.div>
        )}
      </main>

      <Footer />
    </div>
  );
}
