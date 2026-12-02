"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdventureMissionResult } from "@/lib/flowchart-adventure-service";

interface OrderingStep {
  id: string;
  label: string;
  symbolType: "terminator" | "process";
  symbolBadge: string;
}

const CORRECT_BRUSHING_STEPS: OrderingStep[] = [
  { id: "step-1", label: "เริ่มต้น", symbolType: "terminator", symbolBadge: "วงรี (Start)" },
  { id: "step-2", label: "หยิบแปรงสีฟัน", symbolType: "process", symbolBadge: "สี่เหลี่ยมผืนผ้า (Process)" },
  { id: "step-3", label: "บีบยาสีฟัน", symbolType: "process", symbolBadge: "สี่เหลี่ยมผืนผ้า (Process)" },
  { id: "step-4", label: "แปรงฟัน", symbolType: "process", symbolBadge: "สี่เหลี่ยมผืนผ้า (Process)" },
  { id: "step-5", label: "บ้วนปาก", symbolType: "process", symbolBadge: "สี่เหลี่ยมผืนผ้า (Process)" },
  { id: "step-6", label: "สิ้นสุด", symbolType: "terminator", symbolBadge: "วงรี (End)" },
];

const INITIAL_SHUFFLED: OrderingStep[] = [
  CORRECT_BRUSHING_STEPS[2],
  CORRECT_BRUSHING_STEPS[0],
  CORRECT_BRUSHING_STEPS[4],
  CORRECT_BRUSHING_STEPS[1],
  CORRECT_BRUSHING_STEPS[5],
  CORRECT_BRUSHING_STEPS[3],
];

function SortableStepRow({
  step,
  index,
  total,
  isCheckedCorrect,
  onMoveUp,
  onMoveDown,
}: {
  step: OrderingStep;
  index: number;
  total: number;
  isCheckedCorrect: boolean | null;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: step.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div className="flex flex-col items-center">
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "flex w-full max-w-xl items-center justify-between gap-3 border-2 px-4 py-3 shadow-sm transition-all",
          step.symbolType === "terminator" ? "rounded-full" : "rounded-2xl",
          isCheckedCorrect === true
            ? "border-emerald-400 bg-emerald-50"
            : isCheckedCorrect === false
            ? "border-orange-400 bg-orange-50"
            : step.symbolType === "terminator"
            ? "border-[#38B77B] bg-emerald-50/50"
            : "border-[#49B9F5] bg-white"
        )}
      >
        <div
          {...attributes}
          {...listeners}
          className="flex items-center gap-3 cursor-grab active:cursor-grabbing touch-none flex-1"
        >
          <GripVertical className="h-5 w-5 text-slate-400 shrink-0" />
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2463B7] text-xs font-black text-white">
            {index + 1}
          </span>
          <div>
            <p className="text-sm font-black text-slate-900">{step.label}</p>
            <p className="text-[11px] font-semibold text-slate-500">
              {step.symbolBadge}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            aria-label="เลื่อนขึ้น"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-sky-50 disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={onMoveDown}
            aria-label="เลื่อนลง"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-sky-50 disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {index < total - 1 && (
        <div className="my-1 flex flex-col items-center text-[#FF914D]">
          <div className="h-3 w-0.5 bg-[#FF914D]" />
          <ArrowDown className="h-4 w-4 -mt-1" />
        </div>
      )}
    </div>
  );
}

interface Mission2Props {
  onComplete: (result: AdventureMissionResult) => void;
  onFeedbackMood: (mood: "idle" | "jump" | "celebrate" | "hint") => void;
  playFx: (kind: "click" | "ok" | "err" | "win") => void;
}

export function Mission2FlowchartOrdering({
  onComplete,
  onFeedbackMood,
  playFx,
}: Mission2Props) {
  const [items, setItems] = React.useState<OrderingStep[]>(INITIAL_SHUFFLED);
  const [checkedFlags, setCheckedFlags] = React.useState<boolean[] | null>(null);
  const [passed, setPassed] = React.useState(false);
  const [attempts, setAttempts] = React.useState(0);
  const [incorrectCount, setIncorrectCount] = React.useState(0);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  const [showHint, setShowHint] = React.useState(false);
  const startedAtRef = React.useRef<number>(0);

  React.useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 5 },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    playFx("click");
    setCheckedFlags(null);
    setItems((prev) => {
      const oldIdx = prev.findIndex((i) => i.id === active.id);
      const newIdx = prev.findIndex((i) => i.id === over.id);
      return arrayMove(prev, oldIdx, newIdx);
    });
  };

  const moveBy = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    playFx("click");
    setCheckedFlags(null);
    setItems((prev) => arrayMove(prev, idx, target));
  };

  const handleCheck = () => {
    setAttempts((a) => a + 1);
    const flags = items.map(
      (item, idx) => item.id === CORRECT_BRUSHING_STEPS[idx].id
    );
    setCheckedFlags(flags);
    const allOk = flags.every(Boolean);

    if (allOk) {
      playFx("win");
      onFeedbackMood("celebrate");
      setPassed(true);
    } else {
      playFx("err");
      onFeedbackMood("hint");
      setIncorrectCount((c) => c + 1);
    }
  };

  const handleProceed = () => {
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );
    const penalty = Math.min(12, incorrectCount * 3 + hintsUsed * 2);
    const score = Math.max(18, 30 - penalty);

    onComplete({
      missionId: "mission-2",
      missionTitle: "Mission 2: เรียงลำดับภารกิจแปรงฟัน",
      score,
      maxScore: 30,
      correctCount: CORRECT_BRUSHING_STEPS.length,
      incorrectCount,
      attempts: Math.max(1, attempts),
      completionTime: elapsed,
      hintsUsed,
      wrongItems: incorrectCount > 0 ? ["ลำดับขั้นตอนผังงาน"] : [],
    });
  };

  return (
    <div className="rounded-3xl border-2 border-[#FFC83D] bg-white/95 p-5 shadow-xl backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-full bg-[#38B77B]/15 px-3 py-1 text-xs font-extrabold text-[#38B77B]">
            ภารกิจที่ 2 / 3 • คะแนนเต็ม 30 คะแนน
          </span>
          <h2 className="mt-1 text-lg font-black text-[#2463B7] sm:text-xl">
            🪥 เรียงลำดับภารกิจแปรงฟัน
          </h2>
          <p className="mt-0.5 text-sm font-medium text-slate-600">
            &ldquo;ช่วยเรียงลำดับขั้นตอนการแปรงฟันให้ถูกต้อง เพื่อให้ตัวละครสามารถทำภารกิจสำเร็จ&rdquo;
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            playFx("click");
            onFeedbackMood("hint");
            if (!showHint) setHintsUsed((h) => h + 1);
            setShowHint((v) => !v);
          }}
          className="rounded-2xl border-amber-300 bg-amber-50 text-amber-800 font-bold"
        >
          <HelpCircle className="mr-1 h-4 w-4" /> คำใบ้
        </Button>
      </div>

      {showHint && (
        <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
          💡 ผังงานต้องเริ่มด้วย <strong>เริ่มต้น (วงรี)</strong> → หยิบแปรง → บีบยาสีฟัน → แปรงฟัน → บ้วนปาก → จบด้วย <strong>สิ้นสุด (วงรี)</strong>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="py-2">
            {items.map((step, idx) => (
              <SortableStepRow
                key={step.id}
                step={step}
                index={idx}
                total={items.length}
                isCheckedCorrect={checkedFlags ? checkedFlags[idx] : null}
                onMoveUp={() => moveBy(idx, -1)}
                onMoveDown={() => moveBy(idx, 1)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {checkedFlags && (
        <div
          className={cn(
            "mt-4 rounded-2xl border px-4 py-3 text-sm font-bold",
            passed
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-orange-300 bg-orange-50 text-orange-900"
          )}
        >
          {passed
            ? "🎉 ถูกต้องครบทุกขั้นตอน! เริ่มต้น → หยิบแปรงสีฟัน → บีบยาสีฟัน → แปรงฟัน → บ้วนปาก → สิ้นสุด"
            : "ยังมีบางขั้นตอนสลับตำแหน่งอยู่ (กรอบสีส้ม) ลองลากสลับแล้วกดตรวจสอบอีกครั้งนะ!"}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {!passed ? (
          <Button
            onClick={handleCheck}
            className="rounded-2xl bg-[#2463B7] px-6 font-black text-white shadow-md hover:bg-blue-700"
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" />
            ตรวจสอบคำตอบ
          </Button>
        ) : (
          <Button
            onClick={handleProceed}
            className="rounded-2xl bg-gradient-to-r from-[#38B77B] to-emerald-500 px-6 font-black text-white shadow-md hover:opacity-95"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            ไปภารกิจที่ 3 →
          </Button>
        )}
      </div>
    </div>
  );
}
