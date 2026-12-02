import * as React from "react";
import type { Metadata } from "next";
import { Kanit, Sarabun } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { StudentLoginModal } from "@/components/auth/StudentLoginModal";
import { ProgressToast } from "@/components/profile/ProgressToast";
import { LoginTransitionOverlay } from "@/components/auth/LoginTransitionOverlay";
import { ScrollProgressBar } from "@/components/ui/ScrollProgressBar";
import "./globals.css";

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-kanit",
  display: "swap",
});

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CS Student Hub – ระบบโปรไฟล์และพัฒนานักเรียน",
  description:
    "แพลตฟอร์มสำหรับนักเรียนในการเข้าสู่ระบบด้วยรหัส 2 ชั้น 4 หลัก สะสม XP อัปเลเวล เก็บเหรียญรางวัล Badge และดูอันดับคะแนนร่วมกันผ่าน Supabase",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      data-scroll-behavior="smooth"
      className={`${kanit.variable} ${sarabun.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
        <MotionProvider>
          <ScrollProgressBar />
          {children}
          <React.Suspense fallback={null}>
            <StudentLoginModal />
          </React.Suspense>
          <ProgressToast />
          <LoginTransitionOverlay />
        </MotionProvider>
      </body>
    </html>
  );
}
