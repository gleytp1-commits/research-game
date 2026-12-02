import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getLearningAnalyticsOverview } from "@/lib/analytics/learning-analytics-repository";

export async function GET(request: NextRequest) {
  await headers();
  const classId = request.nextUrl.searchParams.get("classId")?.trim() || undefined;

  const res = await getLearningAnalyticsOverview({ classId });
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
