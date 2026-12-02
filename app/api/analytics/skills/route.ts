import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getLearningSkillsCatalog } from "@/lib/analytics/learning-analytics-repository";

export async function GET() {
  await headers();
  const { skills, source } = await getLearningSkillsCatalog();
  return NextResponse.json({
    ok: true,
    source,
    skills,
  });
}
