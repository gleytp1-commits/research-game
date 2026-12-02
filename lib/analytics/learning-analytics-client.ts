import type { StudentProfile } from "@/data/students";
import type {
  ClassroomLearningAnalyticsSummary,
  LearningSessionInput,
  LearningSessionRecord,
  LearningSkillDef,
  StudentLearningAnalyticsSummary,
} from "./learning-analytics";

export interface AnalyticsApiError {
  ok: false;
  code?: string;
  message?: string;
  hint?: string;
  errors?: string[];
  computedPreview?: unknown;
}

async function parseJsonResponse<T>(
  response: Response
): Promise<T | AnalyticsApiError> {
  try {
    return (await response.json()) as T | AnalyticsApiError;
  } catch {
    return {
      ok: false,
      code: "PARSE_ERROR",
      message: `HTTP ${response.status}`,
    };
  }
}

export async function fetchLearningSkills(): Promise<
  | { ok: true; source: "supabase" | "default"; skills: LearningSkillDef[] }
  | AnalyticsApiError
> {
  const res = await fetch("/api/analytics/skills", { cache: "no-store" });
  return parseJsonResponse(res);
}

export async function recordLearningSession(
  input: LearningSessionInput
): Promise<
  | {
      ok: true;
      session: LearningSessionRecord;
      analytics: StudentLearningAnalyticsSummary;
    }
  | AnalyticsApiError
> {
  const res = await fetch("/api/analytics/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return parseJsonResponse(res);
}

export async function fetchLearningSessions(params?: {
  studentId?: string;
  classId?: string;
  skillId?: string;
  passed?: boolean;
  limit?: number;
  offset?: number;
}): Promise<
  { ok: true; count: number; sessions: LearningSessionRecord[] } | AnalyticsApiError
> {
  const query = new URLSearchParams();
  if (params?.studentId) query.set("studentId", params.studentId);
  if (params?.classId) query.set("classId", params.classId);
  if (params?.skillId) query.set("skillId", params.skillId);
  if (params?.passed !== undefined) query.set("passed", String(params.passed));
  if (params?.limit !== undefined) query.set("limit", String(params.limit));
  if (params?.offset !== undefined) query.set("offset", String(params.offset));

  const qs = query.toString();
  const res = await fetch(`/api/analytics/sessions${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  return parseJsonResponse(res);
}

export async function deleteLearningSession(sessionId: string): Promise<
  | {
      ok: true;
      deletedSessionId: string;
      studentId: string;
      analytics: StudentLearningAnalyticsSummary;
    }
  | AnalyticsApiError
> {
  const res = await fetch(
    `/api/analytics/sessions/${encodeURIComponent(sessionId)}`,
    { method: "DELETE" }
  );
  return parseJsonResponse(res);
}

export async function fetchStudentLearningAnalytics(
  studentId: string,
  options?: { recalculate?: boolean; recentLimit?: number }
): Promise<
  | {
      ok: true;
      student: StudentProfile;
      analytics: StudentLearningAnalyticsSummary;
      recentSessions: LearningSessionRecord[];
    }
  | AnalyticsApiError
> {
  const query = new URLSearchParams();
  if (options?.recalculate) query.set("recalculate", "true");
  if (options?.recentLimit !== undefined) {
    query.set("recentLimit", String(options.recentLimit));
  }
  const qs = query.toString();
  const res = await fetch(
    `/api/analytics/students/${encodeURIComponent(studentId)}${qs ? `?${qs}` : ""}`,
    { cache: "no-store" }
  );
  return parseJsonResponse(res);
}

export async function recalculateStudentLearningAnalytics(
  studentId: string
): Promise<
  { ok: true; analytics: StudentLearningAnalyticsSummary } | AnalyticsApiError
> {
  const res = await fetch(
    `/api/analytics/students/${encodeURIComponent(studentId)}`,
    { method: "POST" }
  );
  return parseJsonResponse(res);
}

export async function fetchLearningAnalyticsOverview(options?: {
  classId?: string;
}): Promise<
  | {
      ok: true;
      scopeClassId: string | null;
      overall: ClassroomLearningAnalyticsSummary;
      classrooms: ClassroomLearningAnalyticsSummary[];
      students: Array<{
        student: StudentProfile;
        analytics: StudentLearningAnalyticsSummary;
      }>;
    }
  | AnalyticsApiError
> {
  const query = new URLSearchParams();
  if (options?.classId) query.set("classId", options.classId);
  const qs = query.toString();
  const res = await fetch(`/api/analytics/overview${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  return parseJsonResponse(res);
}

export async function evaluateLearningAnalytics(payload: {
  studentId?: string;
  sessions: LearningSessionInput[];
}): Promise<
  | {
      ok: true;
      skillCatalogSource: "supabase" | "default";
      analytics: StudentLearningAnalyticsSummary;
    }
  | AnalyticsApiError
> {
  const res = await fetch("/api/analytics/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}
