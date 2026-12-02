import { NextResponse, type NextRequest } from "next/server";
import {
  computeStudentLearningAnalytics,
  validateLearningSessionInput,
  type LearningSessionRecord,
} from "@/lib/analytics/learning-analytics";
import { getLearningSkillsCatalog } from "@/lib/analytics/learning-analytics-repository";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        errors: ["รูปแบบ JSON body ไม่ถูกต้อง"],
      },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        errors: ["Request body ต้องเป็น object ที่มี field sessions"],
      },
      { status: 400 }
    );
  }

  const raw = body as { studentId?: unknown; sessions?: unknown };
  const defaultStudentId =
    typeof raw.studentId === "string" && raw.studentId.trim()
      ? raw.studentId.trim()
      : "preview-student";

  if (!Array.isArray(raw.sessions)) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        errors: ["sessions ต้องเป็น array"],
      },
      { status: 400 }
    );
  }

  const errors: string[] = [];
  const validRecords: LearningSessionRecord[] = [];
  const baseTimestamp = Date.now();

  raw.sessions.forEach((item, index) => {
    const res = validateLearningSessionInput(item, { defaultStudentId });
    if (!res.ok) {
      errors.push(`sessions[${index}]: ${res.errors.join(", ")}`);
      return;
    }

    validRecords.push({
      ...res.data,
      id: `eval-${index + 1}`,
      attemptNumber: res.data.attemptNumber ?? 1,
      mistakesCount: res.data.mistakesCount ?? (res.data.passed ? 0 : 1),
      playedAt:
        res.data.playedAt ??
        new Date(baseTimestamp - (raw.sessions as unknown[]).length * 60000 + index * 60000).toISOString(),
      metadata: res.data.metadata ?? {},
    });
  });

  if (errors.length > 0) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        errors,
      },
      { status: 400 }
    );
  }

  const { skills, source } = await getLearningSkillsCatalog();
  const analytics = computeStudentLearningAnalytics(
    defaultStudentId,
    validRecords,
    skills
  );

  return NextResponse.json({
    ok: true,
    skillCatalogSource: source,
    analytics,
  });
}
