import type { Metadata } from "next";
import { FlowchartAdventureGame } from "@/components/games/FlowchartAdventureGame";

export const metadata: Metadata = {
  title: "FLOWCHART ADVENTURE 3D – ผจญภัยพิชิตโลกผังงาน | CS Student Hub",
  description:
    "เกมผจญภัย 3 มิติพิชิตโลกผังงานสำหรับนักเรียนชั้น ม.1 เรียนรู้สัญลักษณ์ผังงาน การเรียงลำดับ และการสร้างผังงานด้วยตนเอง",
};

export default function FlowchartAdventurePage() {
  return <FlowchartAdventureGame />;
}
