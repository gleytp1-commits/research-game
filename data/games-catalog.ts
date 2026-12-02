export interface GameCatalogItem {
  id: string;
  title: string;
  shortTitle: string;
  emoji: string;
  image: string;
  href: string;
  difficulty: "ง่าย" | "ปานกลาง" | "ท้าทาย";
  totalStages: number;
  engineBadge: string;
  tags: string[];
  storageKey: string;
  status: "playable" | "coming-soon";
}

export const GAMES_CATALOG: GameCatalogItem[] = [
  {
    id: "flowchart-adventure",
    title: "FLOWCHART ADVENTURE – ผจญภัยพิชิตโลกผังงาน",
    shortTitle: "Flowchart Adventure 3D",
    emoji: "🏝️",
    image: "/images/hub/card-flowchart-adventure.jpg",
    href: "/games/flowchart-adventure",
    difficulty: "ง่าย",
    totalStages: 3,
    engineBadge: "3D Fantasy Three.js",
    tags: ["เกาะลอยฟ้า 3D", "Drag & Drop", "Dashboard ครู"],
    storageKey: "flowchart-adventure-sessions-v1",
    status: "playable",
  },
  {
    id: "logic-maze",
    title: "Logic Maze – เขาวงกตพิชิตเงื่อนไข",
    shortTitle: "Logic Maze 3D",
    emoji: "🧩",
    image: "/images/hub/card-logic-maze.jpg",
    href: "/games/logic-maze",
    difficulty: "ปานกลาง",
    totalStages: 10,
    engineBadge: "3D Three.js",
    tags: ["Decision ◇", "Yes / No", "Repeat 🔁"],
    storageKey: "cs-student-hub-logic-maze-v1",
    status: "playable",
  },
  {
    id: "flowchart-mission",
    title: "Flowchart Mission – ภารกิจนักออกแบบผังงาน",
    shortTitle: "Flowchart Mission 3D",
    emoji: "🚀",
    image: "/images/hub/card-flowchart-mission.jpg",
    href: "/games/flowchart-mission",
    difficulty: "ท้าทาย",
    totalStages: 10,
    engineBadge: "3D Hologram Three.js",
    tags: ["ออกแบบผังงาน", "จำลอง Run", "Test Cases"],
    storageKey: "cs-student-hub-flowchart-mission-v1",
    status: "playable",
  },
];
