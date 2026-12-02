export type MazeDirection = 0 | 1 | 2 | 3; // 0: North, 1: East, 2: South, 3: West

export type MazeTile = "." | "#" | "S" | "G" | "*" | "X" | "T" | "L" | "P";

export type MazeActionType = "forward" | "turn-right" | "turn-left";

export type MazeConditionType =
  | "wall-ahead"
  | "path-ahead"
  | "path-right"
  | "path-left"
  | "star-ahead"
  | "hazard-ahead";

export type MazeCommandBlock =
  | {
      id: string;
      type: "action";
      action: MazeActionType;
    }
  | {
      id: string;
      type: "decision";
      condition: MazeConditionType;
      yesBranch: MazeCommandBlock[];
      noBranch: MazeCommandBlock[];
    }
  | {
      id: string;
      type: "repeat";
      mode: "count" | "until-goal";
      count: number;
      body: MazeCommandBlock[];
    };

export interface MazeTheme3D {
  skyHex: string;
  floorLightHex: string;
  floorDarkHex: string;
  wallHex: string;
  wallCapHex: string;
  accentHex: string;
}

export interface MazeLevelDef {
  id: number;
  title: string;
  conceptTag: string;
  skillId: string;
  difficulty: "ง่าย" | "ปานกลาง" | "ยาก";
  mission: string;
  hint: string;
  parBlocks: number;
  startDir: MazeDirection;
  grid: string[];
  theme: MazeTheme3D;
  starterBlocks: MazeCommandBlock[];
  solutionBlocks: MazeCommandBlock[];
}

export interface MazeExecutionFrame {
  stepIndex: number;
  activeBlockId: string | null;
  branchTaken?: "yes" | "no";
  row: number;
  col: number;
  dir: MazeDirection;
  collectedStars: string[];
  status:
    | "running"
    | "won"
    | "crashed-wall"
    | "crashed-hazard"
    | "out-of-steps"
    | "incomplete";
  message: string;
}

export interface MazeRunResult {
  won: boolean;
  status: MazeExecutionFrame["status"];
  frames: MazeExecutionFrame[];
  starsCollected: number;
  totalStars: number;
  blocksUsed: number;
  parBlocks: number;
  ratingStars: 0 | 1 | 2 | 3;
  score: number;
  xpEarned: number;
  coinsEarned: number;
  medal: "gold" | "silver" | "bronze" | null;
  finalMessage: string;
}

export const CONDITION_META: Record<
  MazeConditionType,
  { label: string; shortLabel: string; emoji: string }
> = {
  "wall-ahead": {
    label: "ด้านหน้ามีกำแพง?",
    shortLabel: "หน้ามีกำแพง?",
    emoji: "🧱",
  },
  "path-ahead": {
    label: "ด้านหน้าเป็นทางเดิน?",
    shortLabel: "หน้าเดินได้?",
    emoji: "🟢",
  },
  "path-right": {
    label: "ด้านขวาเปิดทาง?",
    shortLabel: "ขวาเดินได้?",
    emoji: "↪️",
  },
  "path-left": {
    label: "ด้านซ้ายเปิดทาง?",
    shortLabel: "ซ้ายเดินได้?",
    emoji: "↩️",
  },
  "star-ahead": {
    label: "ด้านหน้ามีดาว?",
    shortLabel: "หน้ามีดาว?",
    emoji: "⭐",
  },
  "hazard-ahead": {
    label: "ด้านหน้ามีกับดัก?",
    shortLabel: "หน้ามีกับดัก?",
    emoji: "🔥",
  },
};

export const ACTION_META: Record<
  MazeActionType,
  { label: string; emoji: string; colorClass: string }
> = {
  forward: {
    label: "เดินหน้า",
    emoji: "⬆️",
    colorClass: "bg-sky-500 text-white",
  },
  "turn-right": {
    label: "เลี้ยวขวา",
    emoji: "↪️",
    colorClass: "bg-indigo-500 text-white",
  },
  "turn-left": {
    label: "เลี้ยวซ้าย",
    emoji: "↩️",
    colorClass: "bg-violet-500 text-white",
  },
};

const DIR_DELTA: Record<MazeDirection, { dr: number; dc: number }> = {
  0: { dr: -1, dc: 0 }, // N
  1: { dr: 0, dc: 1 }, // E
  2: { dr: 1, dc: 0 }, // S
  3: { dr: 0, dc: -1 }, // W
};

const MAX_EXECUTION_STEPS = 300;

export function starKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseLevelGrid(level: MazeLevelDef): {
  rows: number;
  cols: number;
  start: { row: number; col: number };
  goal: { row: number; col: number };
  stars: Array<{ row: number; col: number; key: string }>;
} {
  const rows = level.grid.length;
  const cols = level.grid[0]?.length ?? 0;
  let start = { row: 0, col: 0 };
  let goal = { row: rows - 1, col: cols - 1 };
  const stars: Array<{ row: number; col: number; key: string }> = [];

  for (let r = 0; r < rows; r += 1) {
    const line = level.grid[r] ?? "";
    for (let c = 0; c < cols; c += 1) {
      const ch = line[c];
      if (ch === "S") start = { row: r, col: c };
      if (ch === "G") goal = { row: r, col: c };
      if (ch === "*") stars.push({ row: r, col: c, key: starKey(r, c) });
    }
  }

  return { rows, cols, start, goal, stars };
}

export function countCommandBlocks(blocks: MazeCommandBlock[]): number {
  let total = 0;
  for (const block of blocks) {
    total += 1;
    if (block.type === "decision") {
      total += countCommandBlocks(block.yesBranch);
      total += countCommandBlocks(block.noBranch);
    } else if (block.type === "repeat") {
      total += countCommandBlocks(block.body);
    }
  }
  return total;
}

function getTileAt(level: MazeLevelDef, row: number, col: number): MazeTile | null {
  if (row < 0 || row >= level.grid.length) return null;
  const line = level.grid[row];
  if (!line || col < 0 || col >= line.length) return null;
  return line[col] as MazeTile;
}

function isWallLike(tile: MazeTile | null): boolean {
  return tile === null || tile === "#" || tile === "P";
}

function isHazardTile(tile: MazeTile | null): boolean {
  return tile === "X" || tile === "T" || tile === "L";
}

function isWalkableSafe(tile: MazeTile | null): boolean {
  return !isWallLike(tile) && !isHazardTile(tile);
}

function evaluateCondition(
  condition: MazeConditionType,
  level: MazeLevelDef,
  row: number,
  col: number,
  dir: MazeDirection,
  collectedStars: Set<string>
): boolean {
  const aheadDelta = DIR_DELTA[dir];
  const aheadRow = row + aheadDelta.dr;
  const aheadCol = col + aheadDelta.dc;
  const aheadTile = getTileAt(level, aheadRow, aheadCol);

  if (condition === "wall-ahead") {
    return isWallLike(aheadTile);
  }
  if (condition === "hazard-ahead") {
    return isHazardTile(aheadTile);
  }
  if (condition === "path-ahead") {
    return isWalkableSafe(aheadTile);
  }
  if (condition === "star-ahead") {
    return (
      aheadTile === "*" && !collectedStars.has(starKey(aheadRow, aheadCol))
    );
  }
  if (condition === "path-right") {
    const rightDir = ((dir + 1) % 4) as MazeDirection;
    const d = DIR_DELTA[rightDir];
    return isWalkableSafe(getTileAt(level, row + d.dr, col + d.dc));
  }
  if (condition === "path-left") {
    const leftDir = ((dir + 3) % 4) as MazeDirection;
    const d = DIR_DELTA[leftDir];
    return isWalkableSafe(getTileAt(level, row + d.dr, col + d.dc));
  }
  return false;
}

export function runMazeProgram(
  level: MazeLevelDef,
  blocks: MazeCommandBlock[]
): MazeRunResult {
  const parsed = parseLevelGrid(level);
  const totalStars = parsed.stars.length;
  const blocksUsed = countCommandBlocks(blocks);

  let row = parsed.start.row;
  let col = parsed.start.col;
  let dir: MazeDirection = level.startDir;
  const collected = new Set<string>();
  let steps = 0;
  let stoppedStatus: MazeExecutionFrame["status"] | null = null;
  let stoppedMessage = "";

  const frames: MazeExecutionFrame[] = [
    {
      stepIndex: 0,
      activeBlockId: null,
      row,
      col,
      dir,
      collectedStars: [],
      status: "running",
      message: "พร้อมออกเดินทาง!",
    },
  ];

  const isWinState = () =>
    row === parsed.goal.row &&
    col === parsed.goal.col &&
    collected.size >= totalStars;

  const pushFrame = (
    activeBlockId: string | null,
    status: MazeExecutionFrame["status"],
    message: string,
    branchTaken?: "yes" | "no"
  ) => {
    frames.push({
      stepIndex: frames.length,
      activeBlockId,
      ...(branchTaken ? { branchTaken } : {}),
      row,
      col,
      dir,
      collectedStars: Array.from(collected),
      status,
      message,
    });
  };

  const executeList = (list: MazeCommandBlock[]) => {
    for (const block of list) {
      if (stoppedStatus) return;

      if (steps >= MAX_EXECUTION_STEPS) {
        stoppedStatus = "out-of-steps";
        stoppedMessage = "วนซ้ำเกิน 300 ขั้นตอน — ลองตรวจเงื่อนไขหรือจำนวนรอบ";
        pushFrame(block.id, "out-of-steps", stoppedMessage);
        return;
      }

      if (block.type === "action") {
        steps += 1;

        if (block.action === "turn-right") {
          dir = ((dir + 1) % 4) as MazeDirection;
          pushFrame(block.id, "running", "↪️ เลี้ยวขวา");
        } else if (block.action === "turn-left") {
          dir = ((dir + 3) % 4) as MazeDirection;
          pushFrame(block.id, "running", "↩️ เลี้ยวซ้าย");
        } else {
          const delta = DIR_DELTA[dir];
          const nextRow = row + delta.dr;
          const nextCol = col + delta.dc;
          const nextTile = getTileAt(level, nextRow, nextCol);

          if (isWallLike(nextTile)) {
            stoppedStatus = "crashed-wall";
            stoppedMessage =
              nextTile === "P"
                ? "🪨 ชนหินคริสตัลขวางทาง! ลองเลี้ยวอ้อมหลบ"
                : "💥 ชนกำแพง! ลองใช้เงื่อนไขเช็กด้านหน้าก่อนเดิน";
            pushFrame(block.id, "crashed-wall", stoppedMessage);
            return;
          }

          row = nextRow;
          col = nextCol;

          if (isHazardTile(nextTile)) {
            stoppedStatus = "crashed-hazard";
            stoppedMessage =
              nextTile === "T"
                ? "⚠️ โดนกับดักหนามคริสตัล! ลองใช้เงื่อนไขหลบกับดัก"
                : nextTile === "L"
                ? "⚡ ชนแผงเลเซอร์! ลองเช็กเงื่อนไขด้านหน้ามีกับดัก"
                : "🔥 เหยียบบ่อลาวา! ลองเช็กเงื่อนไขหลบกับดัก";
            pushFrame(block.id, "crashed-hazard", stoppedMessage);
            return;
          }

          let msg = "⬆️ เดินหน้า";
          if (nextTile === "*") {
            const key = starKey(row, col);
            if (!collected.has(key)) {
              collected.add(key);
              msg = `⭐ เก็บดาวได้แล้ว! (${collected.size}/${totalStars})`;
            }
          }

          if (isWinState()) {
            stoppedStatus = "won";
            stoppedMessage = "🎉 ภารกิจสำเร็จ! ถึงเส้นชัยและเก็บดาวครบแล้ว";
            pushFrame(block.id, "won", stoppedMessage);
            return;
          }

          pushFrame(block.id, "running", msg);
        }
      } else if (block.type === "decision") {
        steps += 1;
        const matched = evaluateCondition(
          block.condition,
          level,
          row,
          col,
          dir,
          collected
        );
        const condMeta = CONDITION_META[block.condition];
        pushFrame(
          block.id,
          "running",
          `◇ ${condMeta.shortLabel} → ${matched ? "ใช่ (Yes)" : "ไม่ใช่ (No)"}`,
          matched ? "yes" : "no"
        );
        executeList(matched ? block.yesBranch : block.noBranch);
      } else if (block.type === "repeat") {
        if (block.body.length === 0) {
          steps += 1;
          pushFrame(block.id, "running", "🔁 บล็อกทำซ้ำยังว่างอยู่");
          continue;
        }

        if (block.mode === "count") {
          const iterations = Math.max(1, Math.min(25, Math.floor(block.count)));
          for (let i = 0; i < iterations; i += 1) {
            if (stoppedStatus) return;
            if (steps >= MAX_EXECUTION_STEPS) {
              stoppedStatus = "out-of-steps";
              stoppedMessage = "วนซ้ำเกิน 300 ขั้นตอน — ลองลดจำนวนรอบ";
              pushFrame(block.id, "out-of-steps", stoppedMessage);
              return;
            }
            executeList(block.body);
          }
        } else {
          // repeat until goal
          let guard = 0;
          while (!stoppedStatus && !isWinState() && guard < MAX_EXECUTION_STEPS) {
            guard += 1;
            const stepsBefore = steps;
            executeList(block.body);
            if (steps === stepsBefore) break;
          }
        }
      }
    }
  };

  executeList(blocks);

  if (!stoppedStatus) {
    if (isWinState()) {
      stoppedStatus = "won";
      stoppedMessage = "🎉 ภารกิจสำเร็จ!";
      pushFrame(null, "won", stoppedMessage);
    } else if (row === parsed.goal.row && col === parsed.goal.col) {
      stoppedStatus = "incomplete";
      stoppedMessage = `ถึงประตูแล้ว แต่ยังเก็บดาวไม่ครบ (${collected.size}/${totalStars} ⭐)`;
      pushFrame(null, "incomplete", stoppedMessage);
    } else {
      stoppedStatus = "incomplete";
      stoppedMessage = "คำสั่งจบแล้ว แต่หุ่นยนต์ยังไม่ถึงเส้นชัย";
      pushFrame(null, "incomplete", stoppedMessage);
    }
  }

  const won = stoppedStatus === "won";
  let ratingStars: 0 | 1 | 2 | 3 = 0;
  let medal: "gold" | "silver" | "bronze" | null = null;
  let score = Math.round((collected.size / Math.max(1, totalStars)) * 40);
  let xpEarned = 0;
  let coinsEarned = 0;

  if (won) {
    if (blocksUsed <= level.parBlocks) {
      ratingStars = 3;
      medal = "gold";
      score = 100;
      xpEarned = 45;
      coinsEarned = 25;
    } else if (blocksUsed <= level.parBlocks + 2) {
      ratingStars = 2;
      medal = "silver";
      score = 85;
      xpEarned = 35;
      coinsEarned = 18;
    } else {
      ratingStars = 1;
      medal = "bronze";
      score = 70;
      xpEarned = 25;
      coinsEarned = 12;
    }
  }

  return {
    won,
    status: stoppedStatus,
    frames,
    starsCollected: collected.size,
    totalStars,
    blocksUsed,
    parBlocks: level.parBlocks,
    ratingStars,
    score,
    xpEarned,
    coinsEarned,
    medal,
    finalMessage: stoppedMessage,
  };
}
