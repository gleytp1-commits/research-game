import type { Metadata } from "next";
import { TeacherDashboardClient } from "@/components/games/adventure/TeacherDashboardClient";

export const metadata: Metadata = {
  title: "Teacher Dashboard – FLOWCHART ADVENTURE | CS Student Hub",
  description:
    "แดชบอร์ดครูสำหรับติดตามคะแนนจริง รายภารกิจ ข้อผิดพลาดที่พบบ่อย และส่งออก CSV ของเกม Flowchart Adventure",
};

export default function FlowchartAdventureTeacherPage() {
  return <TeacherDashboardClient />;
}
