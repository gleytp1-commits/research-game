"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  FastForward,
  GitBranch,
  Home,
  Lightbulb,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Sparkles,
  Square,
  StepForward,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LogicMazeCanvas3D } from "@/components/games/LogicMazeCanvas3D";
import { Button } from "@/components/ui/button";
import { LOGIC_MAZE_LEVELS } from "@/data/logic-maze-levels";
import { recordLearningSession } from "@/lib/analytics/learning-analytics-client";
import {
  ACTION_META,
  CONDITION_META,
  countCommandBlocks,
  parseLevelGrid,
  runMazeProgram,
  type MazeActionType,
  type MazeCommandBlock,
  type MazeConditionType,
  type MazeExecutionFrame,
  type MazeRunResult,
} from "@/lib/logic-maze-engine";
import { SPRING_SNAPPY } from "@/lib/motion";
import {
  playClick,
  playError,
  playStepPulse,
  playVictory,
} from "@/lib/sound-fx";
import { useStudentStore } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

const PROGRESS_STORAGE_KEY = "cs-student-hub-logic-maze-v1";
const EMPTY_SAVED_STAGES: Record<number, StageSavedRecord> = {};

let cachedStagesRaw: string | null = null;
let cachedStagesParsed: Record<number, StageSavedRecord> = EMPTY_SAVED_STAGES;
const stageListeners = new Set<() => void>();

function subscribeSavedStages(callback: () => void): () => void {
  stageListeners.add(callback);
  return () => {
    stageListeners.delete(callback);
  };
}

function getSavedStagesSnapshot(): Record<number, StageSavedRecord> {
  if (typeof window === "undefined") return EMPTY_SAVED_STAGES;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw === cachedStagesRaw) return cachedStagesParsed;
    cachedStagesRaw = raw;
    cachedStagesParsed = raw
      ? (JSON.parse(raw) as Record<number, StageSavedRecord>)
      : EMPTY_SAVED_STAGES;
    return cachedStagesParsed;
  } catch {
    return EMPTY_SAVED_STAGES;
  }
}

function getSavedStagesServerSnapshot(): Record<number, StageSavedRecord> {
  return EMPTY_SAVED_STAGES;
}

function writeSavedStageRecord(
  stageId: number,
  record: StageSavedRecord
): void {
  if (typeof window === "undefined") return;
  try {
    const current = getSavedStagesSnapshot();
    const existing = current[stageId];
    const next: Record<number, StageSavedRecord> = {
      ...current,
      [stageId]: {
        stars: Math.max(existing?.stars ?? 0, record.stars),
        bestScore: Math.max(existing?.bestScore ?? 0, record.bestScore),
      },
    };
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, serialized);
    cachedStagesRaw = serialized;
    cachedStagesParsed = next;
    stageListeners.forEach((fn) => fn());
  } catch {
    // Ignore storage errors
  }
}

type InsertTarget =
  | { kind: "root" }
  | { kind: "repeat"; blockId: string }
  | { kind: "decision-yes"; blockId: string }
  | { kind: "decision-no"; blockId: string };

interface StageSavedRecord {
  stars: number;
  bestScore: number;
}

const CONDITION_KEYS: MazeConditionType[] = [
  "wall-ahead",
  "path-ahead",
  "path-right",
  "path-left",
  "star-ahead",
  "hazard-ahead",
];

let uidSeq = 1;
function createUid(prefix: string): string {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
}

function cloneBlocksWithFreshIds(blocks: MazeCommandBlock[]): MazeCommandBlock[] {
  return blocks.map((b) => {
    if (b.type === "action") {
      return { ...b, id: createUid("act") };
    }
    if (b.type === "decision") {
      return {
        ...b,
        id: createUid("dec"),
        yesBranch: cloneBlocksWithFreshIds(b.yesBranch),
        noBranch: cloneBlocksWithFreshIds(b.noBranch),
      };
    }
    return {
      ...b,
      id: createUid("rep"),
      body: cloneBlocksWithFreshIds(b.body),
    };
  });
}

function insertBlockAtTarget(
  blocks: MazeCommandBlock[],
  target: InsertTarget,
  newBlock: MazeCommandBlock
): MazeCommandBlock[] {
  if (target.kind === "root") {
    return [...blocks, newBlock];
  }
  return blocks.map((block) => {
    if (block.type === "repeat") {
      if (target.kind === "repeat" && block.id === target.blockId) {
        return { ...block, body: [...block.body, newBlock] };
      }
      return {
        ...block,
        body: insertBlockAtTarget(block.body, target, newBlock),
      };
    }
    if (block.type === "decision") {
      if (target.kind === "decision-yes" && block.id === target.blockId) {
        return { ...block, yesBranch: [...block.yesBranch, newBlock] };
      }
      if (target.kind === "decision-no" && block.id === target.blockId) {
        return { ...block, noBranch: [...block.noBranch, newBlock] };
      }
      return {
        ...block,
        yesBranch: insertBlockAtTarget(block.yesBranch, target, newBlock),
        noBranch: insertBlockAtTarget(block.noBranch, target, newBlock),
      };
    }
    return block;
  });
}

function updateBlockById(
  blocks: MazeCommandBlock[],
  blockId: string,
  updater: (b: MazeCommandBlock) => MazeCommandBlock
): MazeCommandBlock[] {
  return blocks.map((block) => {
    if (block.id === blockId) {
      return updater(block);
    }
    if (block.type === "repeat") {
      return { ...block, body: updateBlockById(block.body, blockId, updater) };
    }
    if (block.type === "decision") {
      return {
        ...block,
        yesBranch: updateBlockById(block.yesBranch, blockId, updater),
        noBranch: updateBlockById(block.noBranch, blockId, updater),
      };
    }
    return block;
  });
}

function removeBlockById(
  blocks: MazeCommandBlock[],
  blockId: string
): MazeCommandBlock[] {
  return blocks
    .filter((b) => b.id !== blockId)
    .map((block) => {
      if (block.type === "repeat") {
        return { ...block, body: removeBlockById(block.body, blockId) };
      }
      if (block.type === "decision") {
        return {
          ...block,
          yesBranch: removeBlockById(block.yesBranch, blockId),
          noBranch: removeBlockById(block.noBranch, blockId),
        };
      }
      return block;
    });
}

function moveBlockInList(
  blocks: MazeCommandBlock[],
  blockId: string,
  delta: -1 | 1
): MazeCommandBlock[] {
  const idx = blocks.findIndex((b) => b.id === blockId);
  if (idx !== -1) {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= blocks.length) return blocks;
    const copy = [...blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    return copy;
  }

  return blocks.map((block) => {
    if (block.type === "repeat") {
      return { ...block, body: moveBlockInList(block.body, blockId, delta) };
    }
    if (block.type === "decision") {
      return {
        ...block,
        yesBranch: moveBlockInList(block.yesBranch, blockId, delta),
        noBranch: moveBlockInList(block.noBranch, blockId, delta),
      };
    }
    return block;
  });
}

function targetExistsInBlocks(
  blocks: MazeCommandBlock[],
  target: InsertTarget
): boolean {
  if (target.kind === "root") return true;
  for (const b of blocks) {
    if (b.id === target.blockId) return true;
    if (b.type === "repeat" && targetExistsInBlocks(b.body, target)) return true;
    if (
      b.type === "decision" &&
      (targetExistsInBlocks(b.yesBranch, target) ||
        targetExistsInBlocks(b.noBranch, target))
    ) {
      return true;
    }
  }
  return false;
}

export function LogicMazeGame() {
  const { currentStudent, recordMazeStageResult } = useStudentStore();

  const [stageIndex, setStageIndex] = React.useState(0);
  const currentLevel = LOGIC_MAZE_LEVELS[stageIndex] ?? LOGIC_MAZE_LEVELS[0];

  const [blocks, setBlocks] = React.useState<MazeCommandBlock[]>(() =>
    cloneBlocksWithFreshIds(LOGIC_MAZE_LEVELS[0].starterBlocks)
  );
  const [insertTarget, setInsertTarget] = React.useState<InsertTarget>({
    kind: "root",
  });
  const savedStages = React.useSyncExternalStore(
    subscribeSavedStages,
    getSavedStagesSnapshot,
    getSavedStagesServerSnapshot
  );

  const [runResult, setRunResult] = React.useState<MazeRunResult | null>(null);
  const [frameIndex, setFrameIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speedMode, setSpeedMode] = React.useState<"1x" | "2x">("1x");
  const [muted, setMuted] = React.useState(false);
  const [showHint, setShowHint] = React.useState(false);
  const [showWinModal, setShowWinModal] = React.useState(false);

  const stageStartedAtRef = React.useRef<number>(0);

  React.useEffect(() => {
    stageStartedAtRef.current = Date.now();
  }, [stageIndex]);

  const parsedLevel = React.useMemo(
    () => parseLevelGrid(currentLevel),
    [currentLevel]
  );

  const idleFrame: MazeExecutionFrame = React.useMemo(
    () => ({
      stepIndex: 0,
      activeBlockId: null,
      row: parsedLevel.start.row,
      col: parsedLevel.start.col,
      dir: currentLevel.startDir,
      collectedStars: [],
      status: "running",
      message: currentLevel.mission,
    }),
    [parsedLevel, currentLevel]
  );

  const currentFrame = runResult
    ? runResult.frames[Math.min(frameIndex, runResult.frames.length - 1)] ??
      idleFrame
    : idleFrame;

  const blocksUsed = React.useMemo(() => countCommandBlocks(blocks), [blocks]);

  const activeTarget: InsertTarget = React.useMemo(
    () =>
      targetExistsInBlocks(blocks, insertTarget)
        ? insertTarget
        : { kind: "root" },
    [blocks, insertTarget]
  );

  const selectStage = (idx: number) => {
    const nextLv = LOGIC_MAZE_LEVELS[idx];
    if (!nextLv) return;
    playClick(muted);
    setIsPlaying(false);
    setRunResult(null);
    setFrameIndex(0);
    setShowHint(false);
    setShowWinModal(false);
    setStageIndex(idx);
    setBlocks(cloneBlocksWithFreshIds(nextLv.starterBlocks));
    setInsertTarget({ kind: "root" });
  };

  const resetPlayback = () => {
    setIsPlaying(false);
    setRunResult(null);
    setFrameIndex(0);
    setShowWinModal(false);
  };

  const handleAddAction = (action: MazeActionType) => {
    playClick(muted);
    resetPlayback();
    const newBlock: MazeCommandBlock = {
      id: createUid("act"),
      type: "action",
      action,
    };
    setBlocks((prev) => insertBlockAtTarget(prev, activeTarget, newBlock));
  };

  const handleAddDecision = () => {
    playClick(muted);
    resetPlayback();
    const newId = createUid("dec");
    const newBlock: MazeCommandBlock = {
      id: newId,
      type: "decision",
      condition: "wall-ahead",
      yesBranch: [],
      noBranch: [],
    };
    setBlocks((prev) => insertBlockAtTarget(prev, activeTarget, newBlock));
    setInsertTarget({ kind: "decision-yes", blockId: newId });
  };

  const handleAddRepeat = (mode: "count" | "until-goal") => {
    playClick(muted);
    resetPlayback();
    const newId = createUid("rep");
    const newBlock: MazeCommandBlock = {
      id: newId,
      type: "repeat",
      mode,
      count: 4,
      body: [],
    };
    setBlocks((prev) => insertBlockAtTarget(prev, activeTarget, newBlock));
    setInsertTarget({ kind: "repeat", blockId: newId });
  };

  const handleFinishRun = React.useCallback(
    (result: MazeRunResult) => {
      const durationSeconds = Math.max(
        3,
        Math.round((Date.now() - (stageStartedAtRef.current || Date.now())) / 1000)
      );

      if (result.won) {
        playVictory(muted);
        setShowWinModal(true);

        writeSavedStageRecord(currentLevel.id, {
          stars: result.ratingStars,
          bestScore: result.score,
        });

        recordMazeStageResult({
          stageId: currentLevel.id,
          stageTitle: currentLevel.title,
          won: true,
          score: result.score,
          xpEarned: result.xpEarned,
          coinsEarned: result.coinsEarned,
          medal: result.medal,
        });
      } else {
        playError(muted);
      }

      if (currentStudent) {
        void recordLearningSession({
          studentId: currentStudent.id,
          activityId: "logic-maze",
          activityTitle: `Logic Maze ด่าน ${currentLevel.id}: ${currentLevel.title}`,
          stageCode: `stage-${currentLevel.id}`,
          skillId: currentLevel.skillId,
          score: result.score,
          maxScore: 100,
          durationSeconds,
          passed: result.won,
          mistakesCount: result.won ? 0 : 1,
          metadata: {
            blocksUsed: result.blocksUsed,
            parBlocks: result.parBlocks,
            starsCollected: result.starsCollected,
            totalStars: result.totalStars,
          },
        });
      }
    },
    [currentLevel, currentStudent, muted, recordMazeStageResult]
  );

  const handleRun = () => {
    if (blocks.length === 0) {
      playError(muted);
      return;
    }
    const result = runMazeProgram(currentLevel, blocks);
    setRunResult(result);
    setFrameIndex(0);
    setShowWinModal(false);
    setIsPlaying(true);
  };

  const handleStep = () => {
    if (blocks.length === 0) {
      playError(muted);
      return;
    }
    setIsPlaying(false);
    if (!runResult) {
      const result = runMazeProgram(currentLevel, blocks);
      setRunResult(result);
      const nextIdx = Math.min(1, result.frames.length - 1);
      setFrameIndex(nextIdx);
      playStepPulse(nextIdx, muted);
      if (nextIdx === result.frames.length - 1) {
        handleFinishRun(result);
      }
      return;
    }

    const nextIdx = frameIndex + 1;
    if (nextIdx < runResult.frames.length) {
      setFrameIndex(nextIdx);
      playStepPulse(nextIdx, muted);
      if (nextIdx === runResult.frames.length - 1) {
        handleFinishRun(runResult);
      }
    }
  };

  React.useEffect(() => {
    if (!isPlaying || !runResult) return;

    const intervalMs = speedMode === "2x" ? 190 : 400;
    const timer = window.setTimeout(() => {
      const nextIdx = frameIndex + 1;
      if (nextIdx < runResult.frames.length) {
        setFrameIndex(nextIdx);
        playStepPulse(nextIdx, muted);
      } else {
        setIsPlaying(false);
        handleFinishRun(runResult);
      }
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, runResult, frameIndex, speedMode, muted, handleFinishRun]);

  const renderBlockList = (
    list: MazeCommandBlock[],
    target: InsertTarget,
    emptyLabel: string
  ) => {
    const isTargetActive =
      activeTarget.kind === target.kind &&
      (target.kind === "root" ||
        ("blockId" in activeTarget && activeTarget.blockId === target.blockId));

    return (
      <div
        onClick={(e) => {
          e.stopPropagation();
          setInsertTarget(target);
        }}
        className={cn(
          "space-y-2 rounded-2xl border-2 p-2.5 transition-all cursor-pointer",
          isTargetActive
            ? "border-dashed border-indigo-400 bg-indigo-50/45 ring-2 ring-indigo-100"
            : "border-transparent bg-slate-50/70 hover:border-slate-200"
        )}
      >
        {list.length === 0 ? (
          <div className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold text-slate-400">
            <Plus className="h-3.5 w-3.5" />
            <span>{emptyLabel}</span>
          </div>
        ) : (
          list.map((block, idx) => {
            const isActiveExec = currentFrame.activeBlockId === block.id;
            const branchTaken = isActiveExec
              ? currentFrame.branchTaken
              : undefined;

            if (block.type === "action") {
              const meta = ACTION_META[block.action];
              return (
                <div
                  key={block.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-extrabold shadow-2xs transition-all",
                    meta.colorClass,
                    isActiveExec && "ring-4 ring-amber-300 scale-[1.02]"
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        resetPlayback();
                        setBlocks((prev) => moveBlockInList(prev, block.id, -1));
                      }}
                      className="rounded-lg p-1 hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                      aria-label="ย้ายขึ้น"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === list.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        resetPlayback();
                        setBlocks((prev) => moveBlockInList(prev, block.id, 1));
                      }}
                      className="rounded-lg p-1 hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                      aria-label="ย้ายลง"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetPlayback();
                        setBlocks((prev) => removeBlockById(prev, block.id));
                      }}
                      className="rounded-lg p-1 hover:bg-white/25 cursor-pointer"
                      aria-label="ลบบล็อก"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            }

            if (block.type === "repeat") {
              return (
                <div
                  key={block.id}
                  className={cn(
                    "rounded-2xl border-2 border-violet-300 bg-violet-50/80 p-2.5 transition-all",
                    isActiveExec && "ring-4 ring-amber-300"
                  )}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-violet-900">
                      <Repeat className="h-3.5 w-3.5 text-violet-600" />
                      {block.mode === "until-goal" ? (
                        <span>ทำซ้ำจนถึงเส้นชัย</span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span>ทำซ้ำ</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              resetPlayback();
                              setBlocks((prev) =>
                                updateBlockById(prev, block.id, (b) =>
                                  b.type === "repeat"
                                    ? { ...b, count: Math.max(2, b.count - 1) }
                                    : b
                                )
                              );
                            }}
                            className="flex h-5 w-5 items-center justify-center rounded-md bg-white text-violet-800 shadow-2xs hover:bg-violet-100 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="min-w-[20px] text-center font-mono text-sm">
                            {block.count}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              resetPlayback();
                              setBlocks((prev) =>
                                updateBlockById(prev, block.id, (b) =>
                                  b.type === "repeat"
                                    ? { ...b, count: Math.min(20, b.count + 1) }
                                    : b
                                )
                              );
                            }}
                            className="flex h-5 w-5 items-center justify-center rounded-md bg-white text-violet-800 shadow-2xs hover:bg-violet-100 cursor-pointer"
                          >
                            +
                          </button>
                          <span>รอบ</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetPlayback();
                        setBlocks((prev) => removeBlockById(prev, block.id));
                      }}
                      className="rounded-lg p-1 text-violet-600 hover:bg-violet-200/70 cursor-pointer"
                      aria-label="ลบบล็อกทำซ้ำ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {renderBlockList(
                    block.body,
                    { kind: "repeat", blockId: block.id },
                    "แตะที่นี่แล้วเลือกคำสั่งใส่ใน Loop"
                  )}
                </div>
              );
            }

            // Decision Block (Flowchart Diamond ◇ with Yes / No branches)
            return (
              <div
                key={block.id}
                className={cn(
                  "rounded-2xl border-2 border-amber-300 bg-amber-50/85 p-2.5 transition-all",
                  isActiveExec && "ring-4 ring-amber-400"
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="flex h-6 w-6 shrink-0 rotate-45 items-center justify-center rounded-md bg-amber-500 text-white shadow-2xs">
                      <GitBranch className="-rotate-45 h-3.5 w-3.5" />
                    </span>
                    <select
                      aria-label="เลือกเงื่อนไข Decision"
                      value={block.condition}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        resetPlayback();
                        const nextCond = e.target.value as MazeConditionType;
                        setBlocks((prev) =>
                          updateBlockById(prev, block.id, (b) =>
                            b.type === "decision"
                              ? { ...b, condition: nextCond }
                              : b
                          )
                        );
                      }}
                      className="h-7 min-w-0 flex-1 rounded-lg border border-amber-300 bg-white px-2 text-xs font-extrabold text-amber-950 focus:border-amber-500 focus:outline-none"
                    >
                      {CONDITION_KEYS.map((ck) => (
                        <option key={ck} value={ck}>
                          {CONDITION_META[ck].emoji} {CONDITION_META[ck].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetPlayback();
                      setBlocks((prev) => removeBlockById(prev, block.id));
                    }}
                    className="rounded-lg p-1 text-amber-700 hover:bg-amber-200/70 cursor-pointer"
                    aria-label="ลบบล็อกเงื่อนไข"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Yes / No Split Branches */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div
                    className={cn(
                      "rounded-xl border bg-emerald-50/75 p-1.5",
                      branchTaken === "yes"
                        ? "border-emerald-500 ring-2 ring-emerald-300"
                        : "border-emerald-200"
                    )}
                  >
                    <p className="mb-1 px-1 text-[10px] font-extrabold text-emerald-700">
                      ✓ ใช่ (Yes)
                    </p>
                    {renderBlockList(
                      block.yesBranch,
                      { kind: "decision-yes", blockId: block.id },
                      "ใส่คำสั่งเมื่อ ใช่"
                    )}
                  </div>

                  <div
                    className={cn(
                      "rounded-xl border bg-rose-50/75 p-1.5",
                      branchTaken === "no"
                        ? "border-rose-500 ring-2 ring-rose-300"
                        : "border-rose-200"
                    )}
                  >
                    <p className="mb-1 px-1 text-[10px] font-extrabold text-rose-700">
                      ✕ ไม่ใช่ (No)
                    </p>
                    {renderBlockList(
                      block.noBranch,
                      { kind: "decision-no", blockId: block.id },
                      "ใส่คำสั่งเมื่อ ไม่ใช่"
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  };

  const totalClearedStages = Object.keys(savedStages).length;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main className="flex-1 py-5 sm:py-7">
        <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
          {/* Top Compact Arena Header + 10-Stage Selector */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-2xl text-white shadow-sm">
                  🧩
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                      Logic Maze 3D – เขาวงกตพิชิตเงื่อนไข
                    </h1>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-extrabold",
                        currentLevel.difficulty === "ง่าย"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : currentLevel.difficulty === "ปานกลาง"
                          ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                          : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                      )}
                    >
                      {currentLevel.difficulty === "ง่าย"
                        ? "🟢 ง่าย"
                        : currentLevel.difficulty === "ปานกลาง"
                        ? "🟡 ปานกลาง"
                        : "🔴 ยาก"}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700">
                      {currentLevel.conceptTag}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-500">
                    ด่าน {currentLevel.id}/10: {currentLevel.title} ·{" "}
                    {currentLevel.mission}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200">
                  🏆 ผ่านแล้ว {totalClearedStages}/10
                </span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "เปิดเสียง" : "ปิดเสียง"}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <Link
                  href="/games"
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100"
                >
                  <span>🎮</span>
                  <span className="hidden sm:inline">คลังเกม</span>
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">หน้าแรก</span>
                </Link>
              </div>
            </div>

            {/* 10 Stage Selector Pills */}
            <div className="mt-3.5 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {LOGIC_MAZE_LEVELS.map((lv, idx) => {
                const isCurrent = idx === stageIndex;
                const saved = savedStages[lv.id];
                return (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => selectStage(idx)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer",
                      isCurrent
                        ? "border-indigo-500 bg-indigo-600 text-white shadow-xs"
                        : saved
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-300"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-white"
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        isCurrent
                          ? "bg-white"
                          : lv.difficulty === "ง่าย"
                          ? "bg-emerald-500"
                          : lv.difficulty === "ปานกลาง"
                          ? "bg-amber-400"
                          : "bg-rose-500"
                      )}
                    />
                    <span>ด่าน {lv.id}</span>
                    {saved && (
                      <span className="text-[10px]">
                        {"⭐".repeat(saved.stars)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Game Split Grid: 3D Maze (Left) + Flowchart Builder (Right) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT: Three.js 3D Stage & Controls */}
            <div className="space-y-3 lg:col-span-7">
              <LogicMazeCanvas3D level={currentLevel} frame={currentFrame} />

              {/* Compact Stats & Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-3xl border border-slate-200/90 bg-white p-3.5 shadow-2xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="md"
                    onClick={isPlaying ? () => setIsPlaying(false) : handleRun}
                    className={cn(
                      "rounded-2xl font-extrabold",
                      isPlaying
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:brightness-105"
                    )}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-4 w-4" />
                        <span>หยุด</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        <span>Run รันคำสั่ง</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={handleStep}
                    className="rounded-2xl"
                  >
                    <StepForward className="h-4 w-4 text-indigo-600" />
                    <span>ทีละขั้น</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={resetPlayback}
                    className="rounded-2xl"
                  >
                    <RotateCcw className="h-4 w-4 text-slate-600" />
                    <span>รีเซ็ต</span>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                  <span className="rounded-xl bg-amber-50 px-2.5 py-1.5 text-amber-800 ring-1 ring-amber-200">
                    ⭐ {currentFrame.collectedStars.length}/{parsedLevel.stars.length}
                  </span>
                  <span
                    className={cn(
                      "rounded-xl px-2.5 py-1.5 ring-1",
                      blocksUsed <= currentLevel.parBlocks
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-slate-100 text-slate-700 ring-slate-200"
                    )}
                  >
                    🧱 {blocksUsed}/{currentLevel.parBlocks}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSpeedMode((s) => (s === "1x" ? "2x" : "1x"))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <FastForward className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{speedMode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 cursor-pointer",
                      showHint
                        ? "border-amber-300 bg-amber-100 text-amber-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-amber-50"
                    )}
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    <span>คำใบ้</span>
                  </button>
                </div>
              </div>

              {/* Optional Collapsible Hint Bar */}
              <AnimatePresence>
                {showHint && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs font-bold text-amber-950"
                  >
                    <span>💡 {currentLevel.hint}</span>
                    <button
                      type="button"
                      onClick={() => {
                        playClick(muted);
                        resetPlayback();
                        setBlocks(
                          cloneBlocksWithFreshIds(currentLevel.solutionBlocks)
                        );
                        setInsertTarget({ kind: "root" });
                      }}
                      className="rounded-xl bg-amber-400 px-3 py-1 text-xs font-extrabold text-indigo-950 hover:bg-amber-300 cursor-pointer"
                    >
                      ✨ ลองใส่ผังงานตัวอย่าง
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RIGHT: Visual Flowchart Block Palette + Workspace */}
            <div className="flex flex-col rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:col-span-5">
              {/* Block Palette */}
              <div className="space-y-2.5 border-b border-slate-100 pb-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-slate-800">
                    🧩 แตะเพิ่มบล็อกผังงาน
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetPlayback();
                      setBlocks([]);
                      setInsertTarget({ kind: "root" });
                    }}
                    className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    ล้างทั้งหมด
                  </button>
                </div>

                {/* Action (Process) Buttons */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddAction("forward")}
                    className="flex items-center justify-center gap-1 rounded-xl bg-sky-500 py-2 text-xs font-extrabold text-white shadow-2xs transition-transform active:scale-95 hover:bg-sky-600 cursor-pointer"
                  >
                    <span>⬆️</span>
                    <span>เดินหน้า</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddAction("turn-right")}
                    className="flex items-center justify-center gap-1 rounded-xl bg-indigo-500 py-2 text-xs font-extrabold text-white shadow-2xs transition-transform active:scale-95 hover:bg-indigo-600 cursor-pointer"
                  >
                    <span>↪️</span>
                    <span>เลี้ยวขวา</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddAction("turn-left")}
                    className="flex items-center justify-center gap-1 rounded-xl bg-violet-500 py-2 text-xs font-extrabold text-white shadow-2xs transition-transform active:scale-95 hover:bg-violet-600 cursor-pointer"
                  >
                    <span>↩️</span>
                    <span>เลี้ยวซ้าย</span>
                  </button>
                </div>

                {/* Decision & Loop Buttons */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={handleAddDecision}
                    className="flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-100 py-2 text-[11px] font-extrabold text-amber-950 transition-transform active:scale-95 hover:bg-amber-200 cursor-pointer"
                  >
                    <span>◇</span>
                    <span>เงื่อนไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddRepeat("count")}
                    className="flex items-center justify-center gap-1 rounded-xl border border-violet-300 bg-violet-100 py-2 text-[11px] font-extrabold text-violet-950 transition-transform active:scale-95 hover:bg-violet-200 cursor-pointer"
                  >
                    <span>🔁</span>
                    <span>ทำซ้ำ N รอบ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddRepeat("until-goal")}
                    className="flex items-center justify-center gap-1 rounded-xl border border-fuchsia-300 bg-fuchsia-100 py-2 text-[11px] font-extrabold text-fuchsia-950 transition-transform active:scale-95 hover:bg-fuchsia-200 cursor-pointer"
                  >
                    <span>♾️</span>
                    <span>จนถึงเส้นชัย</span>
                  </button>
                </div>
              </div>

              {/* Flowchart Workspace */}
              <div className="mt-3 flex-1 space-y-2 overflow-y-auto max-h-[430px] pr-0.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800">
                    ● START
                  </span>
                  {activeTarget.kind !== "root" && (
                    <button
                      type="button"
                      onClick={() => setInsertTarget({ kind: "root" })}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      กลับไปใส่ที่หลัก
                    </button>
                  )}
                </div>

                {renderBlockList(
                  blocks,
                  { kind: "root" },
                  "แตะบล็อกด้านบนเพื่อเริ่มสร้างผังงาน"
                )}

                <div className="flex justify-start">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-0.5 text-[11px] font-extrabold text-slate-700">
                    ■ END
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Victory Celebration Modal */}
      <AnimatePresence>
        {showWinModal && runResult?.won && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setShowWinModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[32px] border-2 border-amber-200 bg-white p-6 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 text-3xl text-indigo-950 shadow-lg">
                <Trophy className="h-8 w-8" />
              </div>

              <div className="mt-3 text-3xl tracking-widest">
                {"⭐".repeat(runResult.ratingStars)}
              </div>

              <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                ผ่านด่าน {currentLevel.id} สำเร็จ!
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                ใช้ {runResult.blocksUsed} บล็อก (เป้าหมาย {runResult.parBlocks} บล็อก)
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-xs font-extrabold">
                <div className="rounded-2xl bg-indigo-50 p-2.5 text-indigo-700">
                  +{runResult.xpEarned} XP
                </div>
                <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-700">
                  +{runResult.score} คะแนน
                </div>
                <div className="rounded-2xl bg-amber-50 p-2.5 text-amber-800">
                  +{runResult.coinsEarned} 🪙
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {stageIndex < LOGIC_MAZE_LEVELS.length - 1 ? (
                  <Button
                    type="button"
                    size="lg"
                    variant="primary"
                    onClick={() => selectStage(stageIndex + 1)}
                    className="w-full rounded-2xl"
                  >
                    <span>ลุยด่าน {currentLevel.id + 1} ต่อเลย</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-indigo-100 p-3 text-xs font-extrabold text-indigo-900">
                    <Sparkles className="mr-1 inline h-4 w-4 text-amber-500" />
                    สุดยอด! พิชิตครบทั้ง 10 ด่านแล้ว 👑
                  </div>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowWinModal(false)}
                >
                  เล่นด่านนี้อีกครั้ง
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
