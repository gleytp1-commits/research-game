"use client";

import * as React from "react";
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Link2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdventureMissionResult } from "@/lib/flowchart-adventure-service";

export type BuilderNodeType = "terminator" | "process" | "io" | "decision";

interface BuilderNode {
  id: string;
  type: BuilderNodeType;
  label: string;
  x: number;
  y: number;
}

interface BuilderEdge {
  id: string;
  from: string;
  to: string;
}

const TOOLBOX_ITEMS: Array<{
  type: BuilderNodeType;
  title: string;
  shape: string;
  color: string;
  defaultLabel: string;
}> = [
  {
    type: "terminator",
    title: "Start / End",
    shape: "วงรี",
    color: "#38B77B",
    defaultLabel: "เริ่มต้น",
  },
  {
    type: "process",
    title: "Process",
    shape: "สี่เหลี่ยมผืนผ้า",
    color: "#2463B7",
    defaultLabel: "ถูสบู่ให้ทั่วมือ",
  },
  {
    type: "io",
    title: "Input / Output",
    shape: "สี่เหลี่ยมด้านขนาน",
    color: "#9865D8",
    defaultLabel: "มือสะอาดแล้ว",
  },
  {
    type: "decision",
    title: "Decision",
    shape: "ขนมเปียกปูน",
    color: "#FFC83D",
    defaultLabel: "มือสะอาดหรือยัง?",
  },
];

const QUICK_PRESET_STEPS: Array<{ type: BuilderNodeType; label: string }> = [
  { type: "terminator", label: "เริ่มต้น" },
  { type: "process", label: "เปิดน้ำล้างมือ" },
  { type: "process", label: "ฟอกสบู่ให้ทั่ว" },
  { type: "process", label: "ล้างออกด้วยน้ำสะอาด" },
  { type: "process", label: "เช็ดมือให้แห้ง" },
  { type: "terminator", label: "สิ้นสุด" },
];

interface Mission3Props {
  onComplete: (result: AdventureMissionResult) => void;
  onFeedbackMood: (mood: "idle" | "jump" | "celebrate" | "hint") => void;
  playFx: (kind: "click" | "ok" | "err" | "win") => void;
}

export function Mission3FlowchartBuilder({
  onComplete,
  onFeedbackMood,
  playFx,
}: Mission3Props) {
  const nodeUidRef = React.useRef(1);
  const [nodes, setNodes] = React.useState<BuilderNode[]>([
    { id: "n-start", type: "terminator", label: "เริ่มต้น", x: 180, y: 24 },
  ]);
  const [edges, setEdges] = React.useState<BuilderEdge[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>("n-start");
  const [connectFromId, setConnectFromId] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [showResetConfirm, setShowResetConfirm] = React.useState(false);
  const [showHint, setShowHint] = React.useState(false);
  const [validationMsg, setValidationMsg] = React.useState<{
    ok: boolean;
    lines: string[];
  } | null>(null);
  const [passed, setPassed] = React.useState(false);
  const [attempts, setAttempts] = React.useState(0);
  const [incorrectCount, setIncorrectCount] = React.useState(0);
  const [hintsUsed, setHintsUsed] = React.useState(0);
  const startedAtRef = React.useRef<number>(0);

  React.useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const addNode = (type: BuilderNodeType, label: string) => {
    playFx("click");
    nodeUidRef.current += 1;
    const id = `n-${nodeUidRef.current}`;
    const lastNode = nodes[nodes.length - 1];
    const nextY = lastNode ? Math.min(440, lastNode.y + 82) : 24;
    const newNode: BuilderNode = {
      id,
      type,
      label,
      x: 180,
      y: nextY,
    };
    setNodes((prev) => [...prev, newNode]);
    if (lastNode) {
      setEdges((prev) => [
        ...prev,
        { id: `e-${lastNode.id}-${id}`, from: lastNode.id, to: id },
      ]);
    }
    setSelectedId(id);
    setValidationMsg(null);
  };

  const handleNodeClick = (nodeId: string) => {
    playFx("click");
    if (connectFromId) {
      if (connectFromId !== nodeId) {
        const exists = edges.some(
          (e) => e.from === connectFromId && e.to === nodeId
        );
        if (!exists) {
          setEdges((prev) => [
            ...prev,
            { id: `e-${connectFromId}-${nodeId}`, from: connectFromId, to: nodeId },
          ]);
        }
      }
      setConnectFromId(null);
      return;
    }
    setSelectedId(nodeId);
  };

  const handleDeleteNode = (nodeId: string) => {
    playFx("click");
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.from !== nodeId && e.to !== nodeId));
    if (selectedId === nodeId) setSelectedId(null);
    setValidationMsg(null);
  };

  const handleUpdateLabel = (nodeId: string, label: string) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, label } : n))
    );
  };

  const handleValidate = () => {
    setAttempts((a) => a + 1);
    const errors: string[] = [];

    const hasStart = nodes.some(
      (n) =>
        n.type === "terminator" &&
        (n.label.includes("เริ่ม") || n.label.toLowerCase().includes("start"))
    );
    const hasEnd = nodes.some(
      (n) =>
        n.type === "terminator" &&
        (n.label.includes("สิ้นสุด") ||
          n.label.includes("จบ") ||
          n.label.toLowerCase().includes("end"))
    );
    const processNodes = nodes.filter((n) => n.type === "process");

    if (!hasStart) errors.push("ยังไม่มีสัญลักษณ์ 'เริ่มต้น' (Terminator วงรี)");
    if (!hasEnd) errors.push("ยังไม่มีสัญลักษณ์ 'สิ้นสุด' (Terminator วงรี)");
    if (processNodes.length < 3) {
      errors.push("ควรมีขั้นตอนการล้างมือ (Process สี่เหลี่ยมผืนผ้า) อย่างน้อย 3 ขั้นตอน");
    }
    if (edges.length < nodes.length - 1) {
      errors.push("ยังมีบางกล่องที่ไม่ได้เชื่อมเส้นลูกศร (Flowline) ให้ครบ");
    }

    if (errors.length === 0) {
      playFx("win");
      onFeedbackMood("celebrate");
      setPassed(true);
      setValidationMsg({
        ok: true,
        lines: [
          "🎉 ยอดเยี่ยม! ผังงานขั้นตอนการล้างมือของคุณมีครบทั้งจุดเริ่มต้น, ขั้นตอน Process, การเชื่อมลูกศร และจุดสิ้นสุด!",
        ],
      });
    } else {
      playFx("err");
      onFeedbackMood("hint");
      setIncorrectCount((c) => c + 1);
      setValidationMsg({ ok: false, lines: errors });
    }
  };

  const handleFinish = () => {
    const elapsed = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );
    const penalty = Math.min(16, incorrectCount * 4 + hintsUsed * 3);
    const score = Math.max(24, 40 - penalty);

    onComplete({
      missionId: "mission-3",
      missionTitle: "Mission 3: นักออกแบบผังงานล้างมือ",
      score,
      maxScore: 40,
      correctCount: nodes.length,
      incorrectCount,
      attempts: Math.max(1, attempts),
      completionTime: elapsed,
      hintsUsed,
      wrongItems: incorrectCount > 0 ? ["การเชื่อมโยง/โครงสร้างผังงาน"] : [],
    });
  };

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <div className="rounded-3xl border-2 border-[#FFC83D] bg-white/95 p-5 shadow-xl backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-full bg-[#9865D8]/15 px-3 py-1 text-xs font-extrabold text-[#9865D8]">
            ภารกิจที่ 3 / 3 • คะแนนเต็ม 40 คะแนน
          </span>
          <h2 className="mt-1 text-lg font-black text-[#2463B7] sm:text-xl">
            🧼 นักออกแบบผังงานมือใหม่: ขั้นตอนการล้างมือ
          </h2>
          <p className="mt-0.5 text-sm font-medium text-slate-600">
            โจทย์: &ldquo;ออกแบบผังงานแสดงขั้นตอนการล้างมือ&rdquo; ให้มีจุดเริ่มต้น ขั้นตอนการล้างมืออย่างน้อย 3 ขั้นตอน เชื่อมลูกศรครบ และจุดสิ้นสุด
          </p>
        </div>

        <div className="flex items-center gap-1.5">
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
          <Button
            variant="outline"
            size="icon"
            onClick={() => setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))}
            aria-label="ซูมเข้า"
            className="rounded-2xl"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
            aria-label="ซูมออก"
            className="rounded-2xl"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowResetConfirm(true)}
            aria-label="รีเซ็ตผังงาน"
            className="rounded-2xl text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {showHint && (
        <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900">
          💡 คลิกเพิ่มขั้นตอนด่วนด้านซ้าย: เริ่มต้น → เปิดน้ำล้างมือ → ฟอกสบู่ให้ทั่ว → ล้างออกด้วยน้ำสะอาด → เช็ดมือให้แห้ง → สิ้นสุด (ระบบเชื่อมลูกศรให้อัตโนมัติ หรือกดปุ่ม &ldquo;เชื่อมลูกศร&rdquo; เองได้!)
        </div>
      )}

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-3">
          <p className="text-xs font-extrabold text-rose-900">
            ⚠️ ยืนยันการล้างกระดานผังงานทั้งหมดใช่หรือไม่?
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowResetConfirm(false)}
              className="rounded-xl"
            >
              ยกเลิก
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setNodes([
                  { id: "n-start", type: "terminator", label: "เริ่มต้น", x: 180, y: 24 },
                ]);
                setEdges([]);
                setSelectedId("n-start");
                setShowResetConfirm(false);
                setValidationMsg(null);
              }}
              className="rounded-xl bg-rose-600 text-white hover:bg-rose-700"
            >
              ยืนยันรีเซ็ต
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Toolbox */}
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-2xl border border-sky-200 bg-[#EAF6FF]/70 p-3">
            <p className="mb-2 text-xs font-extrabold text-[#2463B7]">
              🧰 กล่องสัญลักษณ์ผังงาน
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TOOLBOX_ITEMS.map((tool) => (
                <button
                  key={tool.type}
                  type="button"
                  onClick={() => addNode(tool.type, tool.defaultLabel)}
                  className="flex flex-col items-start rounded-2xl border-2 border-white bg-white p-2.5 text-left shadow-sm transition hover:border-[#49B9F5] cursor-pointer"
                >
                  <span
                    className="mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black text-white"
                    style={{ backgroundColor: tool.color }}
                  >
                    <Plus className="h-3 w-3" /> {tool.title}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600">
                    {tool.shape}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
            <p className="mb-2 text-xs font-extrabold text-emerald-800">
              ⚡ ขั้นตอนล้างมือสำเร็จรูป (แตะเพื่อวางลง Canvas)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESET_STEPS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => addNode(preset.type, preset.label)}
                  className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-emerald-100 cursor-pointer"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {selectedNode && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2">
              <p className="text-xs font-extrabold text-indigo-800">
                ✏️ แก้ไขกล่องที่เลือก
              </p>
              <input
                type="text"
                value={selectedNode.label}
                onChange={(e) =>
                  handleUpdateLabel(selectedNode.id, e.target.value)
                }
                className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#49B9F5]"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConnectFromId((prev) =>
                      prev === selectedNode.id ? null : selectedNode.id
                    )
                  }
                  className={cn(
                    "flex-1 rounded-xl text-xs font-bold",
                    connectFromId === selectedNode.id
                      ? "border-[#FF914D] bg-orange-100 text-orange-900"
                      : ""
                  )}
                >
                  <Link2 className="mr-1 h-3.5 w-3.5" />
                  {connectFromId === selectedNode.id
                    ? "คลิกกล่องปลายทาง..."
                    : "เชื่อมลูกศร"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDeleteNode(selectedNode.id)}
                  className="rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right Flowchart Canvas */}
        <div className="lg:col-span-8">
          <div className="relative h-[460px] w-full overflow-auto rounded-3xl border-2 border-dashed border-sky-300 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px] bg-white p-4">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                minHeight: Math.max(420, nodes.length * 88 + 40),
              }}
              className="relative mx-auto w-full max-w-md transition-transform"
            >
              {/* SVG Flowlines */}
              <svg className="pointer-events-none absolute inset-0 h-full w-full">
                {edges.map((edge) => {
                  const fromNode = nodes.find((n) => n.id === edge.from);
                  const toNode = nodes.find((n) => n.id === edge.to);
                  if (!fromNode || !toNode) return null;
                  const x1 = fromNode.x;
                  const y1 = fromNode.y + 46;
                  const x2 = toNode.x;
                  const y2 = toNode.y;
                  return (
                    <g key={edge.id}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#FF914D"
                        strokeWidth="3"
                      />
                      <polygon
                        points={`${x2 - 6},${y2 - 8} ${x2 + 6},${y2 - 8} ${x2},${y2}`}
                        fill="#FF914D"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Flowchart Nodes */}
              {nodes.map((node) => {
                const isSelected = selectedId === node.id;
                const isConnecting = connectFromId === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleNodeClick(node.id)}
                    style={{
                      left: node.x - 108,
                      top: node.y,
                    }}
                    className={cn(
                      "absolute flex h-[48px] w-[216px] items-center justify-center border-2 px-4 text-xs font-black shadow-md transition-all cursor-pointer",
                      node.type === "terminator"
                        ? "rounded-full border-[#38B77B] bg-emerald-50 text-emerald-900"
                        : node.type === "process"
                        ? "rounded-xl border-[#2463B7] bg-sky-50 text-[#2463B7]"
                        : node.type === "io"
                        ? "-skew-x-12 rounded-lg border-[#9865D8] bg-purple-50 text-purple-900"
                        : "rounded-xl border-[#FFC83D] bg-amber-50 text-amber-900",
                      isSelected && "ring-4 ring-[#FFC83D]/60",
                      isConnecting && "ring-4 ring-[#FF914D]"
                    )}
                  >
                    <span className={node.type === "io" ? "skew-x-12" : ""}>
                      {node.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {validationMsg && (
        <div
          className={cn(
            "mt-4 rounded-2xl border px-4 py-3 text-sm font-bold",
            validationMsg.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-orange-300 bg-orange-50 text-orange-900"
          )}
        >
          {validationMsg.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-xs font-bold text-slate-500">
          จำนวนบล็อก: {nodes.length} • เส้นลูกศร: {edges.length}
        </span>
        {!passed ? (
          <Button
            onClick={handleValidate}
            className="rounded-2xl bg-[#2463B7] px-6 font-black text-white shadow-md hover:bg-blue-700"
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" />
            ตรวจสอบผังงาน
          </Button>
        ) : (
          <Button
            onClick={handleFinish}
            className="rounded-2xl bg-gradient-to-r from-[#FFC83D] to-[#FF914D] px-6 font-black text-slate-900 shadow-md hover:opacity-95"
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            รับรางวัลและดูสรุปผล
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
