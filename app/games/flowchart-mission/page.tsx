import type { Metadata } from "next";
import { FlowchartMissionGame } from "@/components/games/FlowchartMissionGame";

export const metadata: Metadata = {
  title: "Flowchart Mission 3D – ภารกิจนักออกแบบผังงาน | CS Student Hub",
  description:
    "เกมออกแบบผังงานแก้ปัญหา 10 ด่านระดับท้าทาย พร้อมจำลองการทำงาน 3 มิติด้วย Three.js และตรวจสอบกรณีทดสอบแบบเรียลไทม์",
};

export default function FlowchartMissionPage() {
  return <FlowchartMissionGame />;
}
