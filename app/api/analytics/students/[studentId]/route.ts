import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  getStudentLearningAnalyticsReport,
  recalculateAndPersistStudentAnalytics,
} from "@/lib/analytics/learning-analytics-repository";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  await headers();
  const { studentId } = await params;
  const trimmedId = studentId?.trim();

  if (!trimmedId) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "กรุณาระบุ studentId",
      },
      { status: 400 }
    );
  }

  const { searchParams } = request.nextUrl;
  const recalculate = searchParams.get("recalculate") === "true";
  const recentRaw = searchParams.get("recentLimit");
  const parsedRecent = recentRaw ? Number.parseInt(recentRaw, 10) : 20;
  const recentLimit = Number.isFinite(parsedRecent)
    ? Math.max(1, Math.min(100, parsedRecent))
    : 20;

  const res = await getStudentLearningAnalyticsReport(trimmedId, {
    recalculate,
    recentLimit,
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
    ...res.data,
  });
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> }
) {
  const { studentId } = await params;
  const trimmedId = studentId?.trim();

  if (!trimmedId) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "กรุณาระบุ studentId",
      },
      { status: 400 }
    );
  }

  const res = await recalculateAndPersistStudentAnalytics(trimmedId);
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
    analytics: res.data,
  });
}
