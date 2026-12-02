export type FlowchartNodeKind =
  | "start"
  | "input"
  | "process"
  | "decision"
  | "output"
  | "end";

export type FlowchartBlockOp =
  | { kind: "start" }
  | { kind: "end" }
  | { kind: "input"; varName: string }
  | { kind: "set"; varName: string; value: number }
  | { kind: "add"; varName: string; amount: number }
  | { kind: "sub"; varName: string; amount: number }
  | { kind: "mul"; varName: string; factor: number }
  | { kind: "sumVars"; targetVar: string; varA: string; varB: string }
  | {
      kind: "compare";
      varName: string;
      operator: ">=" | ">" | "<=" | "<" | "==";
      threshold: number;
    }
  | { kind: "output"; message: string; includeVar?: string };

export interface FlowchartBlockItem {
  id: string;
  nodeKind: FlowchartNodeKind;
  label: string;
  shortLabel: string;
  op: FlowchartBlockOp;
  isDistractor?: boolean;
}

export interface FlowchartSlotDef {
  id: string;
  /** Expected visual role hint shown on empty slot */
  expectedKind: FlowchartNodeKind;
  /** Position on 3D holographic board (col: -2..2, row: 0..5) */
  gridX: number;
  gridZ: number;
  /** Next slot ID for linear nodes */
  nextSlotId?: string;
  /** Branch slot IDs for decision nodes */
  yesSlotId?: string;
  noSlotId?: string;
  /** Locked pre-filled block ID (e.g. Start/End in easier stages) */
  lockedBlockId?: string;
  slotLabel: string;
}

export interface FlowchartTestCase {
  id: string;
  label: string;
  inputs: Record<string, number>;
  expectedOutput: string;
}

export interface FlowchartMissionTheme {
  skyHex: string;
  platformHex: string;
  gridHex: string;
  accentHex: string;
  glowHex: string;
}

export interface FlowchartMissionLevel {
  id: number;
  title: string;
  difficulty: "เริ่มต้น" | "ปานกลาง" | "ท้าทาย";
  conceptTag: string;
  skillId: string;
  scenario: string;
  analysisPoints: string[];
  hint: string;
  slots: FlowchartSlotDef[];
  palette: FlowchartBlockItem[];
  starterPlacements: Record<string, string>;
  solutionPlacements: Record<string, string>;
  testCases: FlowchartTestCase[];
  theme: FlowchartMissionTheme;
}

export interface FlowchartTraceFrame {
  stepIndex: number;
  slotId: string;
  blockId: string | null;
  branchTaken?: "yes" | "no";
  status: "running" | "passed" | "error";
  message: string;
  variables: Record<string, number>;
}

export interface FlowchartTestCaseRun {
  testCase: FlowchartTestCase;
  passed: boolean;
  actualOutput: string | null;
  errorMessage: string | null;
  errorSlotId: string | null;
  frames: FlowchartTraceFrame[];
}

export interface FlowchartMissionRunResult {
  allPassed: boolean;
  passedCount: number;
  totalTests: number;
  caseResults: FlowchartTestCaseRun[];
  score: number;
  ratingStars: 0 | 1 | 2 | 3;
  medal: "gold" | "silver" | "bronze" | null;
  xpEarned: number;
  coinsEarned: number;
  summaryMessage: string;
}

export const NODE_KIND_META: Record<
  FlowchartNodeKind,
  {
    label: string;
    shapeName: string;
    emoji: string;
    colorHex: string;
    badgeClass: string;
  }
> = {
  start: {
    label: "เริ่มต้น",
    shapeName: "วงรี (Terminator)",
    emoji: "🟢",
    colorHex: "#10b981",
    badgeClass: "bg-emerald-500 text-white",
  },
  input: {
    label: "รับข้อมูล",
    shapeName: "สี่เหลี่ยมด้านขนาน",
    emoji: "📥",
    colorHex: "#06b6d4",
    badgeClass: "bg-cyan-500 text-white",
  },
  process: {
    label: "ประมวลผล",
    shapeName: "สี่เหลี่ยมผืนผ้า",
    emoji: "⚙️",
    colorHex: "#3b82f6",
    badgeClass: "bg-blue-500 text-white",
  },
  decision: {
    label: "ตัดสินใจ",
    shapeName: "สี่เหลี่ยมขนมเปียกปูน",
    emoji: "◇",
    colorHex: "#f59e0b",
    badgeClass: "bg-amber-500 text-white",
  },
  output: {
    label: "แสดงผล",
    shapeName: "สี่เหลี่ยมด้านขนาน",
    emoji: "📤",
    colorHex: "#8b5cf6",
    badgeClass: "bg-violet-500 text-white",
  },
  end: {
    label: "สิ้นสุด",
    shapeName: "วงรี (Terminator)",
    emoji: "🏁",
    colorHex: "#f43f5e",
    badgeClass: "bg-rose-500 text-white",
  },
};

function runSingleTestCase(
  level: FlowchartMissionLevel,
  placements: Record<string, string>,
  testCase: FlowchartTestCase
): FlowchartTestCaseRun {
  const slotMap = new Map(level.slots.map((s) => [s.id, s]));
  const blockMap = new Map(level.palette.map((b) => [b.id, b]));
  const startSlot = level.slots[0];

  if (!startSlot) {
    return {
      testCase,
      passed: false,
      actualOutput: null,
      errorMessage: "ไม่พบจุดเริ่มต้นของผังงาน",
      errorSlotId: null,
      frames: [],
    };
  }

  const variables: Record<string, number> = { ...testCase.inputs };
  const frames: FlowchartTraceFrame[] = [];
  let currentSlotId: string | undefined = startSlot.id;
  let actualOutput: string | null = null;
  let guard = 0;

  while (currentSlotId && guard < 30) {
    guard += 1;
    const slot = slotMap.get(currentSlotId);
    if (!slot) break;

    const placedBlockId = slot.lockedBlockId ?? placements[slot.id] ?? null;
    if (!placedBlockId) {
      const msg = `ช่อง "${slot.slotLabel}" ยังว่างอยู่ กรุณาวางสัญลักษณ์ผังงาน`;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: null,
        status: "error",
        message: msg,
        variables: { ...variables },
      });
      return {
        testCase,
        passed: false,
        actualOutput,
        errorMessage: msg,
        errorSlotId: slot.id,
        frames,
      };
    }

    const block = blockMap.get(placedBlockId);
    if (!block) {
      const msg = `ไม่พบคำสั่งที่วางในช่อง "${slot.slotLabel}"`;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: placedBlockId,
        status: "error",
        message: msg,
        variables: { ...variables },
      });
      return {
        testCase,
        passed: false,
        actualOutput,
        errorMessage: msg,
        errorSlotId: slot.id,
        frames,
      };
    }

    if (block.nodeKind !== slot.expectedKind) {
      const expectedMeta = NODE_KIND_META[slot.expectedKind];
      const msg = `สัญลักษณ์ในช่อง "${slot.slotLabel}" ไม่ตรงประเภท (ควรใช้ ${expectedMeta.emoji} ${expectedMeta.label})`;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "error",
        message: msg,
        variables: { ...variables },
      });
      return {
        testCase,
        passed: false,
        actualOutput,
        errorMessage: msg,
        errorSlotId: slot.id,
        frames,
      };
    }

    const op = block.op;
    if (op.kind === "start") {
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: "🟢 เริ่มต้นการทำงานของผังงาน",
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "input") {
      const val = variables[op.varName] ?? 0;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `📥 รับค่า ${op.varName} = ${val}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "set") {
      variables[op.varName] = op.value;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `⚙️ กำหนดค่า ${op.varName} = ${op.value}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "add") {
      variables[op.varName] = (variables[op.varName] ?? 0) + op.amount;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `⚙️ คำนวณ ${op.varName} + ${op.amount} = ${variables[op.varName]}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "sub") {
      variables[op.varName] = (variables[op.varName] ?? 0) - op.amount;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `⚙️ คำนวณ ${op.varName} - ${op.amount} = ${variables[op.varName]}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "mul") {
      variables[op.varName] = (variables[op.varName] ?? 0) * op.factor;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `⚙️ คำนวณ ${op.varName} × ${op.factor} = ${variables[op.varName]}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "sumVars") {
      variables[op.targetVar] =
        (variables[op.varA] ?? 0) + (variables[op.varB] ?? 0);
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `⚙️ รวมค่า ${op.targetVar} = ${variables[op.targetVar]}`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "compare") {
      const lhs = variables[op.varName] ?? 0;
      let matched = false;
      if (op.operator === ">=") matched = lhs >= op.threshold;
      else if (op.operator === ">") matched = lhs > op.threshold;
      else if (op.operator === "<=") matched = lhs <= op.threshold;
      else if (op.operator === "<") matched = lhs < op.threshold;
      else if (op.operator === "==") matched = lhs === op.threshold;

      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        branchTaken: matched ? "yes" : "no",
        status: "running",
        message: `◇ ตรวจ ${op.varName} (${lhs}) ${op.operator} ${op.threshold} → ${
          matched ? "ใช่ (Yes)" : "ไม่ใช่ (No)"
        }`,
        variables: { ...variables },
      });
      currentSlotId = matched ? slot.yesSlotId : slot.noSlotId;
    } else if (op.kind === "output") {
      actualOutput = op.includeVar
        ? `${op.message} (${variables[op.includeVar] ?? 0})`
        : op.message;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: "running",
        message: `📤 แสดงผล: "${actualOutput}"`,
        variables: { ...variables },
      });
      currentSlotId = slot.nextSlotId;
    } else if (op.kind === "end") {
      const passed = actualOutput === testCase.expectedOutput;
      frames.push({
        stepIndex: frames.length,
        slotId: slot.id,
        blockId: block.id,
        status: passed ? "passed" : "error",
        message: passed
          ? `🏁 จบการทำงาน — ผลลัพธ์ "${actualOutput}" ถูกต้อง!`
          : `❌ ผลลัพธ์ได้ "${actualOutput ?? "ไม่มีผลลัพธ์"}" แต่โจทย์ต้องการ "${testCase.expectedOutput}"`,
        variables: { ...variables },
      });
      return {
        testCase,
        passed,
        actualOutput,
        errorMessage: passed
          ? null
          : `กรณีทดสอบ "${testCase.label}": ได้ "${actualOutput ?? "ว่าง"}" แต่ควรได้ "${testCase.expectedOutput}"`,
        errorSlotId: passed ? null : slot.id,
        frames,
      };
    }
  }

  return {
    testCase,
    passed: false,
    actualOutput,
    errorMessage: "ผังงานไม่จบที่จุดสิ้นสุด (End)",
    errorSlotId: currentSlotId ?? null,
    frames,
  };
}

export function runFlowchartMission(
  level: FlowchartMissionLevel,
  placements: Record<string, string>,
  attempts = 1,
  hintsUsed = 0
): FlowchartMissionRunResult {
  const caseResults = level.testCases.map((tc) =>
    runSingleTestCase(level, placements, tc)
  );
  const passedCount = caseResults.filter((r) => r.passed).length;
  const totalTests = caseResults.length;
  const allPassed = passedCount === totalTests && totalTests > 0;

  let score = Math.round((passedCount / Math.max(1, totalTests)) * 60);
  let ratingStars: 0 | 1 | 2 | 3 = 0;
  let medal: "gold" | "silver" | "bronze" | null = null;
  let xpEarned = 0;
  let coinsEarned = 0;

  if (allPassed) {
    const efficiencyPenalty =
      Math.max(0, attempts - 1) * 5 + Math.max(0, hintsUsed) * 8;
    score = Math.max(70, 100 - efficiencyPenalty);
    if (score >= 90) {
      ratingStars = 3;
      medal = "gold";
      xpEarned = 55;
      coinsEarned = 30;
    } else if (score >= 80) {
      ratingStars = 2;
      medal = "silver";
      xpEarned = 42;
      coinsEarned = 22;
    } else {
      ratingStars = 1;
      medal = "bronze";
      xpEarned = 30;
      coinsEarned = 15;
    }
  }

  const firstErr = caseResults.find((r) => !r.passed)?.errorMessage;
  const summaryMessage = allPassed
    ? `🎉 ผ่านครบทั้ง ${totalTests}/${totalTests} กรณีทดสอบ! ได้คะแนน ${score}/100`
    : firstErr ?? `ผ่าน ${passedCount}/${totalTests} กรณีทดสอบ ลองตรวจสอบเงื่อนไขและแก้ไขดูนะ`;

  return {
    allPassed,
    passedCount,
    totalTests,
    caseResults,
    score,
    ratingStars,
    medal,
    xpEarned,
    coinsEarned,
    summaryMessage,
  };
}
