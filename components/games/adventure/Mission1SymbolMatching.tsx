"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { CheckCircle2, HelpCircle, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdventureMissionResult } from "@/lib/flowchart-adventure-service";

export interface SymbolItem {
  id: string;
  name: string;
  shapeLabel: string;
  meaning: string;
  hint: string;
  color: string;
}

export const FLOWCHART_SYMBOLS: SymbolItem[] = [
  {
    id: "terminator",
    name: "Terminator",
    shapeLabel: "รูปวงรี",
    meaning: "จุดเริ่มต้นหรือสิ้นสุด",
    hint: "รูปวงรีมน ๆ ใช้บอกจุดเริ่มต้น (Start) และสิ้นสุด (End)",
    color: "#38B77B",
  },
  {
    id: "process",
    name: "Process",
    shapeLabel: "รูปสี่เหลี่ยมผืนผ้า",
    meaning: "การประมวลผลหรือการทำงาน",
    hint: "สี่เหลี่ยมผืนผ้าตรง ๆ ใช้สำหรับขั้นตอนการทำงานหรือคำนวณ",
    color: "#2463B7",
  },
  {
    id: "io",
    name: "Input / Output",
    shapeLabel: "รูปสี่เหลี่ยมด้านขนาน",
    meaning: "การรับข้อมูลหรือแสดงผล",
    hint: "สี่เหลี่ยมที่เอียงข้าง (ด้านขนาน) ใช้รับค่าเข้าหรือแสดงผลลัพธ์",
    color: "#9865D8",
  },
  {
    id: "decision",
    name: "Decision",
    shapeLabel: "รูปสี่เหลี่ยมขนมเปียกปูน",
    meaning: "การตัดสินใจหรือการตรวจสอบเงื่อนไข",
    hint: "รูปเพชร (ขนมเปียกปูน) มีทางแยก ใช่ / ไม่ใช่",
    color: "#FFC83D",
  },
  {
    id: "flowline",
    name: "Flowline",
    shapeLabel: "รูปลูกศร",
    meaning: "แสดงทิศทางการไหลของขั้นตอน",
    hint: "เส้นที่มีหัวลูกศรชี้บอกลำดับการเดินของผังงาน",
    color: "#FF914D",
  },
];

const SHUFFLED_MEANINGS = [
  FLOWCHART_SYMBOLS[2],
  FLOWCHART_SYMBOLS[0],
  FLOWCHART_SYMBOLS[4],
  FLOWCHART_SYMBOLS[1],
  FLOWCHART_SYMBOLS[3],
];

export function SymbolSvg({
  id,
  color,
  className = "h-10 w-16",
}: {
  id: string;
  color: string;
  className?: string;
}) {
  if (id === "terminator") {
    return (
      <svg viewBox="0 0 80 42" className={className}>
        <rect x="4" y="6" width="72" height="30" rx="15" fill={color} stroke="#fff" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "process") {
    return (
      <svg viewBox="0 0 80 42" className={className}>
        <rect x="6" y="6" width="68" height="30" rx="4" fill={color} stroke="#fff" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "io") {
    return (
      <svg viewBox="0 0 80 42" className={className}>
        <polygon points="16,6 74,6 64,36 6,36" fill={color} stroke="#fff" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "decision") {
    return (
      <svg viewBox="0 0 80 46" className={className}>
        <polygon points="40,3 74,23 40,43 6,23" fill={color} stroke="#fff" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 42" className={className}>
      <line x1="8" y1="21" x2="58" y2="21" stroke={color} strokeWidth="6" strokeLinecap="round" />
      <polygon points="54,10 74,21 54,32" fill={color} />
    </svg>
  );
}

function DraggableSymbolCard({
  item,
  isSelected,
  isMatched,
  onSelect,
}: {
  item: SymbolItem;
  isSelected: boolean;
  isMatched: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: item.id,
      disabled: isMatched,
    });

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    zIndex: isDragging ? 40 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onSelect}
      className={cn(
        "flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 transition-all select-none touch-none",
        isMatched
          ? "border-emerald-300 bg-emerald-50/70 opacity-60 cursor-default"
          : isSelected
          ? "border-[#FFC83D] bg-amber-50 shadow-md ring-2 ring-[#FFC83D]/50 cursor-grab"
          : "border-sky-200 bg-white shadow-sm hover:border-[#49B9F5] cursor-grab active:cursor-grabbing"
      )}
    >
      <SymbolSvg id={item.id} color={item.color} className="h-9 w-14 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-black text-slate-900">{item.name}</p>
        <p className="text-xs font-semibold text-slate-500">{item.shapeLabel}</p>
      </div>
      {isMatched && (
        <CheckCircle2 className="ml-auto h-5 w-5 shrink-0 text-emerald-500" />
      )}
    </div>
  );
}

function DroppableMeaningSlot({
  target,
  matchedSymbol,
  onTapDrop,
  onClear,
}: {
  target: SymbolItem;
  matchedSymbol: SymbolItem | null;
  onTapDrop: () => void;
  onClear: () => void;
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `drop-${target.id}`,
  });

  const isCorrect = matchedSymbol?.id === target.id;

  return (
    <div
      ref={setNodeRef}
      onClick={matchedSymbol ? onClear : onTapDrop}
      className={cn(
        "flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border-2 border-dashed px-4 py-2.5 transition-all cursor-pointer",
        isCorrect
          ? "border-emerald-400 border-solid bg-emerald-50"
          : isOver
          ? "border-[#FFC83D] bg-amber-50 scale-[1.01]"
          : "border-sky-300 bg-white/95 hover:border-[#2463B7]"
      )}
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-800">{target.meaning}</p>
        {matchedSymbol ? (
          <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
            ✓ {matchedSymbol.name} ({matchedSymbol.shapeLabel})
          </span>
        ) : (
          <p className="text-[11px] font-semibold text-sky-600">
            ลากสัญลักษณ์มาวางที่นี่ หรือแตะเพื่อจับคู่
          </p>
        )}
      </div>
      {matchedSymbol && (
        <SymbolSvg
          id={matchedSymbol.id}
          color={matchedSymbol.color}
          className="h-8 w-12 shrink-0"
        />
      )}
    </div>
  );
}

interface Mission1Props {
  onComplete: (result: AdventureMissionResult) => void;
  onFeedbackMood: (mood: "idle" | "jump" | "celebrate" | "hint") => void;
  playFx: (kind: "click" | "ok" | "err" | "win") => void;
}

export function Mission1SymbolMatching({
  onComplete,
  onFeedbackMood,
  playFx,
}: Mission1Props) {
  const [matches, setMatches] = React.useState<Record<string, string>>({});
  const [selectedSymbolId, setSelectedSymbolId] = React.useState<string | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err" | "hint";
    text: string;
  } | null>(null);
  const [incorrectCount, setIncorrectCount] = React.useState(0);
  const [attempts, setAttempts] = React.useState(0);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  const [wrongItems, setWrongItems] = React.useState<string[]>([]);
  const startedAtRef = React.useRef<number>(0);

  React.useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
    })
  );

  const attemptMatch = (symbolId: string, targetId: string) => {
    setAttempts((a) => a + 1);
    const sym = FLOWCHART_SYMBOLS.find((s) => s.id === symbolId);
    if (!sym) return;

    if (symbolId === targetId) {
      playFx("ok");
      onFeedbackMood("jump");
      setMatches((prev) => ({ ...prev, [targetId]: symbolId }));
      setSelectedSymbolId(null);
      setFeedback({
        type: "ok",
        text: "เก่งมาก! คุณจับคู่ถูกต้องแล้ว",
      });
    } else {
      playFx("err");
      onFeedbackMood("hint");
      setIncorrectCount((c) => c + 1);
      setWrongItems((prev) =>
        prev.includes(sym.name) ? prev : [...prev, sym.name]
      );
      setFeedback({
        type: "err",
        text: `ลองสังเกตรูปร่างของสัญลักษณ์อีกครั้งนะ (คำใบ้: ${sym.hint})`,
      });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const symbolId = String(active.id);
    const overId = String(over.id);
    if (!overId.startsWith("drop-")) return;
    const targetId = overId.replace("drop-", "");
    attemptMatch(symbolId, targetId);
  };

  const matchedCount = Object.keys(matches).length;
  const isAllMatched = matchedCount === FLOWCHART_SYMBOLS.length;

  const handleFinishMission = () => {
    playFx("win");
    onFeedbackMood("celebrate");
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );
    const penalty = Math.min(12, incorrectCount * 2 + hintsUsed * 2);
    const score = Math.max(18, 30 - penalty);

    onComplete({
      missionId: "mission-1",
      missionTitle: "Mission 1: จับคู่สัญลักษณ์ผังงาน",
      score,
      maxScore: 30,
      correctCount: FLOWCHART_SYMBOLS.length,
      incorrectCount,
      attempts: Math.max(attempts, FLOWCHART_SYMBOLS.length),
      completionTime: elapsed,
      hintsUsed,
      wrongItems,
    });
  };

  return (
    <div className="rounded-3xl border-2 border-[#FFC83D] bg-white/95 p-5 shadow-xl backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-full bg-[#49B9F5]/20 px-3 py-1 text-xs font-extrabold text-[#2463B7]">
            ภารกิจที่ 1 / 3 • คะแนนเต็ม 30 คะแนน
          </span>
          <h2 className="mt-1 text-lg font-black text-[#2463B7] sm:text-xl">
            🎯 Symbol Matching: จับคู่สัญลักษณ์ผังงานกับความหมาย
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              playFx("click");
              onFeedbackMood("hint");
              setHintsUsed((h) => h + 1);
              const nextUnmatched = FLOWCHART_SYMBOLS.find(
                (s) => !matches[s.id]
              );
              if (nextUnmatched) {
                setFeedback({
                  type: "hint",
                  text: `💡 คำใบ้ (${nextUnmatched.name}): ${nextUnmatched.hint}`,
                });
              }
            }}
            className="rounded-2xl border-amber-300 bg-amber-50 text-amber-800 font-bold"
          >
            <HelpCircle className="mr-1 h-4 w-4" /> ขอคำใบ้
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              playFx("click");
              setMatches({});
              setSelectedSymbolId(null);
              setFeedback(null);
            }}
            aria-label="เริ่มจับคู่ใหม่"
            className="rounded-2xl"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "mb-4 rounded-2xl border px-4 py-2.5 text-sm font-bold",
            feedback.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : feedback.type === "err"
              ? "border-orange-300 bg-orange-50 text-orange-900"
              : "border-amber-300 bg-amber-50 text-amber-900"
          )}
        >
          {feedback.text}
        </div>
      )}

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Left: Draggable Symbols */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#2463B7]">
              1. สัญลักษณ์ผังงาน (ลากหรือแตะเลือก)
            </p>
            {FLOWCHART_SYMBOLS.map((sym) => (
              <DraggableSymbolCard
                key={sym.id}
                item={sym}
                isSelected={selectedSymbolId === sym.id}
                isMatched={Boolean(matches[sym.id])}
                onSelect={() => {
                  if (matches[sym.id]) return;
                  playFx("click");
                  setSelectedSymbolId((prev) =>
                    prev === sym.id ? null : sym.id
                  );
                }}
              />
            ))}
          </div>

          {/* Right: Droppable Meanings */}
          <div className="space-y-2.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#38B77B]">
              2. ความหมาย (วางสัญลักษณ์ให้ตรงคู่)
            </p>
            {SHUFFLED_MEANINGS.map((target) => {
              const matchedId = matches[target.id];
              const matchedSym =
                FLOWCHART_SYMBOLS.find((s) => s.id === matchedId) ?? null;
              return (
                <DroppableMeaningSlot
                  key={target.id}
                  target={target}
                  matchedSymbol={matchedSym}
                  onTapDrop={() => {
                    if (selectedSymbolId) {
                      attemptMatch(selectedSymbolId, target.id);
                    }
                  }}
                  onClear={() => {
                    if (!matchedId) return;
                    playFx("click");
                    setMatches((prev) => {
                      const next = { ...prev };
                      delete next[target.id];
                      return next;
                    });
                  }}
                />
              );
            })}
          </div>
        </div>
      </DndContext>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-sm font-extrabold text-slate-600">
          จับคู่สำเร็จแล้ว {matchedCount} / {FLOWCHART_SYMBOLS.length} คู่
        </span>
        <Button
          disabled={!isAllMatched}
          onClick={handleFinishMission}
          className="rounded-2xl bg-gradient-to-r from-[#38B77B] to-emerald-500 px-6 font-black text-white shadow-md hover:opacity-95 disabled:opacity-40"
        >
          <Sparkles className="mr-1.5 h-4 w-4" />
          ไปภารกิจที่ 2 →
        </Button>
      </div>
    </div>
  );
}
