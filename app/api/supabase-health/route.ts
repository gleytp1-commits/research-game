import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSchemaMissingError } from "@/lib/supabase/student-service";

const CORE_TABLES = [
  { name: "classrooms", col: "id" },
  { name: "students", col: "id" },
  { name: "student_profiles", col: "student_id" },
  { name: "student_achievements", col: "student_id" },
  { name: "student_rewards", col: "student_id" },
] as const;

const ANALYTICS_TABLES = [
  { name: "learning_skills", col: "id" },
  { name: "learning_sessions", col: "id" },
  { name: "student_learning_analytics", col: "student_id" },
  { name: "student_skill_metrics", col: "student_id" },
] as const;

const PROBE_TABLES = [...CORE_TABLES, ...ANALYTICS_TABLES] as const;

export async function GET() {
  await headers();

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.json({
      configured: false,
      authHealthy: false,
      coreTablesReady: false,
      analyticsTablesReady: false,
      tablesReady: false,
      studentCount: 0,
      status: "unconfigured",
      tables: {},
      projectUrl: null,
    });
  }

  let authHealthy = false;
  try {
    const authResp = await fetch(`${cfg.url}/auth/v1/health`, {
      headers: { apikey: cfg.key },
      cache: "no-store",
    });
    authHealthy = authResp.ok;
  } catch {
    authHealthy = false;
  }

  const tableStatus: Record<
    string,
    { ready: boolean; count: number; errorCode?: string; errorMessage?: string }
  > = {};

  let permissionDenied = false;
  let schemaMissing = false;
  let errorHint: string | null = null;
  let studentCount = 0;

  const supabase = createSupabaseServerClient();
  if (supabase) {
    const results = await Promise.all(
      PROBE_TABLES.map(async (tbl) => {
        try {
          const { count, error } = await supabase
            .from(tbl.name)
            .select(tbl.col, { count: "exact" })
            .limit(1);

          if (!error) {
            return {
              name: tbl.name,
              ready: true,
              count: count ?? 0,
              error: null,
            };
          }
          return {
            name: tbl.name,
            ready: false,
            count: 0,
            error,
          };
        } catch (err) {
          return {
            name: tbl.name,
            ready: false,
            count: 0,
            error: {
              code: "NETWORK",
              message: err instanceof Error ? err.message : "Network error",
              hint: null,
            },
          };
        }
      })
    );

    for (const r of results) {
      if (r.ready) {
        tableStatus[r.name] = { ready: true, count: r.count };
        if (r.name === "students") studentCount = r.count;
      } else {
        const err = r.error as {
          code?: string;
          message?: string;
          hint?: string | null;
        } | null;
        if (err?.code === "42501") permissionDenied = true;
        if (isSchemaMissingError(err)) schemaMissing = true;
        if (!errorHint) errorHint = err?.hint ?? err?.message ?? null;
        tableStatus[r.name] = {
          ready: false,
          count: 0,
          errorCode: err?.code,
          errorMessage: err?.message,
        };
      }
    }
  }

  const coreTablesReady = CORE_TABLES.every(
    (t) => tableStatus[t.name]?.ready === true
  );
  const analyticsTablesReady = ANALYTICS_TABLES.every(
    (t) => tableStatus[t.name]?.ready === true
  );
  const tablesReady = coreTablesReady && analyticsTablesReady;

  const status = !authHealthy
    ? "offline"
    : tablesReady
    ? "connected"
    : permissionDenied
    ? "permission-denied"
    : schemaMissing
    ? "schema-missing"
    : "offline";

  return NextResponse.json({
    configured: true,
    authHealthy,
    coreTablesReady,
    analyticsTablesReady,
    tablesReady,
    permissionDenied,
    studentCount,
    status,
    errorHint,
    tables: tableStatus,
    projectUrl: cfg.url,
  });
}
