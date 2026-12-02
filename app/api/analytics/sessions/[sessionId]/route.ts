import { NextResponse, type NextRequest } from "next/server";
import { deleteLearningSessionAndRefresh } from "@/lib/analytics/learning-analytics-repository";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  const trimmedId = sessionId?.trim();
  if (!trimmedId) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "กรุณาระบุ sessionId",
      },
      { status: 400 }
    );
  }

  const res = await deleteLearningSessionAndRefresh(trimmedId);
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
