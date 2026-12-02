import type { Metadata } from "next";
import { GamesHubClient } from "@/components/games/GamesHubClient";

export const metadata: Metadata = {
  title: "คลังรวมเกม | CS Student Hub",
  description:
    "หน้ารวมเกมวิทยาการคำนวณแบบ Card View พร้อมเกม Logic Maze 3D เขาวงกตพิชิตเงื่อนไข 10 ด่าน",
};

export default function GamesHubPage() {
  return <GamesHubClient />;
}
