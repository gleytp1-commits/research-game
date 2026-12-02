export type SkillStatus = "strong" | "developing" | "needs_improvement";

export interface LearningSkillDef {
  id: string;
  nameTh: string;
  nameEn: string;
  category: string;
  description: string;
  targetPassRate: number;
  displayOrder: number;
}

export interface LearningSessionInput {
  studentId: string;
  activityId: string;
  activityTitle: string;
  stageCode: string;
  skillId: string;
  score: number;
  maxScore: number;
  durationSeconds: number;
  passed: boolean;
  attemptNumber?: number;
  mistakesCount?: number;
  playedAt?: string;
  metadata?: Record<string, unknown>;
}

export interface LearningSessionRecord extends LearningSessionInput {
  id: string;
  attemptNumber: number;
  mistakesCount: number;
  playedAt: string;
  metadata: Record<string, unknown>;
}

export interface SkillMetricSummary {
  skillId: string;
  skillNameTh: string;
  skillNameEn: string;
  category: string;
  totalPlays: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  totalScore: number;
  averageScorePct: number;
  totalDurationSeconds: number;
  masteryScore: number;
  status: SkillStatus;
  recommendation: string;
}

export interface StageMetricSummary {
  activityId: string;
  activityTitle: string;
  stageCode: string;
  skillId: string;
  totalPlays: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  bestScore: number;
  averageScore: number;
  averageDurationSeconds: number;
  lastPlayedAt: string | null;
}

export interface RecentTrendSummary {
  direction: "improving" | "stable" | "declining";
  passRateDelta: number;
  scoreDelta: number;
}

export interface StudentLearningAnalyticsSummary {
  studentId: string;
  totalPlays: number;
  totalScoreEarned: number;
  averageScore: number;
  bestScore: number;
  totalDurationSeconds: number;
  averageDurationSeconds: number;
  formattedDuration: string;
  passedCount: number;
  failedCount: number;
  passRate: number;
  strongSkills: SkillMetricSummary[];
  weakSkills: SkillMetricSummary[];
  skillBreakdown: SkillMetricSummary[];
  stageBreakdown: StageMetricSummary[];
  recentTrend: RecentTrendSummary;
  lastPlayedAt: string | null;
  updatedAt: string;
}

export interface ClassroomLearningAnalyticsSummary {
  classId: string;
  className: string;
  shortName: string;
  totalStudents: number;
  activeStudents: number;
  totalPlays: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  totalScoreEarned: number;
  averageScore: number;
  totalDurationSeconds: number;
  averageDurationSeconds: number;
  formattedDuration: string;
  topStrongSkills: Array<{
    skillId: string;
    skillNameTh: string;
    averageMasteryScore: number;
    studentCount: number;
  }>;
  topWeakSkills: Array<{
    skillId: string;
    skillNameTh: string;
    averageMasteryScore: number;
    studentCount: number;
  }>;
}

export const DEFAULT_LEARNING_SKILLS: LearningSkillDef[] = [
  {
    id: "decomposition",
    nameTh: "การแยกส่วนประกอบของปัญหา",
    nameEn: "Decomposition",
    category: "แนวคิดเชิงคำนวณ",
    description: "การแบ่งปัญหาใหญ่หรือซับซ้อนออกเป็นปัญหาย่อยที่จัดการได้ง่าย",
    targetPassRate: 70,
    displayOrder: 1,
  },
  {
    id: "pattern-recognition",
    nameTh: "การจดจำรูปแบบ",
    nameEn: "Pattern Recognition",
    category: "แนวคิดเชิงคำนวณ",
    description: "การสังเกตความเหมือน ความแตกต่าง และรูปแบบซ้ำของข้อมูลหรือปัญหา",
    targetPassRate: 70,
    displayOrder: 2,
  },
  {
    id: "abstraction",
    nameTh: "การคิดเชิงนามธรรม",
    nameEn: "Abstraction",
    category: "แนวคิดเชิงคำนวณ",
    description: "การคัดกรองรายละเอียดที่จำเป็นและตัดสิ่งที่ไม่สำคัญออก",
    targetPassRate: 70,
    displayOrder: 3,
  },
  {
    id: "algorithm-design",
    nameTh: "การออกแบบอัลกอริทึม",
    nameEn: "Algorithm Design",
    category: "การเขียนผังงานและขั้นตอนวิธี",
    description: "การวางลำดับขั้นตอน เงื่อนไข และการวนซ้ำอย่างเป็นระบบ",
    targetPassRate: 70,
    displayOrder: 4,
  },
  {
    id: "logic-reasoning",
    nameTh: "การใช้เหตุผลเชิงตรรกะ",
    nameEn: "Logical Reasoning",
    category: "ตรรกะและการแก้ปัญหา",
    description: "การวิเคราะห์เงื่อนไข จริง/เท็จ และคาดการณ์ผลลัพธ์อย่างมีเหตุผล",
    targetPassRate: 70,
    displayOrder: 5,
  },
  {
    id: "debugging",
    nameTh: "การตรวจสอบและแก้ไขข้อผิดพลาด",
    nameEn: "Debugging",
    category: "การแก้ปัญหาทางโค้ด",
    description: "การหาสาเหตุของข้อผิดพลาดในขั้นตอนวิธีหรือคำสั่งและปรับปรุงให้ถูกต้อง",
    targetPassRate: 70,
    displayOrder: 6,
  },
  {
    id: "data-analysis",
    nameTh: "การวิเคราะห์และประมวลผลข้อมูล",
    nameEn: "Data Analysis",
    category: "ข้อมูลและสารสนเทศ",
    description: "การจัดระเบียบ ตีความ และสรุปผลข้อมูลอย่างมีประสิทธิภาพ",
    targetPassRate: 70,
    displayOrder: 7,
  },
  {
    id: "digital-safety",
    nameTh: "ความปลอดภัยและพลเมืองดิจิทัล",
    nameEn: "Digital Citizenship & Safety",
    category: "พลเมืองดิจิทัล",
    description: "การรู้เท่าทันภัยออนไลน์ รักษาความเป็นส่วนตัว และใช้งานดิจิทัลอย่างปลอดภัย",
    targetPassRate: 75,
    displayOrder: 8,
  },
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatDurationThai(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  if (safeSeconds === 0) return "0 วินาที";

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} ชั่วโมง`);
  if (minutes > 0) parts.push(`${minutes} นาที`);
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds} วินาที`);

  return parts.join(" ");
}

export function validateLearningSessionInput(
  payload: unknown,
  options?: { defaultStudentId?: string }
): { ok: true; data: LearningSessionInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, errors: ["ข้อมูล session ต้องเป็น JSON object"] };
  }

  const raw = payload as Record<string, unknown>;

  const rawStudentId =
    typeof raw.studentId === "string"
      ? raw.studentId.trim()
      : options?.defaultStudentId?.trim() ?? "";
  if (!rawStudentId) {
    errors.push("กรุณาระบุ studentId");
  }

  const activityId =
    typeof raw.activityId === "string" ? raw.activityId.trim() : "";
  if (!activityId) {
    errors.push("กรุณาระบุ activityId");
  }

  const skillId = typeof raw.skillId === "string" ? raw.skillId.trim() : "";
  if (!skillId) {
    errors.push("กรุณาระบุ skillId");
  }

  const score = raw.score;
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0) {
    errors.push("score ต้องเป็นตัวเลขที่มีค่ามากกว่าหรือเท่ากับ 0");
  }

  const maxScore = raw.maxScore;
  if (
    typeof maxScore !== "number" ||
    !Number.isFinite(maxScore) ||
    maxScore <= 0
  ) {
    errors.push("maxScore ต้องเป็นตัวเลขที่มากกว่า 0");
  }

  const durationSeconds = raw.durationSeconds;
  if (
    typeof durationSeconds !== "number" ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 0
  ) {
    errors.push("durationSeconds ต้องเป็นตัวเลขที่มีค่ามากกว่าหรือเท่ากับ 0");
  }

  if (typeof raw.passed !== "boolean") {
    errors.push("passed ต้องเป็นค่า boolean (true หรือ false)");
  }

  let attemptNumber: number | undefined;
  if (raw.attemptNumber !== undefined) {
    if (
      typeof raw.attemptNumber !== "number" ||
      !Number.isInteger(raw.attemptNumber) ||
      raw.attemptNumber < 1
    ) {
      errors.push("attemptNumber ต้องเป็นจำนวนเต็มที่มากกว่าหรือเท่ากับ 1");
    } else {
      attemptNumber = raw.attemptNumber;
    }
  }

  let mistakesCount: number | undefined;
  if (raw.mistakesCount !== undefined) {
    if (
      typeof raw.mistakesCount !== "number" ||
      !Number.isInteger(raw.mistakesCount) ||
      raw.mistakesCount < 0
    ) {
      errors.push("mistakesCount ต้องเป็นจำนวนเต็มที่มากกว่าหรือเท่ากับ 0");
    } else {
      mistakesCount = raw.mistakesCount;
    }
  }

  let playedAt: string | undefined;
  if (raw.playedAt !== undefined) {
    if (
      typeof raw.playedAt !== "string" ||
      Number.isNaN(Date.parse(raw.playedAt))
    ) {
      errors.push("playedAt ต้องเป็นรูปแบบวันเวลา ISO ที่ถูกต้อง");
    } else {
      playedAt = new Date(raw.playedAt).toISOString();
    }
  }

  let metadata: Record<string, unknown> | undefined;
  if (raw.metadata !== undefined) {
    if (
      !raw.metadata ||
      typeof raw.metadata !== "object" ||
      Array.isArray(raw.metadata)
    ) {
      errors.push("metadata ต้องเป็น object");
    } else {
      metadata = raw.metadata as Record<string, unknown>;
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const stageCode =
    typeof raw.stageCode === "string" && raw.stageCode.trim()
      ? raw.stageCode.trim()
      : "stage-1";

  const activityTitle =
    typeof raw.activityTitle === "string" && raw.activityTitle.trim()
      ? raw.activityTitle.trim()
      : activityId;

  return {
    ok: true,
    data: {
      studentId: rawStudentId,
      activityId,
      activityTitle,
      stageCode,
      skillId,
      score: Math.round(score as number),
      maxScore: Math.round(maxScore as number),
      durationSeconds: Math.round(durationSeconds as number),
      passed: raw.passed as boolean,
      ...(attemptNumber !== undefined ? { attemptNumber } : {}),
      ...(mistakesCount !== undefined ? { mistakesCount } : {}),
      ...(playedAt !== undefined ? { playedAt } : {}),
      ...(metadata !== undefined ? { metadata } : {}),
    },
  };
}

function buildSkillRecommendation(
  skillNameTh: string,
  status: SkillStatus,
  passRate: number,
  failedCount: number
): string {
  if (status === "strong") {
    return `ทำได้ดีมากในทักษะ${skillNameTh} (อัตราผ่าน ${passRate}%) สามารถต่อยอดสู่โจทย์ท้าทายระดับสูงได้`;
  }
  if (status === "needs_improvement") {
    return `ควรฝึกทบทวนทักษะ${skillNameTh}เพิ่มเติม (อัตราผ่าน ${passRate}% และไม่ผ่าน ${failedCount} ครั้ง) โดยค่อย ๆ วิเคราะห์ทีละขั้นตอนก่อนส่งคำตอบ`;
  }
  return `ทักษะ${skillNameTh}กำลังพัฒนาได้ดี (อัตราผ่าน ${passRate}%) ลองฝึกซ้ำอีกเล็กน้อยเพื่อก้าวสู่ระดับเชี่ยวชาญ`;
}

function classifySkillStatus(
  masteryScore: number,
  passRate: number,
  failedCount: number
): SkillStatus {
  if (masteryScore >= 75 && passRate >= 70) {
    return "strong";
  }
  if (
    masteryScore < 65 ||
    passRate < 60 ||
    (failedCount >= 2 && passRate < 75)
  ) {
    return "needs_improvement";
  }
  return "developing";
}

function computeRecentTrend(
  sortedAscSessions: LearningSessionRecord[]
): RecentTrendSummary {
  const count = sortedAscSessions.length;
  if (count < 2) {
    return { direction: "stable", passRateDelta: 0, scoreDelta: 0 };
  }

  let previousSlice: LearningSessionRecord[];
  let recentSlice: LearningSessionRecord[];

  if (count >= 10) {
    recentSlice = sortedAscSessions.slice(-5);
    previousSlice = sortedAscSessions.slice(-10, -5);
  } else {
    const mid = Math.floor(count / 2);
    previousSlice = sortedAscSessions.slice(0, mid);
    recentSlice = sortedAscSessions.slice(mid);
  }

  const calcPassRate = (list: LearningSessionRecord[]) =>
    (list.filter((s) => s.passed).length / list.length) * 100;
  const calcAvgScorePct = (list: LearningSessionRecord[]) =>
    (list.reduce(
      (sum, s) => sum + (s.maxScore > 0 ? (s.score / s.maxScore) * 100 : 0),
      0
    ) /
      list.length);

  const passRateDelta = round2(
    calcPassRate(recentSlice) - calcPassRate(previousSlice)
  );
  const scoreDelta = round2(
    calcAvgScorePct(recentSlice) - calcAvgScorePct(previousSlice)
  );

  let direction: RecentTrendSummary["direction"] = "stable";
  if (passRateDelta >= 5 || (passRateDelta >= 0 && scoreDelta >= 5)) {
    direction = "improving";
  } else if (passRateDelta <= -5 || (passRateDelta <= 0 && scoreDelta <= -5)) {
    direction = "declining";
  }

  return { direction, passRateDelta, scoreDelta };
}

export function computeStudentLearningAnalytics(
  studentId: string,
  sessions: LearningSessionRecord[],
  skills: LearningSkillDef[] = DEFAULT_LEARNING_SKILLS
): StudentLearningAnalyticsSummary {
  const nowIso = new Date().toISOString();
  const skillMap = new Map<string, LearningSkillDef>();
  for (const skill of skills) {
    skillMap.set(skill.id, skill);
  }

  const totalPlays = sessions.length;
  if (totalPlays === 0) {
    return {
      studentId,
      totalPlays: 0,
      totalScoreEarned: 0,
      averageScore: 0,
      bestScore: 0,
      totalDurationSeconds: 0,
      averageDurationSeconds: 0,
      formattedDuration: formatDurationThai(0),
      passedCount: 0,
      failedCount: 0,
      passRate: 0,
      strongSkills: [],
      weakSkills: [],
      skillBreakdown: [],
      stageBreakdown: [],
      recentTrend: { direction: "stable", passRateDelta: 0, scoreDelta: 0 },
      lastPlayedAt: null,
      updatedAt: nowIso,
    };
  }

  const sortedAsc = [...sessions].sort(
    (a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt)
  );

  let totalScoreEarned = 0;
  let bestScore = 0;
  let totalDurationSeconds = 0;
  let passedCount = 0;

  const bySkill = new Map<string, LearningSessionRecord[]>();
  const byStage = new Map<string, LearningSessionRecord[]>();

  for (const session of sortedAsc) {
    totalScoreEarned += session.score;
    if (session.score > bestScore) bestScore = session.score;
    totalDurationSeconds += session.durationSeconds;
    if (session.passed) passedCount += 1;

    const skillBucket = bySkill.get(session.skillId);
    if (skillBucket) {
      skillBucket.push(session);
    } else {
      bySkill.set(session.skillId, [session]);
    }

    const stageKey = `${session.activityId}::${session.stageCode}`;
    const stageBucket = byStage.get(stageKey);
    if (stageBucket) {
      stageBucket.push(session);
    } else {
      byStage.set(stageKey, [session]);
    }
  }

  const failedCount = totalPlays - passedCount;
  const passRate = round2((passedCount / totalPlays) * 100);
  const averageScore = round2(totalScoreEarned / totalPlays);
  const averageDurationSeconds = round2(totalDurationSeconds / totalPlays);

  const skillBreakdown: SkillMetricSummary[] = [];
  for (const [skillId, bucket] of bySkill.entries()) {
    const def = skillMap.get(skillId);
    const skillNameTh = def?.nameTh ?? skillId;
    const skillNameEn = def?.nameEn ?? skillId;
    const category = def?.category ?? "ทักษะวิทยาการคำนวณ";

    const sTotal = bucket.length;
    const sPassed = bucket.filter((s) => s.passed).length;
    const sFailed = sTotal - sPassed;
    const sPassRate = round2((sPassed / sTotal) * 100);
    const sTotalScore = bucket.reduce((sum, s) => sum + s.score, 0);
    const sDuration = bucket.reduce((sum, s) => sum + s.durationSeconds, 0);
    const sAvgScorePct = round2(
      bucket.reduce(
        (sum, s) =>
          sum + Math.min(100, s.maxScore > 0 ? (s.score / s.maxScore) * 100 : 0),
        0
      ) / sTotal
    );

    const masteryScore = round2(0.6 * sPassRate + 0.4 * sAvgScorePct);
    const status = classifySkillStatus(masteryScore, sPassRate, sFailed);

    skillBreakdown.push({
      skillId,
      skillNameTh,
      skillNameEn,
      category,
      totalPlays: sTotal,
      passedCount: sPassed,
      failedCount: sFailed,
      passRate: sPassRate,
      totalScore: sTotalScore,
      averageScorePct: sAvgScorePct,
      totalDurationSeconds: sDuration,
      masteryScore,
      status,
      recommendation: buildSkillRecommendation(
        skillNameTh,
        status,
        sPassRate,
        sFailed
      ),
    });
  }

  skillBreakdown.sort((a, b) => b.masteryScore - a.masteryScore);

  const strongSkills = skillBreakdown
    .filter((s) => s.status === "strong")
    .sort((a, b) => b.masteryScore - a.masteryScore);

  const weakSkills = skillBreakdown
    .filter((s) => s.status === "needs_improvement")
    .sort((a, b) => a.masteryScore - b.masteryScore);

  const stageBreakdown: StageMetricSummary[] = [];
  for (const bucket of byStage.values()) {
    const sample = bucket[bucket.length - 1];
    const stTotal = bucket.length;
    const stPassed = bucket.filter((s) => s.passed).length;
    const stFailed = stTotal - stPassed;
    const stPassRate = round2((stPassed / stTotal) * 100);
    const stTotalScore = bucket.reduce((sum, s) => sum + s.score, 0);
    const stBestScore = bucket.reduce(
      (max, s) => (s.score > max ? s.score : max),
      0
    );
    const stTotalDur = bucket.reduce((sum, s) => sum + s.durationSeconds, 0);

    stageBreakdown.push({
      activityId: sample.activityId,
      activityTitle: sample.activityTitle,
      stageCode: sample.stageCode,
      skillId: sample.skillId,
      totalPlays: stTotal,
      passedCount: stPassed,
      failedCount: stFailed,
      passRate: stPassRate,
      bestScore: stBestScore,
      averageScore: round2(stTotalScore / stTotal),
      averageDurationSeconds: round2(stTotalDur / stTotal),
      lastPlayedAt: sample.playedAt,
    });
  }

  stageBreakdown.sort((a, b) =>
    Date.parse(b.lastPlayedAt ?? "") - Date.parse(a.lastPlayedAt ?? "")
  );

  return {
    studentId,
    totalPlays,
    totalScoreEarned,
    averageScore,
    bestScore,
    totalDurationSeconds,
    averageDurationSeconds,
    formattedDuration: formatDurationThai(totalDurationSeconds),
    passedCount,
    failedCount,
    passRate,
    strongSkills,
    weakSkills,
    skillBreakdown,
    stageBreakdown,
    recentTrend: computeRecentTrend(sortedAsc),
    lastPlayedAt: sortedAsc[sortedAsc.length - 1]?.playedAt ?? null,
    updatedAt: nowIso,
  };
}

export function computeClassroomLearningAnalytics(
  classMeta: {
    classId: string;
    className: string;
    shortName: string;
    totalStudents: number;
  },
  studentSummaries: StudentLearningAnalyticsSummary[]
): ClassroomLearningAnalyticsSummary {
  const activeSummaries = studentSummaries.filter((s) => s.totalPlays > 0);
  const totalPlays = activeSummaries.reduce((sum, s) => sum + s.totalPlays, 0);
  const passedCount = activeSummaries.reduce(
    (sum, s) => sum + s.passedCount,
    0
  );
  const failedCount = activeSummaries.reduce(
    (sum, s) => sum + s.failedCount,
    0
  );
  const totalScoreEarned = activeSummaries.reduce(
    (sum, s) => sum + s.totalScoreEarned,
    0
  );
  const totalDurationSeconds = activeSummaries.reduce(
    (sum, s) => sum + s.totalDurationSeconds,
    0
  );

  const skillAcc = new Map<
    string,
    { skillNameTh: string; masterySum: number; studentCount: number }
  >();

  for (const summary of activeSummaries) {
    for (const sk of summary.skillBreakdown) {
      const curr = skillAcc.get(sk.skillId);
      if (curr) {
        curr.masterySum += sk.masteryScore;
        curr.studentCount += 1;
      } else {
        skillAcc.set(sk.skillId, {
          skillNameTh: sk.skillNameTh,
          masterySum: sk.masteryScore,
          studentCount: 1,
        });
      }
    }
  }

  const skillAverages = Array.from(skillAcc.entries()).map(([skillId, acc]) => ({
    skillId,
    skillNameTh: acc.skillNameTh,
    averageMasteryScore: round2(acc.masterySum / acc.studentCount),
    studentCount: acc.studentCount,
  }));

  const topStrongSkills = [...skillAverages]
    .filter((s) => s.averageMasteryScore >= 75)
    .sort((a, b) => b.averageMasteryScore - a.averageMasteryScore)
    .slice(0, 4);

  const topWeakSkills = [...skillAverages]
    .filter((s) => s.averageMasteryScore < 65)
    .sort((a, b) => a.averageMasteryScore - b.averageMasteryScore)
    .slice(0, 4);

  return {
    classId: classMeta.classId,
    className: classMeta.className,
    shortName: classMeta.shortName,
    totalStudents: classMeta.totalStudents,
    activeStudents: activeSummaries.length,
    totalPlays,
    passedCount,
    failedCount,
    passRate: totalPlays > 0 ? round2((passedCount / totalPlays) * 100) : 0,
    totalScoreEarned,
    averageScore:
      totalPlays > 0 ? round2(totalScoreEarned / totalPlays) : 0,
    totalDurationSeconds,
    averageDurationSeconds:
      totalPlays > 0 ? round2(totalDurationSeconds / totalPlays) : 0,
    formattedDuration: formatDurationThai(totalDurationSeconds),
    topStrongSkills,
    topWeakSkills,
  };
}
