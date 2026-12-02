import type { Metadata } from "next";
import { StudentLoginPageClient } from "@/components/auth/StudentLoginPageClient";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบนักเรียน | CS Student Hub",
  description:
    "เลือกระดับชั้นและรายชื่อของคุณเพื่อเข้าสู่ระบบ CS Student Hub",
};

export default function StudentLoginPage() {
  return <StudentLoginPageClient />;
}
