import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AdventureMissionResult {
  missionId: "mission-1" | "mission-2" | "mission-3";
  missionTitle: string;
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  attempts: number;
  completionTime: number; // seconds
  hintsUsed: number;
  wrongItems: string[];
}

export interface AdventureGameSession {
  id: string;
  studentId: string;
  studentCode: string;
  displayName: string;
  classroom: string;
  lessonId: string;
  startedAt: string;
  completedAt: string;
  totalScore: number;
  stars: 0 | 1 | 2 | 3;
  coinsEarned: number;
  completionStatus: "completed" | "retry-recommended";
  totalTimeSeconds: number;
  missionResults: AdventureMissionResult[];
}

const SESSIONS_STORAGE_KEY = "flowchart-adventure-sessions-v1";

export function computeAdventureStars(totalScore: number): 0 | 1 | 2 | 3 {
  if (totalScore >= 90) return 3;
  if (totalScore >= 70) return 2;
  if (totalScore >= 50) return 1;
  return 0;
}

export function loadAdventureSessions(): AdventureGameSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AdventureGameSession[]) : [];
  } catch {
    return [];
  }
}

export async function saveAdventureSession(
  session: AdventureGameSession
): Promise<{ savedLocally: boolean; syncedToSupabase: boolean }> {
  let savedLocally = false;
  if (typeof window !== "undefined") {
    try {
      const existing = loadAdventureSessions();
      const updated = [session, ...existing].slice(0, 200);
      window.localStorage.setItem(
        SESSIONS_STORAGE_KEY,
        JSON.stringify(updated)
      );
      savedLocally = true;
    } catch {
      savedLocally = false;
    }
  }

  // Optional Supabase sync (gracefully skips if tables aren't provisioned yet)
  let syncedToSupabase = false;
  try {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      const { error: sessionErr } = await supabase
        .from("game_sessions")
        .insert({
          id: session.id,
          student_id: session.studentId,
          lesson_id: session.lessonId,
          started_at: session.startedAt,
          completed_at: session.completedAt,
          total_score: session.totalScore,
          completion_status: session.completionStatus,
        });

      if (!sessionErr && session.missionResults.length > 0) {
        const rows = session.missionResults.map((m) => ({
          session_id: session.id,
          mission_id: m.missionId,
          score: m.score,
          correct_count: m.correctCount,
          incorrect_count: m.incorrectCount,
          attempts: m.attempts,
          completion_time: m.completionTime,
          hints_used: m.hintsUsed,
        }));
        const { error: missionErr } = await supabase
          .from("mission_results")
          .insert(rows);
        if (!missionErr) syncedToSupabase = true;
      }
    }
  } catch {
    syncedToSupabase = false;
  }

  return { savedLocally, syncedToSupabase };
}

export function exportSessionsToCsv(sessions: AdventureGameSession[]): string {
  const headers = [
    "Session ID",
    "รหัสนักเรียน",
    "ชื่อ-นามสกุล",
    "ห้องเรียน",
    "คะแนนรวม (100)",
    "จำนวนดาว",
    "สถานะ",
    "เวลารวม (วินาที)",
    "Mission 1 (30)",
    "Mission 2 (30)",
    "Mission 3 (40)",
    "ตอบผิดทั้งหมด",
    "คำใบ้ที่ใช้",
    "วันที่ทำสำเร็จ",
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = sessions.map((s) => {
    const m1 = s.missionResults.find((m) => m.missionId === "mission-1");
    const m2 = s.missionResults.find((m) => m.missionId === "mission-2");
    const m3 = s.missionResults.find((m) => m.missionId === "mission-3");
    const totalIncorrect = s.missionResults.reduce(
      (sum, m) => sum + m.incorrectCount,
      0
    );
    const totalHints = s.missionResults.reduce(
      (sum, m) => sum + m.hintsUsed,
      0
    );
    return [
      s.id,
      s.studentCode,
      s.displayName,
      s.classroom,
      s.totalScore,
      s.stars,
      s.completionStatus === "completed" ? "ผ่านเกณฑ์" : "แนะนำลองใหม่",
      s.totalTimeSeconds,
      m1?.score ?? 0,
      m2?.score ?? 0,
      m3?.score ?? 0,
      totalIncorrect,
      totalHints,
      s.completedAt,
    ]
      .map(escapeCsv)
      .join(",");
  });

  return "\uFEFF" + [headers.join(","), ...rows].join("\n");
}
