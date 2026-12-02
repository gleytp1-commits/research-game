import type { Metadata } from "next";
import { LogicMazeGame } from "@/components/games/LogicMazeGame";

export const metadata: Metadata = {
  title: "Logic Maze 3D – เขาวงกตพิชิตเงื่อนไข (10 ด่าน) | CS Student Hub",
  description:
    "เกมเขาวงกต 3 มิติด้วย Three.js ฝึกผังงานแบบมีเงื่อนไข (Decision Yes/No) และคำสั่งทำซ้ำ (Repeat / Loop) ครบ 10 ด่าน",
};

export default function LogicMazePage() {
  return <LogicMazeGame />;
}
