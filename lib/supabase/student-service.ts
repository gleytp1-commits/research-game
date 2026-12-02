import {
  ALL_STUDENTS,
  CLASSROOMS,
  type ClassRoom,
  type StudentPrefix,
  type StudentProfile,
} from "@/data/students";
import {
  ACHIEVEMENTS,
  REWARD_SHOP_ITEMS,
  calculateLevelInfo,
  createDefaultProgress,
  type AvatarIconId,
  type AvatarThemeId,
  type StudentProgressData,
} from "@/data/student-progress";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type SupabaseSyncStatus =
  | "idle"
  | "syncing"
  | "connected"
  | "schema-missing"
  | "offline";

export interface LeaderboardEntry {
  studentId: string;
  fullName: string;
  nickname: string;
  classId: string;
  className: string;
  shortClass: string;
  studentNumber: number;
  avatarIcon: AvatarIconId;
  avatarTheme: AvatarThemeId;
  equippedGoldFrame: boolean;
  titleBadge: string;
  level: number;
  rankTitle: string;
  xp: number;
  totalScore: number;
  coins: number;
  totalMedals: number;
  medalsGold: number;
  medalsSilver: number;
  medalsBronze: number;
  achievementsCount: number;
  hasActivity: boolean;
  overallRank: number;
  classRank: number;
}

export interface ServiceResult<T = undefined> {
  ok: boolean;
  data?: T;
  schemaMissing?: boolean;
  errorMessage?: string;
}

interface ClassroomRow {
  id: string;
  name: string;
  short_name: string;
  level_group: "ประถมศึกษา" | "มัธยมศึกษา";
  display_order: number;
}

interface StudentRow {
  id: string;
  student_number: number;
  prefix: StudentPrefix;
  first_name: string;
  last_name: string;
  full_name: string;
  class_id: string;
  class_name: string;
  short_class: string;
  is_custom_registered: boolean;
}

interface StudentProfileRow {
  student_id: string;
  nickname: string;
  avatar_icon: AvatarIconId;
  avatar_theme: AvatarThemeId;
  title_badge: string;
  level?: number;
  rank_title?: string;
  xp: number;
  total_score: number;
  coins: number;
  medals_gold: number;
  medals_silver: number;
  medals_bronze: number;
  unlocked_achievement_ids: string[] | null;
  redeemed_reward_ids: string[] | null;
  equipped_gold_frame: boolean;
  pin_hash?: string | null;
  pin_updated_at?: string | null;
  last_login_at?: string | null;
}

const VALID_AVATAR_ICONS = new Set<AvatarIconId>([
  "sparkles",
  "crown",
  "shield",
  "compass",
  "wand",
  "rocket",
]);

const VALID_AVATAR_THEMES = new Set<AvatarThemeId>([
  "indigo",
  "sky",
  "rose",
  "emerald",
]);

function normalizeAvatarIcon(value: string | null | undefined): AvatarIconId {
  return value && VALID_AVATAR_ICONS.has(value as AvatarIconId)
    ? (value as AvatarIconId)
    : "sparkles";
}

function normalizeAvatarTheme(
  value: string | null | undefined
): AvatarThemeId {
  return value && VALID_AVATAR_THEMES.has(value as AvatarThemeId)
    ? (value as AvatarThemeId)
    : "indigo";
}

export function isSchemaMissingError(
  err: {
    code?: string;
    message?: string;
    details?: string | null;
    hint?: string | null;
  } | null
): boolean {
  if (!err) return false;
  if (
    err.code === "PGRST205" ||
    err.code === "PGRST204" ||
    err.code === "42P01" ||
    err.code === "42703" ||
    err.code === "42501"
  ) {
    return true;
  }
  const msg =
    `${err.message ?? ""} ${err.details ?? ""} ${err.hint ?? ""}`.toLowerCase();
  return (
    msg.includes("could not find the table") ||
    msg.includes("does not exist") ||
    msg.includes("schema cache") ||
    msg.includes("permission denied")
  );
}

function mapStudentRow(row: StudentRow): StudentProfile {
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

function toStudentRow(student: StudentProfile): StudentRow {
  return {
    id: student.id,
    student_number: student.number,
    prefix: student.prefix,
    first_name: student.firstName,
    last_name: student.lastName,
    full_name: student.fullName,
    class_id: student.classId,
    class_name: student.className,
    short_class: student.shortClass,
    is_custom_registered: Boolean(student.isCustomRegistered),
  };
}

function toProfileRow(
  studentId: string,
  progress: StudentProgressData,
  timestamps?: { lastLoginAt?: string; pinUpdatedAt?: string }
): StudentProfileRow {
  const lv = calculateLevelInfo(progress.xp);
  const row: StudentProfileRow = {
    student_id: studentId,
    nickname: progress.nickname,
    avatar_icon: progress.avatarIcon,
    avatar_theme: progress.avatarTheme,
    title_badge: progress.titleBadge,
    level: lv.level,
    rank_title: lv.rankTitle,
    xp: progress.xp,
    total_score: progress.totalScore,
    coins: progress.coins,
    medals_gold: progress.medals.gold,
    medals_silver: progress.medals.silver,
    medals_bronze: progress.medals.bronze,
    unlocked_achievement_ids: progress.unlockedAchievementIds,
    redeemed_reward_ids: progress.redeemedRewardIds,
    equipped_gold_frame: progress.equippedGoldFrame,
    pin_hash: progress.pinHash ?? null,
  };

  if (timestamps?.lastLoginAt) {
    row.last_login_at = timestamps.lastLoginAt;
  }
  if (timestamps?.pinUpdatedAt) {
    row.pin_updated_at = timestamps.pinUpdatedAt;
  }

  return row;
}

function assembleProgressData(row: StudentProfileRow): StudentProgressData {
  return {
    studentId: row.student_id,
    nickname: row.nickname,
    avatarIcon: normalizeAvatarIcon(row.avatar_icon),
    avatarTheme: normalizeAvatarTheme(row.avatar_theme),
    titleBadge: row.title_badge,
    xp: row.xp,
    totalScore: row.total_score,
    coins: row.coins,
    medals: {
      gold: row.medals_gold,
      silver: row.medals_silver,
      bronze: row.medals_bronze,
    },
    unlockedAchievementIds: row.unlocked_achievement_ids ?? [],
    redeemedRewardIds: row.redeemed_reward_ids ?? [],
    equippedGoldFrame: row.equipped_gold_frame,
    pinHash: row.pin_hash ?? null,
  };
}

export function buildClassroomsRoster(
  studentOverrides: StudentProfile[],
  customStudents: StudentProfile[],
  cloudClassrooms?: Array<{
    id: string;
    name: string;
    shortName: string;
    levelGroup: "ประถมศึกษา" | "มัธยมศึกษา";
  }>
): ClassRoom[] {
  const baseClasses =
    cloudClassrooms && cloudClassrooms.length > 0
      ? cloudClassrooms
      : CLASSROOMS.map((c) => ({
          id: c.id,
          name: c.name,
          shortName: c.shortName,
          levelGroup: c.levelGroup,
        }));

  const studentById = new Map<string, StudentProfile>();
  for (const s of ALL_STUDENTS) studentById.set(s.id, s);
  for (const s of studentOverrides) studentById.set(s.id, s);
  for (const s of customStudents) studentById.set(s.id, s);

  const allMerged = Array.from(studentById.values());

  return baseClasses.map((cls) => ({
    id: cls.id,
    name: cls.name,
    shortName: cls.shortName,
    levelGroup: cls.levelGroup,
    students: allMerged
      .filter((s) => s.classId === cls.id)
      .sort((a, b) => a.number - b.number),
  }));
}

export function buildLocalLeaderboard(
  rosterStudents: StudentProfile[],
  progressByStudent: Record<string, StudentProgressData>
): LeaderboardEntry[] {
  const studentMap = new Map<string, StudentProfile>();
  for (const s of ALL_STUDENTS) studentMap.set(s.id, s);
  for (const s of rosterStudents) studentMap.set(s.id, s);

  const rawEntries: LeaderboardEntry[] = [];
  for (const student of studentMap.values()) {
    const progress = progressByStudent[student.id];
    const hasActivity = Boolean(progress);
    const identity = progress ?? createDefaultProgress(student);
    const xp = progress ? progress.xp : 0;
    const lv = calculateLevelInfo(xp);
    const medalsGold = progress ? progress.medals.gold : 0;
    const medalsSilver = progress ? progress.medals.silver : 0;
    const medalsBronze = progress ? progress.medals.bronze : 0;

    rawEntries.push({
      studentId: student.id,
      fullName: student.fullName,
      nickname: identity.nickname,
      classId: student.classId,
      className: student.className,
      shortClass: student.shortClass,
      studentNumber: student.number,
      avatarIcon: identity.avatarIcon,
      avatarTheme: identity.avatarTheme,
      equippedGoldFrame: Boolean(progress?.equippedGoldFrame),
      titleBadge: identity.titleBadge,
      level: lv.level,
      rankTitle: lv.rankTitle,
      xp,
      totalScore: progress ? progress.totalScore : 0,
      coins: progress ? progress.coins : 0,
      totalMedals: medalsGold + medalsSilver + medalsBronze,
      medalsGold,
      medalsSilver,
      medalsBronze,
      achievementsCount: progress
        ? progress.unlockedAchievementIds.length
        : 0,
      hasActivity,
      overallRank: 0,
      classRank: 0,
    });
  }

  rawEntries.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.coins !== a.coins) return b.coins - a.coins;
    if (b.hasActivity !== a.hasActivity) return b.hasActivity ? 1 : -1;
    if (a.classId !== b.classId) return a.classId.localeCompare(b.classId);
    return a.studentNumber - b.studentNumber;
  });

  const classCounters = new Map<string, number>();
  return rawEntries.map((entry, idx) => {
    const nextClassRank = (classCounters.get(entry.classId) ?? 0) + 1;
    classCounters.set(entry.classId, nextClassRank);
    return {
      ...entry,
      overallRank: idx + 1,
      classRank: nextClassRank,
    };
  });
}

export async function fetchAllStudentsAndProgress(): Promise<
  ServiceResult<{
    allStudents: StudentProfile[];
    customStudents: StudentProfile[];
    classrooms: ClassRoom[];
    progressByStudent: Record<string, StudentProgressData>;
    leaderboard: LeaderboardEntry[];
  }>
> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const [studentsRes, profilesRes, classroomsRes] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .order("student_number", { ascending: true }),
      supabase.from("student_profiles").select("*"),
      supabase
        .from("classrooms")
        .select("*")
        .order("display_order", { ascending: true }),
    ]);

    const coreError = studentsRes.error ?? profilesRes.error;
    if (coreError) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(coreError),
        errorMessage: coreError.message,
      };
    }

    const studentRows = (studentsRes.data ?? []) as StudentRow[];
    const profileRows = (profilesRes.data ?? []) as StudentProfileRow[];
    const classroomRows = classroomsRes.error
      ? []
      : ((classroomsRes.data ?? []) as ClassroomRow[]);

    const allStudents = studentRows.map(mapStudentRow);
    const baseIds = new Set(ALL_STUDENTS.map((s) => s.id));
    const customStudents = allStudents.filter(
      (s) => s.isCustomRegistered || !baseIds.has(s.id)
    );

    const progressByStudent: Record<string, StudentProgressData> = {};
    for (const row of profileRows) {
      progressByStudent[row.student_id] = assembleProgressData(row);
    }

    const cloudClassMeta = classroomRows.map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.short_name,
      levelGroup: c.level_group,
    }));

    const classrooms = buildClassroomsRoster(
      allStudents,
      customStudents,
      cloudClassMeta
    );

    return {
      ok: true,
      data: {
        allStudents,
        customStudents,
        classrooms,
        progressByStudent,
        leaderboard: buildLocalLeaderboard(allStudents, progressByStudent),
      },
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchStudentPinHash(
  studentId: string
): Promise<ServiceResult<string | null>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("pin_hash")
      .eq("student_id", studentId)
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(error),
        errorMessage: error.message,
      };
    }

    const row = data as { pin_hash?: string | null } | null;
    return { ok: true, data: row?.pin_hash ?? null };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchStudentCloudRecord(
  studentId: string
): Promise<ServiceResult<StudentProgressData | null>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*")
      .eq("student_id", studentId)
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(error),
        errorMessage: error.message,
      };
    }

    if (!data) {
      return { ok: true, data: null };
    }

    return {
      ok: true,
      data: assembleProgressData(data as StudentProfileRow),
    };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function upsertStudentToSupabase(
  student: StudentProfile
): Promise<ServiceResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const { error } = await supabase
      .from("students")
      .upsert(toStudentRow(student), { onConflict: "id" });

    if (error) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(error),
        errorMessage: error.message,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function upsertStudentProgressToSupabase(
  student: StudentProfile,
  progress: StudentProgressData,
  timestamps?: { lastLoginAt?: string; pinUpdatedAt?: string }
): Promise<ServiceResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const studentRes = await upsertStudentToSupabase(student);
    if (!studentRes.ok) return studentRes;

    const { error } = await supabase
      .from("student_profiles")
      .upsert(toProfileRow(student.id, progress, timestamps), {
        onConflict: "student_id",
      });

    if (error) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(error),
        errorMessage: error.message,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function syncAchievementsToSupabase(
  student: StudentProfile,
  achievementIds: string[]
): Promise<ServiceResult> {
  if (achievementIds.length === 0) return { ok: true };

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  try {
    const rows = achievementIds
      .map((achId) => {
        const def = ACHIEVEMENTS.find((a) => a.id === achId);
        if (!def) return null;
        return {
          student_id: student.id,
          achievement_id: def.id,
          title: def.title,
          xp_bonus: def.xpBonus,
          coin_bonus: def.coinBonus,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (rows.length === 0) return { ok: true };

    const { error } = await supabase
      .from("student_achievements")
      .upsert(rows, { onConflict: "student_id,achievement_id" });

    if (error && !isSchemaMissingError(error)) {
      return { ok: false, errorMessage: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function syncRewardRedemptionToSupabase(
  student: StudentProfile,
  rewardId: string
): Promise<ServiceResult> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  const item = REWARD_SHOP_ITEMS.find((r) => r.id === rewardId);
  if (!item) return { ok: true };

  try {
    const { error } = await supabase.from("student_rewards").upsert(
      {
        student_id: student.id,
        reward_id: item.id,
        reward_title: item.title,
        cost_coins: item.costCoins,
      },
      { onConflict: "student_id,reward_id" }
    );

    if (error && !isSchemaMissingError(error)) {
      return { ok: false, errorMessage: error.message };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export async function fetchLeaderboardFromSupabase(options?: {
  classId?: string;
  limit?: number;
}): Promise<ServiceResult<LeaderboardEntry[]>> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { ok: false, errorMessage: "Supabase client unavailable" };
  }

  const limit = options?.limit ?? 100;

  try {
    const [studentsRes, profilesRes] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .order("student_number", { ascending: true }),
      supabase.from("student_profiles").select("*"),
    ]);

    const firstError = studentsRes.error ?? profilesRes.error;
    if (firstError) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(firstError),
        errorMessage: firstError.message,
      };
    }

    const allStudents = ((studentsRes.data ?? []) as StudentRow[]).map(
      mapStudentRow
    );
    const progressByStudent: Record<string, StudentProgressData> = {};
    for (const row of (profilesRes.data ?? []) as StudentProfileRow[]) {
      progressByStudent[row.student_id] = assembleProgressData(row);
    }

    const entries = buildLocalLeaderboard(allStudents, progressByStudent);
    const scoped = options?.classId
      ? entries.filter((entry) => entry.classId === options.classId)
      : entries;

    return { ok: true, data: scoped.slice(0, limit) };
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : "Network error",
    };
  }
}

export { createDefaultProgress };
