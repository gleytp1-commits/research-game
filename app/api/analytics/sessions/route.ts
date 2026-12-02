import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { validateLearningSessionInput } from "@/lib/analytics/learning-analytics";
import {
  listLearningSessions,
  recordLearningSessionAndRefresh,
} from "@/lib/analytics/learning-analytics-repository";

export async function GET(request: NextRequest) {
  await headers();
  const { searchParams } = request.nextUrl;

  const studentId = searchParams.get("studentId")?.trim() || undefined;
  const classId = searchParams.get("classId")?.trim() || undefined;
  const skillId = searchParams.get("skillId")?.trim() || undefined;

  const passedParam = searchParams.get("passed")?.trim().toLowerCase();
  let passed: boolean | undefined;
  if (passedParam === "true") passed = true;
  else if (passedParam === "false") passed = false;

  const limitRaw = searchParams.get("limit");
  const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : 50;
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(200, parsedLimit))
    : 50;

  const offsetRaw = searchParams.get("offset");
  const parsedOffset = offsetRaw ? Number.parseInt(offsetRaw, 10) : 0;
  const offset = Number.isFinite(parsedOffset) ? Math.max(0, parsedOffset) : 0;

  const res = await listLearningSessions({
    studentId,
    classId,
    skillId,
    passed,
    limit,
    offset,
  });

  if (!res.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: res.code,
        message: res.message,
        ...(res.hint ? { hint: res.hint } : {}),
      },
      { status: res.status }
    );
  }

  return NextResponse.json({
    ok: true,
    count: res.data.length,
    sessions: res.data,
  });
}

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

  const validation = validateLearningSessionInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  const res = await recordLearningSessionAndRefresh(validation.data);
  if (!res.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: res.code,
        message: res.message,
        ...(res.hint ? { hint: res.hint } : {}),
        ...(res.computedPreview !== undefined
          ? { computedPreview: res.computedPreview }
          : {}),
      },
      { status: res.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      session: res.data.session,
      analytics: res.data.analytics,
    },
    { status: 201 }
  );
}
