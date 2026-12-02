import type { Metadata } from "next";
import { StudentProfileDashboard } from "@/components/profile/StudentProfileDashboard";

export const metadata: Metadata = {
  title: "โปรไฟล์ส่วนตัว | CS Student Hub",
  description:
    "หน้าโปรไฟล์นักเรียน CS Student Hub สำหรับดูเลเวล XP เหรียญรางวัล Achievement คะแนนสะสม และอันดับ Rank ทั้งหมดและเฉพาะชั้น",
};

export default function StudentProfilePage() {
  return <StudentProfileDashboard />;
}
