import type { MazeCommandBlock, MazeLevelDef } from "@/lib/logic-maze-engine";

function act(
  id: string,
  action: "forward" | "turn-right" | "turn-left"
): MazeCommandBlock {
  return { id, type: "action", action };
}

function repCount(
  id: string,
  count: number,
  body: MazeCommandBlock[]
): MazeCommandBlock {
  return { id, type: "repeat", mode: "count", count, body };
}

function repUntil(id: string, body: MazeCommandBlock[]): MazeCommandBlock {
  return { id, type: "repeat", mode: "until-goal", count: 1, body };
}

function dec(
  id: string,
  condition:
    | "wall-ahead"
    | "path-ahead"
    | "path-right"
    | "path-left"
    | "star-ahead"
    | "hazard-ahead",
  yesBranch: MazeCommandBlock[],
  noBranch: MazeCommandBlock[]
): MazeCommandBlock {
  return { id, type: "decision", condition, yesBranch, noBranch };
}

export const LOGIC_MAZE_LEVELS: MazeLevelDef[] = [
  // =========================================================================
  // 🟢 ระดับง่าย (ด่าน 1–3): เดินหน้า → เลี้ยวขวา → ทำซ้ำพื้นฐาน (เส้นทางยาวขึ้น)
  // =========================================================================
  {
    id: 1,
    title: "สะพานข้ามบ่อลาวา",
    conceptTag: "คำสั่งพื้นฐาน",
    skillId: "algorithm-design",
    difficulty: "ง่าย",
    mission: "เดินตรง 4 ก้าวข้ามสะพานยาวเหนือบ่อลาวา เก็บดาว 2 ดวง",
    hint: "แตะ ⬆️ เดินหน้า 4 ครั้ง (หรือใช้ Loop 4 รอบ) แล้วกด ▶ Run!",
    parBlocks: 4,
    startDir: 1,
    grid: [
      "#######",
      "#XXXXX#",
      "#S*.*G#",
      "#XXXXX#",
      "#######",
    ],
    theme: {
      skyHex: "#e0f2fe",
      floorLightHex: "#ffffff",
      floorDarkHex: "#e2e8f0",
      wallHex: "#0ea5e9",
      wallCapHex: "#7dd3fc",
      accentHex: "#38bdf8",
    },
    starterBlocks: [act("s1-a1", "forward")],
    solutionBlocks: [
      act("sol1-a1", "forward"),
      act("sol1-a2", "forward"),
      act("sol1-a3", "forward"),
      act("sol1-a4", "forward"),
    ],
  },
  {
    id: 2,
    title: "ทางโค้งหลบหนามคริสตัล",
    conceptTag: "เดินหน้า + เลี้ยวขวา",
    skillId: "algorithm-design",
    difficulty: "ง่าย",
    mission: "เดินตรง 3 ก้าว แล้วเลี้ยวขวาเดินต่ออีก 3 ก้าวหลบหนามเก็บดาว 2 ดวง",
    hint: "เดินหน้า 3 ครั้ง → เลี้ยวขวา → เดินหน้า 3 ครั้ง (ใช้ Loop ลดบล็อกก็ได้!)",
    parBlocks: 7,
    startDir: 1,
    grid: [
      "#######",
      "#S*..T#",
      "#TTT.T#",
      "#TTT*T#",
      "#TTTGT#",
      "#######",
    ],
    theme: {
      skyHex: "#dcfce7",
      floorLightHex: "#ffffff",
      floorDarkHex: "#bbf7d0",
      wallHex: "#10b981",
      wallCapHex: "#6ee7b7",
      accentHex: "#34d399",
    },
    starterBlocks: [],
    solutionBlocks: [
      act("sol2-a1", "forward"),
      act("sol2-a2", "forward"),
      act("sol2-a3", "forward"),
      act("sol2-a4", "turn-right"),
      act("sol2-a5", "forward"),
      act("sol2-a6", "forward"),
      act("sol2-a7", "forward"),
    ],
  },
  {
    id: 3,
    title: "อุโมงค์เลเซอร์ 9 ก้าว ⚡",
    conceptTag: "Repeat พื้นฐาน",
    skillId: "algorithm-design",
    difficulty: "ง่าย",
    mission: "เดินตรง 9 ก้าวผ่านอุโมงค์เลเซอร์ยาว เก็บดาว 4 ดวงด้วย Loop",
    hint: "ใช้ 🔁 ทำซ้ำ 9 รอบ แล้วใส่ ⬆️ เดินหน้า ข้างใน (แค่ 2 บล็อก!)",
    parBlocks: 2,
    startDir: 1,
    grid: [
      "############",
      "#LLXLLLLXLL#",
      "#S.*.*.*.*G#",
      "#LLXLLLLXLL#",
      "############",
    ],
    theme: {
      skyHex: "#ede9fe",
      floorLightHex: "#ffffff",
      floorDarkHex: "#ddd6fe",
      wallHex: "#7c3aed",
      wallCapHex: "#c4b5fd",
      accentHex: "#8b5cf6",
    },
    starterBlocks: [repCount("s3-r1", 5, [act("s3-a1", "forward")])],
    solutionBlocks: [repCount("sol3-r1", 9, [act("sol3-a1", "forward")])],
  },

  // =========================================================================
  // 🟡 ระดับปานกลาง (ด่าน 4–7): ลูปซ้อน → บันไดยาว → Decision ◇ → เกลียวใหญ่ 9×9
  // =========================================================================
  {
    id: 4,
    title: "อ้อมป้อมหินคริสตัล 🪨",
    conceptTag: "Nested Loop",
    skillId: "algorithm-design",
    difficulty: "ปานกลาง",
    mission: "เดินอ้อมป้อมหินคริสตัลและหนาม 3 ด้าน (12 ก้าว) เก็บดาว 3 ดวง",
    hint: "ใช้ 🔁 ทำซ้ำ 3 รอบ: [ทำซ้ำ 4 รอบ (เดินหน้า), เลี้ยวขวา]",
    parBlocks: 4,
    startDir: 1,
    grid: [
      "#######",
      "#S.*..#",
      "#PPTP.#",
      "#P.T.*#",
      "#PTPP.#",
      "#G.*..#",
      "#######",
    ],
    theme: {
      skyHex: "#e0e7ff",
      floorLightHex: "#ffffff",
      floorDarkHex: "#c7d2fe",
      wallHex: "#4f46e5",
      wallCapHex: "#818cf8",
      accentHex: "#6366f1",
    },
    starterBlocks: [],
    solutionBlocks: [
      repCount("sol4-r1", 3, [
        repCount("sol4-r2", 4, [act("sol4-a1", "forward")]),
        act("sol4-a2", "turn-right"),
      ]),
    ],
  },
  {
    id: 5,
    title: "บันไดหนามและลาวา 5 ขั้น",
    conceptTag: "Pattern Loop",
    skillId: "pattern-recognition",
    difficulty: "ปานกลาง",
    mission: "ไต่บันไดซิกแซกยาว 5 ขั้นหลบหนาม หิน และลาวา เก็บดาว 5 ดวง",
    hint: "ทำซ้ำ 5 รอบ: เดินหน้า → เลี้ยวขวา → เดินหน้า → เลี้ยวซ้าย",
    parBlocks: 5,
    startDir: 1,
    grid: [
      "########",
      "#S*T####",
      "#X.*P###",
      "##T.*X##",
      "###P.*T#",
      "####X.*#",
      "#####PG#",
      "########",
    ],
    theme: {
      skyHex: "#fef3c7",
      floorLightHex: "#ffffff",
      floorDarkHex: "#fde68a",
      wallHex: "#d97706",
      wallCapHex: "#fcd34d",
      accentHex: "#f59e0b",
    },
    starterBlocks: [],
    solutionBlocks: [
      repCount("sol5-r1", 5, [
        act("sol5-a1", "forward"),
        act("sol5-a2", "turn-right"),
        act("sol5-a3", "forward"),
        act("sol5-a4", "turn-left"),
      ]),
    ],
  },
  {
    id: 6,
    title: "ค่ายเลเซอร์วนรอบ Decision ◇",
    conceptTag: "Decision (Yes / No)",
    skillId: "logic-reasoning",
    difficulty: "ปานกลาง",
    mission: "วนรอบค่ายเลเซอร์ระยะทาง 20 ก้าว หากเจอกำแพงให้เลี้ยวขวา เก็บดาว 5 ดวง",
    hint: "ใช้ ♾️ ทำซ้ำจนถึงเส้นชัย → ◇ ด้านหน้ามีกำแพง? (ใช่: เลี้ยวขวา / ไม่ใช่: เดินหน้า)",
    parBlocks: 4,
    startDir: 1,
    grid: [
      "##########",
      "#S.*..*..#",
      "#PLPLPLP.#",
      "#G#LLLLP*#",
      "#.#PLPLP.#",
      "#..*..*..#",
      "##########",
    ],
    theme: {
      skyHex: "#fce7f3",
      floorLightHex: "#ffffff",
      floorDarkHex: "#fbcfe8",
      wallHex: "#db2777",
      wallCapHex: "#f9a8d4",
      accentHex: "#ec4899",
    },
    starterBlocks: [
      repUntil("s6-u1", [
        dec("s6-d1", "wall-ahead", [act("s6-a1", "turn-right")], []),
      ]),
    ],
    solutionBlocks: [
      repUntil("sol6-u1", [
        dec(
          "sol6-d1",
          "wall-ahead",
          [act("sol6-a1", "turn-right")],
          [act("sol6-a2", "forward")]
        ),
      ]),
    ],
  },
  {
    id: 7,
    title: "เกลียวหินคริสตัลมรกต 9×9",
    conceptTag: "Spiral Decision Loop",
    skillId: "logic-reasoning",
    difficulty: "ปานกลาง",
    mission: "วนเข้าเกลียวหินคริสตัล 30 ก้าว เก็บดาว 7 ดวงสู่ใจกลางเขาวงกต",
    hint: "ใช้กฎเลี้ยวขวาเมื่อเจอกำแพงหรือหินคริสตัล (แค่ 4 บล็อกพิชิต 30 ก้าว!)",
    parBlocks: 4,
    startDir: 1,
    grid: [
      "#########",
      "#S..*...#",
      "#PPPPPL.#",
      "#.*...P*#",
      "#.PPL.P.#",
      "#.PG*.P.#",
      "#.PPPPP.#",
      "#*..*..*#",
      "#########",
    ],
    theme: {
      skyHex: "#ccfbf1",
      floorLightHex: "#ffffff",
      floorDarkHex: "#99f6e4",
      wallHex: "#0d9488",
      wallCapHex: "#5eead4",
      accentHex: "#14b8a6",
    },
    starterBlocks: [],
    solutionBlocks: [
      repUntil("sol7-u1", [
        dec(
          "sol7-d1",
          "wall-ahead",
          [act("sol7-a1", "turn-right")],
          [act("sol7-a2", "forward")]
        ),
      ]),
    ],
  },

  // =========================================================================
  // 🔴 ระดับยาก (ด่าน 8–10): เขาวงกตยาว Nested Decision & อุปสรรคครบ 4 ชนิด
  // =========================================================================
  {
    id: 8,
    title: "หุบเขาลาวา & หนาม 2 เงื่อนไข 🔥",
    conceptTag: "Nested Decision",
    skillId: "logic-reasoning",
    difficulty: "ยาก",
    mission: "เจอกับดัก (ลาวา/หนาม) เลี้ยวซ้าย เจอกำแพง/หิน เลี้ยวขวา เก็บดาว 6 ดวง",
    hint: "ซ้อน Decision 2 ชั้น: ◇ มีกับดัก? (ใช่: เลี้ยวซ้าย) → ไม่ใช่: ◇ มีกำแพง? (ใช่: เลี้ยวขวา / ไม่ใช่: เดินหน้า)",
    parBlocks: 6,
    startDir: 1,
    grid: [
      "###########",
      "###G###XX##",
      "##P..*.*..#",
      "#####P##*##",
      "#####.*..T#",
      "#####*##T##",
      "#S.*..X####",
      "###########",
    ],
    theme: {
      skyHex: "#ffedd5",
      floorLightHex: "#fff7ed",
      floorDarkHex: "#fed7aa",
      wallHex: "#ea580c",
      wallCapHex: "#fdba74",
      accentHex: "#f97316",
    },
    starterBlocks: [],
    solutionBlocks: [
      repUntil("sol8-u1", [
        dec(
          "sol8-d1",
          "hazard-ahead",
          [act("sol8-a1", "turn-left")],
          [
            dec(
              "sol8-d2",
              "wall-ahead",
              [act("sol8-a2", "turn-right")],
              [act("sol8-a3", "forward")]
            ),
          ]
        ),
      ]),
    ],
  },
  {
    id: 9,
    title: "ป้อมเลเซอร์ & ลาวาซิกแซกยาว ⚡",
    conceptTag: "Laser + Lava Logic",
    skillId: "debugging",
    difficulty: "ยาก",
    mission: "ฝ่าซิกแซกยาวหลบเลเซอร์ ลาวา หนาม และหินคริสตัล เก็บดาว 7 ดวง",
    hint: "เจอกับดัก (เลเซอร์/ลาวา/หนาม) → เลี้ยวขวา | เจอกำแพง/หิน → เลี้ยวซ้าย | นอกนั้นเดินหน้า",
    parBlocks: 6,
    startDir: 1,
    grid: [
      "#############",
      "#S*.L########",
      "###*T########",
      "###.*..X#####",
      "###P##*L#####",
      "######.*.T###",
      "######P#*X###",
      "########.*.G#",
      "########P####",
    ],
    theme: {
      skyHex: "#e0f2fe",
      floorLightHex: "#ffffff",
      floorDarkHex: "#bae6fd",
      wallHex: "#0284c7",
      wallCapHex: "#7dd3fc",
      accentHex: "#0ea5e9",
    },
    starterBlocks: [],
    solutionBlocks: [
      repUntil("sol9-u1", [
        dec(
          "sol9-d1",
          "hazard-ahead",
          [act("sol9-a1", "turn-right")],
          [
            dec(
              "sol9-d2",
              "wall-ahead",
              [act("sol9-a2", "turn-left")],
              [act("sol9-a3", "forward")]
            ),
          ]
        ),
      ]),
    ],
  },
  {
    id: 10,
    title: "ปราสาทอุปสรรคจอมปราชญ์ 👑",
    conceptTag: "Grand Master Maze",
    skillId: "logic-reasoning",
    difficulty: "ยาก",
    mission: "พิชิตปราสาท 28 ก้าว อุปสรรคครบ 4 แบบ (ลาวา หนาม เลเซอร์ หิน) เก็บดาว 10 ดวง!",
    hint: "ใช้กฎมือขวา: ◇ ด้านขวาเปิดทาง? (ใช่: เลี้ยวขวา, เดินหน้า) → ไม่ใช่: ◇ ด้านหน้าเป็นทางเดิน? (ใช่: เดินหน้า / ไม่ใช่: เลี้ยวซ้าย)",
    parBlocks: 7,
    startDir: 1,
    grid: [
      "###########",
      "#S*..P#####",
      "###T*P#####",
      "###T..*...#",
      "##PLX####*#",
      "#.*.*G#L#.#",
      "#*#PP#T#T.#",
      "#..*..*..*#",
      "###########",
    ],
    theme: {
      skyHex: "#eef2ff",
      floorLightHex: "#ffffff",
      floorDarkHex: "#ddd6fe",
      wallHex: "#4338ca",
      wallCapHex: "#fbbf24",
      accentHex: "#f59e0b",
    },
    starterBlocks: [],
    solutionBlocks: [
      repUntil("sol10-u1", [
        dec(
          "sol10-d1",
          "path-right",
          [act("sol10-a1", "turn-right"), act("sol10-a2", "forward")],
          [
            dec(
              "sol10-d2",
              "path-ahead",
              [act("sol10-a3", "forward")],
              [act("sol10-a4", "turn-left")]
            ),
          ]
        ),
      ]),
    ],
  },
];
