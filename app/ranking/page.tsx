import type { Metadata } from "next";
import { RankingPageClient } from "@/components/ranking/RankingPageClient";

export const metadata: Metadata = {
  title: "จัดอันดับ Rank ทั้งหมด & เฉพาะชั้น | CS Student Hub",
  description:
    "กระดานจัดอันดับนักเรียน CS Student Hub แสดงทั้งอันดับรวมทั้งหมดและอันดับเฉพาะชั้นเรียน เรียงตามคะแนนรวม XP และเหรียญรางวัล",
};

export default function RankingPage() {
  return <RankingPageClient />;
}
