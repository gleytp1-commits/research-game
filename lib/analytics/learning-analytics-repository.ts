import { ALL_STUDENTS, CLASSROOMS, type StudentProfile } from "@/data/students";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSchemaMissingError } from "@/lib/supabase/student-service";
import {
  computeClassroomLearningAnalytics,
  computeStudentLearningAnalytics,
  DEFAULT_LEARNING_SKILLS,
  type ClassroomLearningAnalyticsSummary,
  type LearningSessionInput,
  type LearningSessionRecord,
  type LearningSkillDef,
  type SkillMetricSummary,
  type StudentLearningAnalyticsSummary,
} from "./learning-analytics";

export type AnalyticsRepoErrorCode =
  | "UNCONFIGURED"
  | "SUPABASE_SCHEMA_NOT_READY"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "DB_ERROR";

export type AnalyticsRepoResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      code: AnalyticsRepoErrorCode;
      message: string;
      hint?: string;
      computedPreview?: unknown;
    };

interface DbLearningSkillRow {
  id: string;
  name_th: string;
  name_en: string;
  category: string;
  description: string;
  target_pass_rate: number;
  display_order: number;
}

interface DbLearningSessionRow {
  id: string;
  student_id: string;
  activity_id: string;
  activity_title: string;
  stage_code: string;
  skill_id: string;
  score: number;
  max_score: number;
  duration_seconds: number;
  passed: boolean;
  attempt_number: number;
  mistakes_count: number;
  metadata: Record<string, unknown> | null;
  played_at: string;
}

interface DbStudentRow {
  id: string;
  student_number: number;
  prefix: StudentProfile["prefix"];
  first_name: string;
  last_name: string;
  full_name: string;
  class_id: string;
  class_name: string;
  short_class: string;
  is_custom_registered: boolean;
}

interface DbClassroomRow {
  id: string;
  name: string;
  short_name: string;
  level_group: "ประถมศึกษา" | "มัธยมศึกษา";
  display_order: number;
}

const SCHEMA_HINT =
  "กรุณานำไฟล์ supabase/schema.sql ไปกด Run ใน Supabase Dashboard -> SQL Editor แล้วลองใหม่อีกครั้ง";

function mapSkillRow(row: DbLearningSkillRow): LearningSkillDef {
  return {
    id: row.id,
    nameTh: row.name_th,
    nameEn: row.name_en,
    category: row.category,
    description: row.description,
    targetPassRate: Number(row.target_pass_rate),
    displayOrder: row.display_order,
  };
}

function mapSessionRow(row: DbLearningSessionRow): LearningSessionRecord {
  return {
    id: row.id,
    studentId: row.student_id,
    activityId: row.activity_id,
    activityTitle: row.activity_title,
    stageCode: row.stage_code,
    skillId: row.skill_id,
    score: row.score,
    maxScore: row.max_score,
    durationSeconds: row.duration_seconds,
    passed: row.passed,
    attemptNumber: row.attempt_number,
    mistakesCount: row.mistakes_count,
    metadata: row.metadata ?? {},
    playedAt: row.played_at,
  };
}

function mapStudentRow(row: DbStudentRow): StudentProfile {
  return {
    id: row.id,
    number: row.student_number,
    prefix: row.prefix,
    firstName: row.first_name,
    lastName: row.last_name,
    fullName: row.full_name,
    classId: row.class_id,
    className: row.class_name,
    shortClass: row.short_class,
    isCustomRegistered: row.is_custom_registered,
  };
}

function schemaNotReadyError<T>(computedPreview?: unknown): AnalyticsRepoResult<T> {
  return {
    ok: false,
    status: 503,
    code: "SUPABASE_SCHEMA_NOT_READY",
    message: "ยังไม่ได้สร้างตาราง Learning Analytics ใน Supabase หรือสิทธิ์ยังไม่เปิด",
    hint: SCHEMA_HINT,
    ...(computedPreview !== undefined ? { computedPreview } : {}),
  };
}

function unconfiguredError<T>(
  computedPreview?: unknown
): AnalyticsRepoResult<T> {
  return {
    ok: false,
    status: 503,
    code: "UNCONFIGURED",
    message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase",
    ...(computedPreview !== undefined ? { computedPreview } : {}),
  };
}

export async function getLearningSkillsCatalog(): Promise<{
  skills: LearningSkillDef[];
  source: "supabase" | "default";
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return { skills: DEFAULT_LEARNING_SKILLS, source: "default" };
  }

  try {
    const { data, error } = await supabase
      .from("learning_skills")
      .select("*")
      .order("display_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return { skills: DEFAULT_LEARNING_SKILLS, source: "default" };
    }

    return {
      skills: (data as DbLearningSkillRow[]).map(mapSkillRow),
      source: "supabase",
    };
  } catch {
    return { skills: DEFAULT_LEARNING_SKILLS, source: "default" };
  }
}

async function ensureStudentExistsInDb(
  studentId: string
): Promise<AnalyticsRepoResult<StudentProfile>> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  const { data: studentRow, error } = await supabase
    .from("students")
    .select("*")
    .eq("id", studentId)
    .maybeSingle();

  if (error) {
    if (isSchemaMissingError(error)) return schemaNotReadyError();
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: error.message,
    };
  }

  if (studentRow) {
    return { ok: true, data: mapStudentRow(studentRow as DbStudentRow) };
  }

  const seeded = ALL_STUDENTS.find((s) => s.id === studentId);
  if (!seeded) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: `ไม่พบข้อมูลนักเรียนรหัส ${studentId}`,
    };
  }

  const { error: upsertErr } = await supabase.from("students").upsert(
    {
      id: seeded.id,
      student_number: seeded.number,
      prefix: seeded.prefix,
      first_name: seeded.firstName,
      last_name: seeded.lastName,
      full_name: seeded.fullName,
      class_id: seeded.classId,
      class_name: seeded.className,
      short_class: seeded.shortClass,
      is_custom_registered: false,
    },
    { onConflict: "id" }
  );

  if (upsertErr) {
    if (isSchemaMissingError(upsertErr)) return schemaNotReadyError();
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: upsertErr.message,
    };
  }

  return { ok: true, data: seeded };
}

export async function recalculateAndPersistStudentAnalytics(
  studentId: string
): Promise<AnalyticsRepoResult<StudentLearningAnalyticsSummary>> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  try {
    const studentCheck = await ensureStudentExistsInDb(studentId);
    if (!studentCheck.ok) {
      return {
        ok: false,
        status: studentCheck.status,
        code: studentCheck.code,
        message: studentCheck.message,
        hint: studentCheck.hint,
      };
    }

    const [{ skills }, sessionsRes] = await Promise.all([
      getLearningSkillsCatalog(),
      supabase
        .from("learning_sessions")
        .select("*")
        .eq("student_id", studentId)
        .order("played_at", { ascending: true }),
    ]);

    if (sessionsRes.error) {
      if (isSchemaMissingError(sessionsRes.error)) {
        return schemaNotReadyError();
      }
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: sessionsRes.error.message,
      };
    }

    const sessions = ((sessionsRes.data ?? []) as DbLearningSessionRow[]).map(
      mapSessionRow
    );
    const summary = computeStudentLearningAnalytics(studentId, sessions, skills);

    const { error: summaryUpsertErr } = await supabase
      .from("student_learning_analytics")
      .upsert(
        {
          student_id: studentId,
          total_plays: summary.totalPlays,
          total_score_earned: summary.totalScoreEarned,
          average_score: summary.averageScore,
          best_score: summary.bestScore,
          total_duration_seconds: summary.totalDurationSeconds,
          average_duration_seconds: summary.averageDurationSeconds,
          passed_count: summary.passedCount,
          failed_count: summary.failedCount,
          pass_rate: summary.passRate,
          strong_skills: summary.strongSkills,
          weak_skills: summary.weakSkills,
          skill_breakdown: summary.skillBreakdown,
          last_played_at: summary.lastPlayedAt,
        },
        { onConflict: "student_id" }
      );

    if (summaryUpsertErr) {
      if (isSchemaMissingError(summaryUpsertErr)) {
        return schemaNotReadyError(summary);
      }
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: summaryUpsertErr.message,
      };
    }

    const { data: existingMetricRows, error: metricReadErr } = await supabase
      .from("student_skill_metrics")
      .select("skill_id")
      .eq("student_id", studentId);

    if (metricReadErr) {
      if (isSchemaMissingError(metricReadErr)) {
        return schemaNotReadyError(summary);
      }
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: metricReadErr.message,
      };
    }

    const currentSkillIds = new Set(
      summary.skillBreakdown.map((sk) => sk.skillId)
    );
    const staleSkillIds = ((existingMetricRows ?? []) as Array<{ skill_id: string }>)
      .map((r) => r.skill_id)
      .filter((id) => !currentSkillIds.has(id));

    if (staleSkillIds.length > 0) {
      await supabase
        .from("student_skill_metrics")
        .delete()
        .eq("student_id", studentId)
        .in("skill_id", staleSkillIds);
    }

    if (summary.skillBreakdown.length > 0) {
      const metricRows = summary.skillBreakdown.map(
        (sk: SkillMetricSummary) => ({
          student_id: studentId,
          skill_id: sk.skillId,
          total_plays: sk.totalPlays,
          passed_count: sk.passedCount,
          failed_count: sk.failedCount,
          pass_rate: sk.passRate,
          total_score: sk.totalScore,
          average_score_pct: sk.averageScorePct,
          total_duration_seconds: sk.totalDurationSeconds,
          mastery_score: sk.masteryScore,
          status: sk.status,
        })
      );

      const { error: metricUpsertErr } = await supabase
        .from("student_skill_metrics")
        .upsert(metricRows, { onConflict: "student_id,skill_id" });

      if (metricUpsertErr) {
        if (isSchemaMissingError(metricUpsertErr)) {
          return schemaNotReadyError(summary);
        }
        return {
          ok: false,
          status: 500,
          code: "DB_ERROR",
          message: metricUpsertErr.message,
        };
      }
    }

    return { ok: true, data: summary };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}

export async function recordLearningSessionAndRefresh(
  input: LearningSessionInput
): Promise<
  AnalyticsRepoResult<{
    session: LearningSessionRecord;
    analytics: StudentLearningAnalyticsSummary;
  }>
> {
  const { skills } = await getLearningSkillsCatalog();
  const previewRecord: LearningSessionRecord = {
    ...input,
    id: "preview",
    attemptNumber: input.attemptNumber ?? 1,
    mistakesCount: input.mistakesCount ?? (input.passed ? 0 : 1),
    playedAt: input.playedAt ?? new Date().toISOString(),
    metadata: input.metadata ?? {},
  };
  const preview = computeStudentLearningAnalytics(
    input.studentId,
    [previewRecord],
    skills
  );

  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError(preview);

  try {
    const studentCheck = await ensureStudentExistsInDb(input.studentId);
    if (!studentCheck.ok) {
      if (studentCheck.code === "SUPABASE_SCHEMA_NOT_READY") {
        return schemaNotReadyError(preview);
      }
      return {
        ok: false,
        status: studentCheck.status,
        code: studentCheck.code,
        message: studentCheck.message,
      };
    }

    let resolvedAttempt = input.attemptNumber;
    if (resolvedAttempt === undefined) {
      const { count } = await supabase
        .from("learning_sessions")
        .select("id", { count: "exact", head: true })
        .eq("student_id", input.studentId)
        .eq("activity_id", input.activityId)
        .eq("stage_code", input.stageCode);

      resolvedAttempt = (count ?? 0) + 1;
    }

    const { data: insertedRow, error: insertErr } = await supabase
      .from("learning_sessions")
      .insert({
        student_id: input.studentId,
        activity_id: input.activityId,
        activity_title: input.activityTitle,
        stage_code: input.stageCode,
        skill_id: input.skillId,
        score: input.score,
        max_score: input.maxScore,
        duration_seconds: input.durationSeconds,
        passed: input.passed,
        attempt_number: resolvedAttempt,
        mistakes_count: input.mistakesCount ?? (input.passed ? 0 : 1),
        metadata: input.metadata ?? {},
        played_at: input.playedAt ?? new Date().toISOString(),
      })
      .select("*")
      .single();

    if (insertErr) {
      if (isSchemaMissingError(insertErr)) {
        return schemaNotReadyError(preview);
      }
      if (insertErr.code === "23503") {
        return {
          ok: false,
          status: 400,
          code: "VALIDATION_ERROR",
          message: `ไม่พบ skillId "${input.skillId}" ในระบบ`,
          computedPreview: preview,
        };
      }
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: insertErr.message,
      };
    }

    const refreshRes = await recalculateAndPersistStudentAnalytics(
      input.studentId
    );
    if (!refreshRes.ok) {
      return {
        ok: false,
        status: refreshRes.status,
        code: refreshRes.code,
        message: refreshRes.message,
        hint: refreshRes.hint,
        computedPreview: preview,
      };
    }

    return {
      ok: true,
      data: {
        session: mapSessionRow(insertedRow as DbLearningSessionRow),
        analytics: refreshRes.data,
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}

export async function listLearningSessions(filters: {
  studentId?: string;
  classId?: string;
  skillId?: string;
  passed?: boolean;
  limit?: number;
  offset?: number;
}): Promise<AnalyticsRepoResult<LearningSessionRecord[]>> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  try {
    let classStudentIds: string[] | null = null;
    if (filters.classId) {
      const { data: studentsInClass, error: clsErr } = await supabase
        .from("students")
        .select("id")
        .eq("class_id", filters.classId);

      if (clsErr) {
        if (isSchemaMissingError(clsErr)) return schemaNotReadyError();
        return {
          ok: false,
          status: 500,
          code: "DB_ERROR",
          message: clsErr.message,
        };
      }

      classStudentIds = ((studentsInClass ?? []) as Array<{ id: string }>).map(
        (s) => s.id
      );
      if (classStudentIds.length === 0) {
        return { ok: true, data: [] };
      }
    }

    const limit = Math.max(1, Math.min(200, filters.limit ?? 50));
    const offset = Math.max(0, filters.offset ?? 0);

    let query = supabase
      .from("learning_sessions")
      .select("*")
      .order("played_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.studentId) {
      query = query.eq("student_id", filters.studentId);
    }
    if (classStudentIds) {
      query = query.in("student_id", classStudentIds);
    }
    if (filters.skillId) {
      query = query.eq("skill_id", filters.skillId);
    }
    if (filters.passed !== undefined) {
      query = query.eq("passed", filters.passed);
    }

    const { data, error } = await query;
    if (error) {
      if (isSchemaMissingError(error)) return schemaNotReadyError();
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: error.message,
      };
    }

    return {
      ok: true,
      data: ((data ?? []) as DbLearningSessionRow[]).map(mapSessionRow),
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}

export async function getStudentLearningAnalyticsReport(
  studentId: string,
  options?: { recalculate?: boolean; recentLimit?: number }
): Promise<
  AnalyticsRepoResult<{
    student: StudentProfile;
    analytics: StudentLearningAnalyticsSummary;
    recentSessions: LearningSessionRecord[];
  }>
> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  try {
    const studentCheck = await ensureStudentExistsInDb(studentId);
    if (!studentCheck.ok) {
      return {
        ok: false,
        status: studentCheck.status,
        code: studentCheck.code,
        message: studentCheck.message,
        hint: studentCheck.hint,
      };
    }

    const [{ skills }, sessionsRes, existingSummaryRes] = await Promise.all([
      getLearningSkillsCatalog(),
      supabase
        .from("learning_sessions")
        .select("*")
        .eq("student_id", studentId)
        .order("played_at", { ascending: false }),
      supabase
        .from("student_learning_analytics")
        .select("student_id")
        .eq("student_id", studentId)
        .maybeSingle(),
    ]);

    const readError = sessionsRes.error ?? existingSummaryRes.error;
    if (readError) {
      if (isSchemaMissingError(readError)) return schemaNotReadyError();
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: readError.message,
      };
    }

    const sessions = ((sessionsRes.data ?? []) as DbLearningSessionRow[]).map(
      mapSessionRow
    );

    let analytics: StudentLearningAnalyticsSummary;
    if (options?.recalculate || (!existingSummaryRes.data && sessions.length > 0)) {
      const refreshed = await recalculateAndPersistStudentAnalytics(studentId);
      if (!refreshed.ok) {
        return {
          ok: false,
          status: refreshed.status,
          code: refreshed.code,
          message: refreshed.message,
          hint: refreshed.hint,
        };
      }
      analytics = refreshed.data;
    } else {
      analytics = computeStudentLearningAnalytics(studentId, sessions, skills);
    }

    const recentLimit = Math.max(1, Math.min(100, options?.recentLimit ?? 20));
    return {
      ok: true,
      data: {
        student: studentCheck.data,
        analytics,
        recentSessions: sessions.slice(0, recentLimit),
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}

export async function deleteLearningSessionAndRefresh(
  sessionId: string
): Promise<
  AnalyticsRepoResult<{
    deletedSessionId: string;
    studentId: string;
    analytics: StudentLearningAnalyticsSummary;
  }>
> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  try {
    const { data: existing, error: findErr } = await supabase
      .from("learning_sessions")
      .select("id, student_id")
      .eq("id", sessionId)
      .maybeSingle();

    if (findErr) {
      if (isSchemaMissingError(findErr)) return schemaNotReadyError();
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: findErr.message,
      };
    }

    if (!existing) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: `ไม่พบ session รหัส ${sessionId}`,
      };
    }

    const studentId = (existing as { id: string; student_id: string })
      .student_id;

    const { error: delErr } = await supabase
      .from("learning_sessions")
      .delete()
      .eq("id", sessionId);

    if (delErr) {
      if (isSchemaMissingError(delErr)) return schemaNotReadyError();
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: delErr.message,
      };
    }

    const refreshed = await recalculateAndPersistStudentAnalytics(studentId);
    if (!refreshed.ok) {
      return {
        ok: false,
        status: refreshed.status,
        code: refreshed.code,
        message: refreshed.message,
        hint: refreshed.hint,
      };
    }

    return {
      ok: true,
      data: {
        deletedSessionId: sessionId,
        studentId,
        analytics: refreshed.data,
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}

export async function getLearningAnalyticsOverview(options?: {
  classId?: string;
}): Promise<
  AnalyticsRepoResult<{
    scopeClassId: string | null;
    overall: ClassroomLearningAnalyticsSummary;
    classrooms: ClassroomLearningAnalyticsSummary[];
    students: Array<{
      student: StudentProfile;
      analytics: StudentLearningAnalyticsSummary;
    }>;
  }>
> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return unconfiguredError();

  try {
    const [{ skills }, classroomsRes, studentsRes, sessionsRes] =
      await Promise.all([
        getLearningSkillsCatalog(),
        supabase
          .from("classrooms")
          .select("*")
          .order("display_order", { ascending: true }),
        supabase
          .from("students")
          .select("*")
          .order("student_number", { ascending: true }),
        supabase
          .from("learning_sessions")
          .select("*")
          .order("played_at", { ascending: true }),
      ]);

    const firstError =
      classroomsRes.error ?? studentsRes.error ?? sessionsRes.error;
    if (firstError) {
      if (isSchemaMissingError(firstError)) return schemaNotReadyError();
      return {
        ok: false,
        status: 500,
        code: "DB_ERROR",
        message: firstError.message,
      };
    }

    const dbClassrooms = ((classroomsRes.data ?? []) as DbClassroomRow[]).map(
      (c) => ({
        id: c.id,
        name: c.name,
        shortName: c.short_name,
      })
    );
    const classroomList =
      dbClassrooms.length > 0
        ? dbClassrooms
        : CLASSROOMS.map((c) => ({
            id: c.id,
            name: c.name,
            shortName: c.shortName,
          }));

    const studentMap = new Map<string, StudentProfile>();
    for (const s of ALL_STUDENTS) studentMap.set(s.id, s);
    for (const row of (studentsRes.data ?? []) as DbStudentRow[]) {
      studentMap.set(row.id, mapStudentRow(row));
    }

    const allStudents = Array.from(studentMap.values());
    const targetStudents = options?.classId
      ? allStudents.filter((s) => s.classId === options.classId)
      : allStudents;

    const sessionsByStudent = new Map<string, LearningSessionRecord[]>();
    for (const row of (sessionsRes.data ?? []) as DbLearningSessionRow[]) {
      const mapped = mapSessionRow(row);
      const bucket = sessionsByStudent.get(mapped.studentId);
      if (bucket) {
        bucket.push(mapped);
      } else {
        sessionsByStudent.set(mapped.studentId, [mapped]);
      }
    }

    const studentAnalyticsList = targetStudents.map((student) => ({
      student,
      analytics: computeStudentLearningAnalytics(
        student.id,
        sessionsByStudent.get(student.id) ?? [],
        skills
      ),
    }));

    const classroomSummaries = (
      options?.classId
        ? classroomList.filter((c) => c.id === options.classId)
        : classroomList
    ).map((cls) => {
      const classStudentSummaries = studentAnalyticsList
        .filter((item) => item.student.classId === cls.id)
        .map((item) => item.analytics);
      return computeClassroomLearningAnalytics(
        {
          classId: cls.id,
          className: cls.name,
          shortName: cls.shortName,
          totalStudents: classStudentSummaries.length,
        },
        classStudentSummaries
      );
    });

    const overall = computeClassroomLearningAnalytics(
      {
        classId: options?.classId ?? "all",
        className: options?.classId
          ? classroomList.find((c) => c.id === options.classId)?.name ??
            options.classId
          : "ภาพรวมทุกชั้นเรียน",
        shortName: options?.classId
          ? classroomList.find((c) => c.id === options.classId)?.shortName ??
            options.classId
          : "ทั้งหมด",
        totalStudents: studentAnalyticsList.length,
      },
      studentAnalyticsList.map((item) => item.analytics)
    );

    studentAnalyticsList.sort((a, b) => {
      if (b.analytics.totalPlays !== a.analytics.totalPlays) {
        return b.analytics.totalPlays - a.analytics.totalPlays;
      }
      if (b.analytics.passRate !== a.analytics.passRate) {
        return b.analytics.passRate - a.analytics.passRate;
      }
      return b.analytics.totalScoreEarned - a.analytics.totalScoreEarned;
    });

    return {
      ok: true,
      data: {
        scopeClassId: options?.classId ?? null,
        overall,
        classrooms: classroomSummaries,
        students: studentAnalyticsList,
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      code: "DB_ERROR",
      message: err instanceof Error ? err.message : "Database error",
    };
  }
}
