"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Home,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FlowchartMissionCanvas3D } from "@/components/games/FlowchartMissionCanvas3D";
import { Button } from "@/components/ui/button";
import { FLOWCHART_MISSION_LEVELS } from "@/data/flowchart-mission-levels";
import {
  NODE_KIND_META,
  runFlowchartMission,
  type FlowchartMissionRunResult,
  type FlowchartTraceFrame,
} from "@/lib/flowchart-mission-engine";
import { recordLearningSession } from "@/lib/analytics/learning-analytics-client";
import {
  playClick,
  playError,
  playStepPulse,
  playVictory,
} from "@/lib/sound-fx";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "cs-student-hub-flowchart-mission-v1";

interface SavedMissionRecord {
  stars: number;
  bestScore: number;
}

const EMPTY_SAVED: Record<number, SavedMissionRecord> = {};
let cachedRaw: string | null = null;
let cachedParsed: Record<number, SavedMissionRecord> = EMPTY_SAVED;
const listeners = new Set<() => void>();

function subscribeSaved(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
function getSavedSnapshot(): Record<number, SavedMissionRecord> {
  if (typeof window === "undefined") return EMPTY_SAVED;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = raw
      ? (JSON.parse(raw) as Record<number, SavedMissionRecord>)
      : EMPTY_SAVED;
    return cachedParsed;
  } catch {
    return EMPTY_SAVED;
  }
}
function getServerSnapshot(): Record<number, SavedMissionRecord> {
  return EMPTY_SAVED;
}
function saveStageRecord(stageId: number, stars: number, score: number) {
  if (typeof window === "undefined") return;
  try {
    const current = getSavedSnapshot();
    const prev = current[stageId];
    const next = {
      ...current,
      [stageId]: {
        stars: Math.max(prev?.stars ?? 0, stars),
        bestScore: Math.max(prev?.bestScore ?? 0, score),
      },
    };
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
    listeners.forEach((fn) => fn());
  } catch {
    // Ignore storage errors
  }
}

export function FlowchartMissionGame() {
  const { currentStudent, recordMazeStageResult } = useStudentStore();
  const savedStages = React.useSyncExternalStore(
    subscribeSaved,
    getSavedSnapshot,
    getServerSnapshot
  );

  const [stageIdx, setStageIdx] = React.useState(0);
  const level = FLOWCHART_MISSION_LEVELS[stageIdx] ?? FLOWCHART_MISSION_LEVELS[0];

  const [placements, setPlacements] = React.useState<Record<string, string>>(
    () => ({ ...level.starterPlacements })
  );
  const [selectedSlotId, setSelectedSlotId] = React.useState<string | null>(
    () => level.slots.find((s) => !s.lockedBlockId)?.id ?? null
  );
  const [attempts, setAttempts] = React.useState(0);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  const [showHint, setShowHint] = React.useState(false);
  const [soundEnabled, setSoundEnabled] = React.useState(true);

  const [runResult, setRunResult] =
    React.useState<FlowchartMissionRunResult | null>(null);
  const [activeCaseIdx, setActiveCaseIdx] = React.useState(0);
  const [frameIdx, setFrameIdx] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const stageStartedRef = React.useRef<number>(0);

  React.useEffect(() => {
    stageStartedRef.current = Date.now();
  }, [stageIdx]);

  const selectStage = (idx: number) => {
    const target = FLOWCHART_MISSION_LEVELS[idx];
    if (!target) return;
    if (soundEnabled) playClick();
    setStageIdx(idx);
    setPlacements({ ...target.starterPlacements });
    setSelectedSlotId(
      target.slots.find((s) => !s.lockedBlockId)?.id ?? null
    );
    setAttempts(0);
    setHintsUsed(0);
    setShowHint(false);
    setRunResult(null);
    setActiveCaseIdx(0);
    setFrameIdx(0);
    setIsPlaying(false);
  };

  const activeCase = runResult?.caseResults[activeCaseIdx] ?? null;
  const activeFrame: FlowchartTraceFrame | null =
    activeCase?.frames[frameIdx] ?? null;

  // Step-by-step playback animation
  React.useEffect(() => {
    if (!isPlaying || !runResult) return;

    const timer = window.setTimeout(() => {
      const curCase = runResult.caseResults[activeCaseIdx];
      if (!curCase) {
        setIsPlaying(false);
        return;
      }
      if (frameIdx + 1 < curCase.frames.length) {
        setFrameIdx((prev) => prev + 1);
        if (soundEnabled) playStepPulse(frameIdx);
      } else if (activeCaseIdx + 1 < runResult.caseResults.length) {
        setActiveCaseIdx((prev) => prev + 1);
        setFrameIdx(0);
        if (soundEnabled) playStepPulse(0);
      } else {
        setIsPlaying(false);
        if (runResult.allPassed) {
          if (soundEnabled) playVictory();
        } else if (soundEnabled) {
          playError();
        }
      }
    }, 520);

    return () => window.clearTimeout(timer);
  }, [isPlaying, runResult, activeCaseIdx, frameIdx, soundEnabled]);

  const handleAssignBlock = (blockId: string) => {
    if (!selectedSlotId) return;
    const slot = level.slots.find((s) => s.id === selectedSlotId);
    if (!slot || slot.lockedBlockId) return;

    if (soundEnabled) playClick();
    setPlacements((prev) => ({ ...prev, [selectedSlotId]: blockId }));
    setRunResult(null);
    setIsPlaying(false);

    // Auto-advance selection to next empty editable slot
    const editableSlots = level.slots.filter((s) => !s.lockedBlockId);
    const curPos = editableSlots.findIndex((s) => s.id === selectedSlotId);
    const nextEmpty = editableSlots.find(
      (s, i) => i > curPos && !placements[s.id]
    );
    if (nextEmpty) setSelectedSlotId(nextEmpty.id);
  };

  const handleClearSlot = (slotId: string) => {
    if (soundEnabled) playClick();
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
    setSelectedSlotId(slotId);
    setRunResult(null);
    setIsPlaying(false);
  };

  const handleRunSimulation = () => {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const result = runFlowchartMission(
      level,
      placements,
      nextAttempts,
      hintsUsed
    );
    setRunResult(result);
    setActiveCaseIdx(0);
    setFrameIdx(0);
    setIsPlaying(true);

    if (result.allPassed) {
      saveStageRecord(level.id, result.ratingStars, result.score);
      if (currentStudent) {
        recordMazeStageResult({
          stageId: 100 + level.id,
          stageTitle: `Flowchart Mission ด่าน ${level.id}: ${level.title}`,
          won: true,
          score: result.score,
          xpEarned: result.xpEarned,
          coinsEarned: result.coinsEarned,
          medal: result.medal,
        });
        void recordLearningSession({
          studentId: currentStudent.id,
          activityId: "flowchart-mission",
          activityTitle: `Flowchart Mission ด่าน ${level.id}: ${level.title}`,
          stageCode: `mission-${level.id}`,
          skillId: level.skillId,
          score: result.score,
          maxScore: 100,
          durationSeconds: Math.max(
            1,
            Math.round((Date.now() - stageStartedRef.current) / 1000)
          ),
          passed: true,
          mistakesCount: Math.max(0, nextAttempts - 1),
          metadata: {
            passedTests: result.passedCount,
            totalTests: result.totalTests,
            hintsUsed,
          },
        });
      }
    }
  };

  const handleReset = () => {
    if (soundEnabled) playClick();
    setPlacements({ ...level.starterPlacements });
    setSelectedSlotId(
      level.slots.find((s) => !s.lockedBlockId)?.id ?? null
    );
    setRunResult(null);
    setIsPlaying(false);
    setFrameIdx(0);
    setActiveCaseIdx(0);
  };

  const handleLoadSolution = () => {
    if (soundEnabled) playClick();
    setHintsUsed((h) => h + 1);
    setPlacements({ ...level.solutionPlacements });
    setRunResult(null);
    setIsPlaying(false);
  };

  const completedCount = Object.keys(savedStages).length;
  const totalStarsEarned = Object.values(savedStages).reduce(
    (sum, r) => sum + r.stars,
    0
  );

  const blockMap = React.useMemo(
    () => new Map(level.palette.map((b) => [b.id, b])),
    [level]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[radial-gradient(circle_at_top_left,#eff6ff_0%,#f8fafc_55%,#f5f3ff_100%)]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-100 bg-white/90 px-5 py-4 shadow-sm backdrop-blur">
          <div className="flex items-center gap-3">
            <Link
              href="/games"
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
              aria-label="กลับหน้ารวมเกม"
            >
              <Home className="h-5 w-5" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700">
                  แผนที่ 3 • ระดับท้าทาย
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700">
                  {level.conceptTag}
                </span>
              </div>
              <h1 className="mt-0.5 text-lg font-black text-slate-900 sm:text-xl">
                Flowchart Mission – ภารกิจนักออกแบบผังงาน (3D)
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-700">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>
                ผ่าน {completedCount}/10 ด่าน • ⭐ {totalStarsEarned}/30
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
              aria-label="เปิด/ปิดเสียง"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-indigo-600" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* 10-Stage Selector */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {FLOWCHART_MISSION_LEVELS.map((lv, idx) => {
            const rec = savedStages[lv.id];
            const isCurrent = idx === stageIdx;
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => selectStage(idx)}
                className={cn(
                  "flex shrink-0 flex-col items-center rounded-2xl border-2 px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer",
                  isCurrent
                    ? "border-indigo-500 bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                    : rec
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                )}
              >
                <span>ด่าน {lv.id}</span>
                <span className="mt-0.5 text-[10px] opacity-90">
                  {rec ? "⭐".repeat(rec.stars) : lv.difficulty}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: 3D Holographic Stage + Mission Brief + Test Cases */}
          <div className="space-y-4 lg:col-span-7">
            {/* Mission Scenario Card */}
            <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black text-slate-900 sm:text-lg">
                  ด่าน {level.id}: {level.title}
                </h2>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-extrabold",
                    level.difficulty === "เริ่มต้น"
                      ? "bg-emerald-100 text-emerald-700"
                      : level.difficulty === "ปานกลาง"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-rose-100 text-rose-700"
                  )}
                >
                  {level.difficulty}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium leading-relaxed text-slate-700">
                {level.scenario}
              </p>

              {/* Analysis Pills */}
              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {level.analysisPoints.map((pt, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-700 border border-slate-100"
                  >
                    {pt}
                  </div>
                ))}
              </div>
            </div>

            {/* 3D Three.js Canvas */}
            <FlowchartMissionCanvas3D
              level={level}
              placements={placements}
              activeFrame={activeFrame}
              selectedSlotId={selectedSlotId}
            />

            {/* Test Cases Live Monitor */}
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  🧪 กรณีทดสอบระบบ (Test Cases)
                </h3>
                {runResult && (
                  <span
                    className={cn(
                      "rounded-full px-3 py-0.5 text-xs font-extrabold",
                      runResult.allPassed
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700"
                    )}
                  >
                    ผ่าน {runResult.passedCount}/{runResult.totalTests}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {level.testCases.map((tc, i) => {
                  const res = runResult?.caseResults[i];
                  const isActive = runResult && i === activeCaseIdx;
                  return (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => {
                        if (!runResult) return;
                        setActiveCaseIdx(i);
                        setFrameIdx(
                          Math.max(0, (res?.frames.length ?? 1) - 1)
                        );
                        setIsPlaying(false);
                      }}
                      className={cn(
                        "flex flex-col items-start rounded-2xl border-2 p-3 text-left transition-all cursor-pointer",
                        isActive
                          ? "border-indigo-500 bg-indigo-50/70"
                          : res?.passed
                          ? "border-emerald-200 bg-emerald-50/60"
                          : res && !res.passed
                          ? "border-rose-200 bg-rose-50/60"
                          : "border-slate-100 bg-slate-50"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-slate-800">
                          {tc.label}
                        </span>
                        {res ? (
                          res.passed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-rose-500" />
                          )
                        ) : null}
                      </div>
                      <span className="mt-1 text-[11px] font-semibold text-slate-500">
                        คาดหวัง: {tc.expectedOutput}
                      </span>
                      {res?.actualOutput && (
                        <span
                          className={cn(
                            "mt-0.5 text-[11px] font-bold",
                            res.passed ? "text-emerald-700" : "text-rose-600"
                          )}
                        >
                          ได้จริง: {res.actualOutput}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Result Banner */}
              {runResult && !isPlaying && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5",
                    runResult.allPassed
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-900"
                  )}
                >
                  <div>
                    <p className="text-sm font-black">
                      {runResult.summaryMessage}
                    </p>
                    {runResult.allPassed && (
                      <p className="mt-0.5 text-xs font-bold text-emerald-700">
                        ⭐ {runResult.ratingStars}/3 ดาว • +{runResult.xpEarned}{" "}
                        XP • +{runResult.coinsEarned} เหรียญ
                      </p>
                    )}
                  </div>
                  {runResult.allPassed &&
                    stageIdx + 1 < FLOWCHART_MISSION_LEVELS.length && (
                      <Button
                        size="sm"
                        onClick={() => selectStage(stageIdx + 1)}
                        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold"
                      >
                        ด่านถัดไป
                        <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    )}
                </motion.div>
              )}
            </div>
          </div>

          {/* RIGHT: Interactive Flowchart Blueprint Designer + Block Palette */}
          <div className="space-y-4 lg:col-span-5">
            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 rounded-3xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <Button
                onClick={isPlaying ? () => setIsPlaying(false) : handleRunSimulation}
                className={cn(
                  "flex-1 rounded-2xl font-extrabold text-white shadow-md",
                  isPlaying
                    ? "bg-rose-500 hover:bg-rose-600"
                    : "bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-700 hover:to-sky-600"
                )}
              >
                {isPlaying ? (
                  <>
                    <Square className="mr-1.5 h-4 w-4" /> หยุดจำลอง
                  </>
                ) : (
                  <>
                    <Play className="mr-1.5 h-4 w-4" /> ▶ Run ทดสอบผังงาน
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleReset}
                title="รีเซ็ตผังงาน"
                className="rounded-2xl"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowHint((v) => !v);
                  if (!showHint) setHintsUsed((h) => h + 1);
                }}
                className="rounded-2xl font-bold text-amber-700 border-amber-200 bg-amber-50 hover:bg-amber-100"
              >
                <Lightbulb className="mr-1 h-4 w-4" /> คำใบ้
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadSolution}
                className="rounded-2xl font-bold text-indigo-700 border-indigo-200 hover:bg-indigo-50"
              >
                <Sparkles className="mr-1 h-3.5 w-3.5" /> เฉลย
              </Button>
            </div>

            {showHint && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
                💡 {level.hint}
              </div>
            )}

            {/* Flowchart Blueprint Slots */}
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                📐 โครงสร้างผังงาน (คลิกเลือกช่องแล้วแตะบล็อกด้านล่าง)
              </h3>
              <div className="space-y-2">
                {level.slots.map((slot, index) => {
                  const placedId = slot.lockedBlockId ?? placements[slot.id];
                  const placedBlock = placedId ? blockMap.get(placedId) : null;
                  const meta = NODE_KIND_META[slot.expectedKind];
                  const isLocked = Boolean(slot.lockedBlockId);
                  const isSelected = selectedSlotId === slot.id;
                  const isActiveNode = activeFrame?.slotId === slot.id;
                  const isErrorNode =
                    isActiveNode && activeFrame?.status === "error";

                  return (
                    <div
                      key={slot.id}
                      onClick={() => {
                        if (!isLocked) setSelectedSlotId(slot.id);
                      }}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 transition-all",
                        isLocked
                          ? "border-slate-100 bg-slate-50 opacity-85"
                          : "cursor-pointer",
                        isErrorNode
                          ? "border-rose-500 bg-rose-50 ring-2 ring-rose-300"
                          : isActiveNode
                          ? "border-sky-500 bg-sky-50 ring-2 ring-sky-200"
                          : isSelected
                          ? "border-indigo-500 bg-indigo-50/70 shadow-sm"
                          : "border-slate-200 hover:border-indigo-300"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black",
                            meta.badgeClass
                          )}
                        >
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-500">
                            {slot.slotLabel} •{" "}
                            <span className="text-slate-700">
                              {meta.emoji} {meta.label}
                            </span>
                          </p>
                          <p
                            className={cn(
                              "truncate text-xs font-extrabold",
                              placedBlock ? "text-slate-900" : "text-slate-400 italic"
                            )}
                          >
                            {placedBlock
                              ? placedBlock.label
                              : "— แตะเพื่อวางสัญลักษณ์ —"}
                          </p>
                        </div>
                      </div>

                      {!isLocked && placedBlock && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearSlot(slot.id);
                          }}
                          className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          aria-label="ลบคำสั่ง"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Block Palette */}
            <div className="rounded-3xl border border-indigo-100 bg-white p-4 shadow-sm">
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                🧩 กล่องสัญลักษณ์ผังงาน (เลือกใส่ช่องที่กำลังเลือก)
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {level.palette
                  .filter(
                    (b) =>
                      !level.slots.some((s) => s.lockedBlockId === b.id)
                  )
                  .map((block) => {
                    const meta = NODE_KIND_META[block.nodeKind];
                    const isUsed = Object.values(placements).includes(block.id);
                    return (
                      <button
                        key={block.id}
                        type="button"
                        onClick={() => handleAssignBlock(block.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all cursor-pointer",
                          isUsed
                            ? "border-indigo-200 bg-indigo-50/50 text-indigo-900"
                            : "border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/30"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs",
                            meta.badgeClass
                          )}
                        >
                          {meta.emoji}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold">
                            {block.label}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            {meta.shapeName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
