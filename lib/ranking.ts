import type { ClassRoom } from "@/data/students";
import type { LeaderboardEntry } from "@/lib/supabase/student-service";

export type RankingScope = "all" | "class";
export type RankingSortBy = "score" | "xp" | "coins";

export interface RankedStudentEntry extends LeaderboardEntry {
  displayRank: number;
  metricOverallRank: number;
  metricClassRank: number;
}

export interface ClassroomRankSummary {
  classId: string;
  className: string;
  shortName: string;
  levelGroup: "ประถมศึกษา" | "มัธยมศึกษา";
  studentCount: number;
  activeCount: number;
  totalScore: number;
  totalXp: number;
  averageScore: number;
  topStudent: RankedStudentEntry | null;
}

export function compareLeaderboardEntries(
  a: LeaderboardEntry,
  b: LeaderboardEntry,
  sortBy: RankingSortBy
): number {
  if (sortBy === "xp") {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.coins !== a.coins) return b.coins - a.coins;
  } else if (sortBy === "coins") {
    if (b.coins !== a.coins) return b.coins - a.coins;
    if (b.totalMedals !== a.totalMedals) return b.totalMedals - a.totalMedals;
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.xp !== a.xp) return b.xp - a.xp;
  } else {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.coins !== a.coins) return b.coins - a.coins;
  }

  if (b.hasActivity !== a.hasActivity) return b.hasActivity ? 1 : -1;
  if (a.classId !== b.classId) return a.classId.localeCompare(b.classId);
  return a.studentNumber - b.studentNumber;
}

export function computeRankedBoard(
  entries: LeaderboardEntry[],
  options: {
    scope: RankingScope;
    classId?: string;
    sortBy?: RankingSortBy;
    activeOnly?: boolean;
    searchQuery?: string;
  }
): {
  allRanked: RankedStudentEntry[];
  scopedRanked: RankedStudentEntry[];
  filtered: RankedStudentEntry[];
} {
  const sortBy = options.sortBy ?? "score";
  const sorted = [...entries].sort((a, b) =>
    compareLeaderboardEntries(a, b, sortBy)
  );

  const classCounters = new Map<string, number>();
  const allRanked: RankedStudentEntry[] = sorted.map((entry, idx) => {
    const classRank = (classCounters.get(entry.classId) ?? 0) + 1;
    classCounters.set(entry.classId, classRank);
    const overallRank = idx + 1;
    return {
      ...entry,
      displayRank: overallRank,
      metricOverallRank: overallRank,
      metricClassRank: classRank,
    };
  });

  const scopedRanked: RankedStudentEntry[] =
    options.scope === "class" && options.classId
      ? allRanked
          .filter((entry) => entry.classId === options.classId)
          .map((entry) => ({
            ...entry,
            displayRank: entry.metricClassRank,
          }))
      : allRanked;

  const normalizedQuery = options.searchQuery?.trim().toLowerCase() ?? "";
  const filtered = scopedRanked.filter((entry) => {
    if (options.activeOnly && !entry.hasActivity) return false;
    if (!normalizedQuery) return true;
    return (
      entry.fullName.toLowerCase().includes(normalizedQuery) ||
      entry.nickname.toLowerCase().includes(normalizedQuery) ||
      entry.shortClass.toLowerCase().includes(normalizedQuery) ||
      entry.className.toLowerCase().includes(normalizedQuery) ||
      String(entry.studentNumber).includes(normalizedQuery)
    );
  });

  return {
    allRanked,
    scopedRanked,
    filtered,
  };
}

export function buildClassroomRankSummaries(
  classrooms: ClassRoom[],
  allRanked: RankedStudentEntry[]
): ClassroomRankSummary[] {
  return classrooms.map((cls) => {
    const classEntries = allRanked.filter((e) => e.classId === cls.id);
    const studentCount = Math.max(cls.students.length, classEntries.length);
    const activeCount = classEntries.filter((e) => e.hasActivity).length;
    const totalScore = classEntries.reduce((sum, e) => sum + e.totalScore, 0);
    const totalXp = classEntries.reduce((sum, e) => sum + e.xp, 0);
    const averageScore =
      studentCount > 0 ? Math.round(totalScore / studentCount) : 0;

    return {
      classId: cls.id,
      className: cls.name,
      shortName: cls.shortName,
      levelGroup: cls.levelGroup,
      studentCount,
      activeCount,
      totalScore,
      totalXp,
      averageScore,
      topStudent: classEntries[0] ?? null,
    };
  });
}

export function getNextRankGap(
  target: RankedStudentEntry,
  list: RankedStudentEntry[],
  sortBy: RankingSortBy
): {
  targetRank: number;
  gapAmount: number;
  unitLabel: string;
  aheadStudentName: string;
} | null {
  const index = list.findIndex((entry) => entry.studentId === target.studentId);
  if (index <= 0) return null;

  const ahead = list[index - 1];
  if (!ahead) return null;

  if (sortBy === "xp") {
    return {
      targetRank: ahead.displayRank,
      gapAmount: Math.max(0, ahead.xp - target.xp),
      unitLabel: "XP",
      aheadStudentName: ahead.nickname || ahead.fullName,
    };
  }

  if (sortBy === "coins") {
    return {
      targetRank: ahead.displayRank,
      gapAmount: Math.max(0, ahead.coins - target.coins),
      unitLabel: "เหรียญ",
      aheadStudentName: ahead.nickname || ahead.fullName,
    };
  }

  return {
    targetRank: ahead.displayRank,
    gapAmount: Math.max(0, ahead.totalScore - target.totalScore),
    unitLabel: "คะแนน",
    aheadStudentName: ahead.nickname || ahead.fullName,
  };
}
