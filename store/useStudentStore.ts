import { create } from "zustand";
import {
  ALL_STUDENTS,
  CLASSROOMS,
  type ClassRoom,
  type StudentPrefix,
  type StudentProfile,
} from "@/data/students";
import {
  calculateLevelInfo,
  createDefaultProgress,
  getAchievementById,
  REWARD_SHOP_ITEMS,
  type AvatarIconId,
  type AvatarThemeId,
  type StudentProgressData,
} from "@/data/student-progress";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { hashStudentPin, isValidPin, verifyStudentPin } from "@/lib/pin-hash";
import {
  buildClassroomsRoster,
  buildLocalLeaderboard,
  fetchAllStudentsAndProgress,
  fetchStudentCloudRecord,
  fetchStudentPinHash,
  syncAchievementsToSupabase,
  syncRewardRedemptionToSupabase,
  upsertStudentProgressToSupabase,
  upsertStudentToSupabase,
  type LeaderboardEntry,
  type ServiceResult,
  type SupabaseSyncStatus,
} from "@/lib/supabase/student-service";

const CURRENT_STUDENT_KEY = "cs-game-hub-student-v1";
const REGISTERED_STUDENTS_KEY = "cs-game-hub-registered-students-v1";
const CLOUD_STUDENTS_KEY = "cs-game-hub-cloud-students-v1";
const STUDENT_PROGRESS_KEY = "cs-game-hub-progress-v1";

export interface RegisterStudentInput {
  prefix: StudentPrefix;
  firstName: string;
  lastName: string;
  nickname?: string;
  classId: string;
  number?: number;
  avatarIcon: AvatarIconId;
  avatarTheme: AvatarThemeId;
  pin: string;
}

export interface UpdateProfileInput {
  prefix?: StudentPrefix;
  firstName?: string;
  lastName?: string;
  classId?: string;
  number?: number;
  nickname?: string;
  avatarIcon?: AvatarIconId;
  avatarTheme?: AvatarThemeId;
  titleBadge?: string;
}

export interface ProgressToastItem {
  id: string;
  title: string;
  description: string;
  emoji: string;
  tone: "achievement" | "level" | "reward" | "medal";
}

export interface LoginTransitionPayload {
  id: string;
  student: StudentProfile;
  kind: "register" | "first-login" | "returning";
}

interface StudentState {
  currentStudent: StudentProfile | null;
  cloudStudents: StudentProfile[];
  registeredStudents: StudentProfile[];
  classrooms: ClassRoom[];
  progressByStudent: Record<string, StudentProgressData>;
  leaderboard: LeaderboardEntry[];
  syncStatus: SupabaseSyncStatus;
  lastSyncedAt: string | null;
  isHydrated: boolean;
  loginModalOpen: boolean;
  dismissedPrompt: boolean;
  recentToast: ProgressToastItem | null;
  loginTransition: LoginTransitionPayload | null;
  hydrateStudent: () => void;
  syncFromSupabase: () => Promise<void>;
  checkStudentPinStatus: (
    studentId: string
  ) => Promise<{ hasPin: boolean; pinHash: string | null }>;
  completeLoginWithNewPin: (
    student: StudentProfile,
    pin: string
  ) => { ok: boolean; error?: string };
  verifyPinAndLogin: (
    student: StudentProfile,
    pin: string,
    expectedHash?: string | null
  ) => { ok: boolean; error?: string };
  changeStudentPin: (
    currentPin: string,
    newPin: string
  ) => { ok: boolean; error?: string };
  login: (student: StudentProfile) => void;
  registerStudent: (input: RegisterStudentInput) => StudentProfile;
  logout: () => void;
  openLoginModal: () => void;
  closeLoginModal: (dismissPrompt?: boolean) => void;
  updateProfile: (updates: UpdateProfileInput) => void;
  redeemReward: (rewardId: string) => void;
  recordMazeStageResult: (input: {
    stageId: number;
    stageTitle: string;
    won: boolean;
    score: number;
    xpEarned: number;
    coinsEarned: number;
    medal: "gold" | "silver" | "bronze" | null;
  }) => void;
  dismissToast: () => void;
  clearLoginTransition: () => void;
}

function readStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function formatCurrentTimeLabel(): string {
  return new Date().toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function resolveStatusFromResult(
  res: ServiceResult<unknown>
): SupabaseSyncStatus {
  if (res.ok) return "connected";
  if (res.schemaMissing) return "schema-missing";
  return "offline";
}

function mergeProgressRecords(
  local: StudentProgressData | undefined,
  cloud: StudentProgressData | undefined
): StudentProgressData | undefined {
  if (!local) return cloud;
  if (!cloud) return local;

  const preferLocal =
    local.xp >= cloud.xp && local.totalScore >= cloud.totalScore;
  const primary = preferLocal ? local : cloud;

  return {
    ...primary,
    medals: {
      gold: Math.max(cloud.medals.gold, local.medals.gold),
      silver: Math.max(cloud.medals.silver, local.medals.silver),
      bronze: Math.max(cloud.medals.bronze, local.medals.bronze),
    },
    unlockedAchievementIds: Array.from(
      new Set([
        ...cloud.unlockedAchievementIds,
        ...local.unlockedAchievementIds,
      ])
    ),
    redeemedRewardIds: Array.from(
      new Set([...cloud.redeemedRewardIds, ...local.redeemedRewardIds])
    ),
    equippedGoldFrame: cloud.equippedGoldFrame || local.equippedGoldFrame,
    pinHash: cloud.pinHash ?? local.pinHash ?? null,
  };
}

function applyUnlockedAchievements(
  progress: StudentProgressData,
  candidateIds: string[],
  levelBefore: number
): {
  nextProgress: StudentProgressData;
  newlyUnlocked: string[];
  leveledUpTo: number | null;
} {
  let xp = progress.xp;
  let coins = progress.coins;
  const unlocked = [...progress.unlockedAchievementIds];
  const newlyUnlocked: string[] = [];

  for (const id of candidateIds) {
    if (!id || unlocked.includes(id)) continue;
    const def = getAchievementById(id);
    if (!def) continue;
    unlocked.push(id);
    newlyUnlocked.push(id);
    xp += def.xpBonus;
    coins += def.coinBonus;
  }

  let levelAfter = calculateLevelInfo(xp).level;
  if (levelAfter >= 3 && !unlocked.includes("level-up-3")) {
    const lvDef = getAchievementById("level-up-3");
    if (lvDef) {
      unlocked.push("level-up-3");
      newlyUnlocked.push("level-up-3");
      xp += lvDef.xpBonus;
      coins += lvDef.coinBonus;
      levelAfter = calculateLevelInfo(xp).level;
    }
  }

  if (progress.totalScore >= 500 && !unlocked.includes("high-scorer")) {
    const hsDef = getAchievementById("high-scorer");
    if (hsDef) {
      unlocked.push("high-scorer");
      newlyUnlocked.push("high-scorer");
      xp += hsDef.xpBonus;
      coins += hsDef.coinBonus;
      levelAfter = calculateLevelInfo(xp).level;
    }
  }

  return {
    nextProgress: {
      ...progress,
      xp,
      coins,
      unlockedAchievementIds: unlocked,
    },
    newlyUnlocked,
    leveledUpTo: levelAfter > levelBefore ? levelAfter : null,
  };
}

let toastSeq = 0;
function nextToastId(prefix: string): string {
  toastSeq += 1;
  return `${prefix}-${toastSeq}`;
}

export const useStudentStore = create<StudentState>((set, get) => ({
  currentStudent: null,
  cloudStudents: [],
  registeredStudents: [],
  classrooms: CLASSROOMS,
  progressByStudent: {},
  leaderboard: [],
  syncStatus: "idle",
  lastSyncedAt: null,
  isHydrated: false,
  loginModalOpen: false,
  dismissedPrompt: false,
  recentToast: null,
  loginTransition: null,

  hydrateStudent: () => {
    if (typeof window === "undefined") return;
    try {
      const savedRegistered = readStorageJson<StudentProfile[]>(
        REGISTERED_STUDENTS_KEY,
        []
      );
      const validRegistered = Array.isArray(savedRegistered)
        ? savedRegistered
        : [];

      const savedCloudStudents = readStorageJson<StudentProfile[]>(
        CLOUD_STUDENTS_KEY,
        []
      );
      const validCloudStudents = Array.isArray(savedCloudStudents)
        ? savedCloudStudents
        : [];

      const savedProgress = readStorageJson<Record<string, StudentProgressData>>(
        STUDENT_PROGRESS_KEY,
        {}
      );
      const nextProgressMap: Record<string, StudentProgressData> =
        savedProgress && typeof savedProgress === "object"
          ? { ...savedProgress }
          : {};

      const classrooms = buildClassroomsRoster(
        validCloudStudents,
        validRegistered
      );
      const rosterAll = classrooms.flatMap((c) => c.students);

      const savedId = window.localStorage.getItem(CURRENT_STUDENT_KEY);
      const found = savedId
        ? rosterAll.find((s) => s.id === savedId) ?? null
        : null;

      if (found && !nextProgressMap[found.id]) {
        nextProgressMap[found.id] = createDefaultProgress(found);
        writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);
      }

      set({
        currentStudent: found,
        cloudStudents: validCloudStudents,
        registeredStudents: validRegistered,
        classrooms,
        progressByStudent: nextProgressMap,
        leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
        isHydrated: true,
      });

      void get().syncFromSupabase();
    } catch {
      set({ isHydrated: true });
    }
  },

  syncFromSupabase: async () => {
    if (!isSupabaseConfigured()) {
      set((state) => {
        const rosterAll = state.classrooms.flatMap((c) => c.students);
        return {
          syncStatus: "offline",
          leaderboard: buildLocalLeaderboard(
            rosterAll,
            state.progressByStudent
          ),
        };
      });
      return;
    }

    set({ syncStatus: "syncing" });

    const res = await fetchAllStudentsAndProgress();
    if (!res.ok || !res.data) {
      set((state) => {
        const rosterAll = state.classrooms.flatMap((c) => c.students);
        return {
          syncStatus: resolveStatusFromResult(res),
          leaderboard: buildLocalLeaderboard(
            rosterAll,
            state.progressByStudent
          ),
        };
      });
      return;
    }

    const cloudData = res.data;
    const {
      registeredStudents: localRegistered,
      progressByStudent: localProgress,
      currentStudent,
    } = get();

    const cloudById = new Map<string, StudentProfile>();
    for (const s of cloudData.allStudents) cloudById.set(s.id, s);

    const localOnlyStudents: StudentProfile[] = [];
    const customMap = new Map<string, StudentProfile>();
    for (const s of cloudData.customStudents) customMap.set(s.id, s);
    for (const s of localRegistered) {
      if (!cloudById.has(s.id)) {
        localOnlyStudents.push(s);
      }
      if (!customMap.has(s.id)) {
        customMap.set(s.id, s);
      }
    }

    const mergedRegistered = Array.from(customMap.values());
    const mergedClassrooms = buildClassroomsRoster(
      cloudData.allStudents,
      localOnlyStudents,
      cloudData.classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        shortName: c.shortName,
        levelGroup: c.levelGroup,
      }))
    );
    const mergedRosterAll = mergedClassrooms.flatMap((c) => c.students);

    const rosterLookup = new Map<string, StudentProfile>();
    for (const s of ALL_STUDENTS) rosterLookup.set(s.id, s);
    for (const s of mergedRosterAll) rosterLookup.set(s.id, s);

    const allStudentIds = new Set<string>([
      ...Object.keys(cloudData.progressByStudent),
      ...Object.keys(localProgress),
    ]);
    const mergedProgressMap: Record<string, StudentProgressData> = {};
    const localAheadToPush: Array<{
      student: StudentProfile;
      progress: StudentProgressData;
    }> = [];

    for (const sid of allStudentIds) {
      const localRec = localProgress[sid];
      const cloudRec = cloudData.progressByStudent[sid];
      const merged = mergeProgressRecords(localRec, cloudRec);
      if (!merged) continue;
      mergedProgressMap[sid] = merged;

      const rosterStudent = rosterLookup.get(sid);
      if (
        rosterStudent &&
        localRec &&
        (!cloudRec ||
          localRec.xp > cloudRec.xp ||
          localRec.totalScore > cloudRec.totalScore ||
          (!cloudRec.pinHash && Boolean(localRec.pinHash)))
      ) {
        localAheadToPush.push({ student: rosterStudent, progress: merged });
      }
    }

    writeStorageJson(CLOUD_STUDENTS_KEY, cloudData.allStudents);
    writeStorageJson(REGISTERED_STUDENTS_KEY, mergedRegistered);
    writeStorageJson(STUDENT_PROGRESS_KEY, mergedProgressMap);

    const refreshedCurrent = currentStudent
      ? rosterLookup.get(currentStudent.id) ?? currentStudent
      : null;

    set({
      currentStudent: refreshedCurrent,
      cloudStudents: cloudData.allStudents,
      registeredStudents: mergedRegistered,
      classrooms: mergedClassrooms,
      progressByStudent: mergedProgressMap,
      leaderboard: buildLocalLeaderboard(mergedRosterAll, mergedProgressMap),
      syncStatus: "connected",
      lastSyncedAt: formatCurrentTimeLabel(),
    });

    for (const student of localOnlyStudents) {
      void upsertStudentToSupabase(student);
    }
    for (const item of localAheadToPush) {
      void upsertStudentProgressToSupabase(item.student, item.progress);
      void syncAchievementsToSupabase(
        item.student,
        item.progress.unlockedAchievementIds
      );
    }
  },

  checkStudentPinStatus: async (studentId) => {
    const localHash = get().progressByStudent[studentId]?.pinHash ?? null;

    if (isSupabaseConfigured()) {
      const res = await fetchStudentPinHash(studentId);
      if (res.ok) {
        const cloudHash = res.data ?? null;
        if (cloudHash) {
          const existing = get().progressByStudent[studentId];
          if (existing && existing.pinHash !== cloudHash) {
            const updatedMap = {
              ...get().progressByStudent,
              [studentId]: { ...existing, pinHash: cloudHash },
            };
            writeStorageJson(STUDENT_PROGRESS_KEY, updatedMap);
            set({ progressByStudent: updatedMap, syncStatus: "connected" });
          } else {
            set({ syncStatus: "connected" });
          }
          return { hasPin: true, pinHash: cloudHash };
        }
        set({ syncStatus: "connected" });
      } else {
        set({ syncStatus: resolveStatusFromResult(res) });
      }
    }

    return { hasPin: Boolean(localHash), pinHash: localHash };
  },

  completeLoginWithNewPin: (student, pin) => {
    if (!isValidPin(pin)) {
      return {
        ok: false,
        error: "กรุณากรอกรหัส 2 ชั้นเป็นตัวเลข 4 หลัก",
      };
    }

    const pinHash = hashStudentPin(student.id, pin);
    const { progressByStudent, classrooms } = get();
    const existing = progressByStudent[student.id];

    const baseProgress: StudentProgressData = existing
      ? { ...existing, pinHash }
      : createDefaultProgress(student, { pinHash });

    const levelBefore = calculateLevelInfo(baseProgress.xp).level;
    const { nextProgress } = applyUnlockedAchievements(
      baseProgress,
      ["pin-guardian"],
      levelBefore
    );

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [student.id]: nextProgress,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CURRENT_STUDENT_KEY, student.id);
      } catch {
        // Ignore storage errors
      }
      writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);
    }

    const rosterAll = classrooms.flatMap((c) => c.students);

    set({
      currentStudent: student,
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      loginModalOpen: false,
      dismissedPrompt: false,
      loginTransition: {
        id: nextToastId("portal"),
        student,
        kind: "first-login",
      },
      recentToast: existing
        ? {
            id: nextToastId("pin"),
            title: "ตั้งรหัส 2 ชั้นสำเร็จ! (+30 XP, +20 🪙)",
            description: "ปลดล็อก Badge ผู้พิทักษ์รหัส 2 ชั้น เรียบร้อย",
            emoji: "🔐",
            tone: "achievement",
          }
        : {
            id: nextToastId("login"),
            title: "ตั้งรหัสและเข้าสู่ระบบสำเร็จ!",
            description: `รับโบนัส Badge เริ่มต้น & รหัส 2 ชั้น (+55 XP, +35 🪙)`,
            emoji: "🔐",
            tone: "achievement",
          },
    });

    if (isSupabaseConfigured()) {
      const nowIso = new Date().toISOString();
      void (async () => {
        const res = await upsertStudentProgressToSupabase(student, nextProgress, {
          lastLoginAt: nowIso,
          pinUpdatedAt: nowIso,
        });
        if (res.ok) {
          await syncAchievementsToSupabase(
            student,
            nextProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }

    return { ok: true };
  },

  verifyPinAndLogin: (student, pin, expectedHash) => {
    if (!isValidPin(pin)) {
      return {
        ok: false,
        error: "กรุณากรอกรหัส 2 ชั้นให้ครบทั้ง 4 หลัก",
      };
    }

    const storedHash =
      expectedHash ?? get().progressByStudent[student.id]?.pinHash ?? null;

    if (!verifyStudentPin(student.id, pin, storedHash)) {
      return {
        ok: false,
        error: "รหัส 2 ชั้นไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง",
      };
    }

    const existing = get().progressByStudent[student.id];
    if (storedHash && (!existing || !existing.pinHash)) {
      const nextEntry = existing
        ? { ...existing, pinHash: storedHash }
        : createDefaultProgress(student, { pinHash: storedHash });
      const updatedMap = {
        ...get().progressByStudent,
        [student.id]: nextEntry,
      };
      writeStorageJson(STUDENT_PROGRESS_KEY, updatedMap);
      set({ progressByStudent: updatedMap });
    }

    get().login(student);
    set({
      loginTransition: {
        id: nextToastId("portal"),
        student,
        kind: "returning",
      },
    });
    return { ok: true };
  },

  changeStudentPin: (currentPin, newPin) => {
    const { currentStudent, progressByStudent, classrooms } = get();
    if (!currentStudent) {
      return { ok: false, error: "กรุณาเข้าสู่ระบบก่อน" };
    }

    const currentProgress =
      progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent);

    if (
      currentProgress.pinHash &&
      !verifyStudentPin(currentStudent.id, currentPin, currentProgress.pinHash)
    ) {
      return { ok: false, error: "รหัส 2 ชั้นเดิมไม่ถูกต้อง" };
    }

    if (!isValidPin(newPin)) {
      return {
        ok: false,
        error: "กรุณากรอกรหัส 2 ชั้นใหม่เป็นตัวเลข 4 หลัก",
      };
    }

    const levelBefore = calculateLevelInfo(currentProgress.xp).level;
    const withPin: StudentProgressData = {
      ...currentProgress,
      pinHash: hashStudentPin(currentStudent.id, newPin),
    };
    const { nextProgress } = applyUnlockedAchievements(
      withPin,
      ["pin-guardian"],
      levelBefore
    );

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [currentStudent.id]: nextProgress,
    };
    writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);

    const rosterAll = classrooms.flatMap((c) => c.students);
    set({
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      recentToast: {
        id: nextToastId("pin-change"),
        title: "บันทึกรหัส 2 ชั้นใหม่เรียบร้อย",
        description: "การเข้าสู่ระบบครั้งถัดไปจะใช้รหัส 4 หลักใหม่ของคุณ",
        emoji: "🔐",
        tone: "reward",
      },
    });

    if (isSupabaseConfigured()) {
      const nowIso = new Date().toISOString();
      void (async () => {
        const res = await upsertStudentProgressToSupabase(
          currentStudent,
          nextProgress,
          { pinUpdatedAt: nowIso }
        );
        if (res.ok) {
          await syncAchievementsToSupabase(
            currentStudent,
            nextProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }

    return { ok: true };
  },

  login: (student) => {
    const { progressByStudent, classrooms } = get();
    const existing = progressByStudent[student.id];

    const studentProgress = existing ?? createDefaultProgress(student);

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [student.id]: studentProgress,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CURRENT_STUDENT_KEY, student.id);
      } catch {
        // Ignore storage errors
      }
      writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);
    }

    const firstLoginToast: ProgressToastItem | null = existing
      ? null
      : {
          id: nextToastId("login"),
          title: "ยินดีต้อนรับสู่อะคาเดมี!",
          description: `ปลดล็อก Badge "ก้าวแรกสู่อะคาเดมี" (+25 XP, +15 🪙)`,
          emoji: "🎒",
          tone: "achievement",
        };

    const rosterAll = classrooms.flatMap((c) => c.students);

    set({
      currentStudent: student,
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      loginModalOpen: false,
      dismissedPrompt: false,
      ...(firstLoginToast ? { recentToast: firstLoginToast } : {}),
    });

    if (isSupabaseConfigured()) {
      const nowIso = new Date().toISOString();
      void (async () => {
        const cloudRes = await fetchStudentCloudRecord(student.id);
        if (!cloudRes.ok) {
          set({ syncStatus: resolveStatusFromResult(cloudRes) });
          return;
        }

        if (cloudRes.data) {
          const latestMap = get().progressByStudent;
          const merged =
            mergeProgressRecords(latestMap[student.id], cloudRes.data) ??
            cloudRes.data;
          const updatedMap = { ...latestMap, [student.id]: merged };
          writeStorageJson(STUDENT_PROGRESS_KEY, updatedMap);

          const latestRosterAll = get().classrooms.flatMap((c) => c.students);
          set({
            progressByStudent: updatedMap,
            leaderboard: buildLocalLeaderboard(latestRosterAll, updatedMap),
            syncStatus: "connected",
            lastSyncedAt: formatCurrentTimeLabel(),
          });

          void upsertStudentProgressToSupabase(student, merged, {
            lastLoginAt: nowIso,
          });
        } else {
          const pushRes = await upsertStudentProgressToSupabase(
            student,
            studentProgress,
            { lastLoginAt: nowIso }
          );
          if (pushRes.ok) {
            await syncAchievementsToSupabase(
              student,
              studentProgress.unlockedAchievementIds
            );
          }
          set({
            syncStatus: resolveStatusFromResult(pushRes),
            ...(pushRes.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
          });
        }
      })();
    }
  },

  registerStudent: (input) => {
    const { registeredStudents, cloudStudents, classrooms, progressByStudent } =
      get();
    const classroom =
      classrooms.find((c) => c.id === input.classId) ?? classrooms[0];

    const assignedNumber =
      input.number && input.number > 0
        ? Math.floor(input.number)
        : classroom.students.length + 1;

    const firstName = input.firstName.trim();
    const lastName = input.lastName.trim();
    const newId = `custom-${classroom.id}-${Date.now()}`;

    const newStudent: StudentProfile = {
      id: newId,
      number: assignedNumber,
      prefix: input.prefix,
      firstName,
      lastName,
      fullName: `${input.prefix} ${firstName} ${lastName}`.trim(),
      classId: classroom.id,
      className: classroom.name,
      shortClass: classroom.shortName,
      isCustomRegistered: true,
    };

    const pinHash = isValidPin(input.pin)
      ? hashStudentPin(newId, input.pin)
      : null;

    const rawProgress = createDefaultProgress(newStudent, {
      nickname: input.nickname?.trim() || firstName,
      avatarIcon: input.avatarIcon,
      avatarTheme: input.avatarTheme,
      pinHash,
    });

    const { nextProgress: initialProgress } = pinHash
      ? applyUnlockedAchievements(
          rawProgress,
          ["pin-guardian"],
          calculateLevelInfo(rawProgress.xp).level
        )
      : { nextProgress: rawProgress };

    const nextRegistered = [...registeredStudents, newStudent];
    const nextCloud = [...cloudStudents, newStudent];
    const nextClassrooms = buildClassroomsRoster(
      nextCloud,
      nextRegistered,
      classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        shortName: c.shortName,
        levelGroup: c.levelGroup,
      }))
    );
    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [newId]: initialProgress,
    };

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CURRENT_STUDENT_KEY, newId);
      } catch {
        // Ignore storage errors
      }
      writeStorageJson(CLOUD_STUDENTS_KEY, nextCloud);
      writeStorageJson(REGISTERED_STUDENTS_KEY, nextRegistered);
      writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);
    }

    const rosterAll = nextClassrooms.flatMap((c) => c.students);

    set({
      currentStudent: newStudent,
      cloudStudents: nextCloud,
      registeredStudents: nextRegistered,
      classrooms: nextClassrooms,
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      loginModalOpen: false,
      dismissedPrompt: false,
      loginTransition: {
        id: nextToastId("portal"),
        student: newStudent,
        kind: "register",
      },
      recentToast: {
        id: nextToastId("register"),
        title: `สมัครสมาชิกสำเร็จ! ยินดีต้อนรับน้อง${initialProgress.nickname}`,
        description: `รับโบนัสเริ่มต้น +${initialProgress.xp} XP และ +${initialProgress.coins} 🪙`,
        emoji: "🎉",
        tone: "achievement",
      },
    });

    if (isSupabaseConfigured()) {
      const nowIso = new Date().toISOString();
      void (async () => {
        const res = await upsertStudentProgressToSupabase(
          newStudent,
          initialProgress,
          { lastLoginAt: nowIso, pinUpdatedAt: pinHash ? nowIso : undefined }
        );
        if (res.ok) {
          await syncAchievementsToSupabase(
            newStudent,
            initialProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }

    return newStudent;
  },

  logout: () => {
    set({
      currentStudent: null,
      loginModalOpen: false,
      recentToast: null,
      loginTransition: null,
    });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(CURRENT_STUDENT_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  },

  openLoginModal: () => {
    set({ loginModalOpen: true });
  },

  closeLoginModal: (dismissPrompt = false) => {
    set({
      loginModalOpen: false,
      ...(dismissPrompt ? { dismissedPrompt: true } : {}),
    });
  },

  updateProfile: (updates) => {
    const {
      currentStudent,
      progressByStudent,
      registeredStudents,
      cloudStudents,
      classrooms,
    } = get();
    if (!currentStudent) return;

    const targetClassId = updates.classId ?? currentStudent.classId;
    const targetClass =
      classrooms.find((c) => c.id === targetClassId) ??
      CLASSROOMS.find((c) => c.id === targetClassId);

    const nextPrefix = updates.prefix ?? currentStudent.prefix;
    const nextFirstName =
      updates.firstName?.trim() || currentStudent.firstName;
    const nextLastName = updates.lastName?.trim() || currentStudent.lastName;
    const nextNumber =
      updates.number && updates.number > 0
        ? Math.floor(updates.number)
        : currentStudent.number;

    const updatedStudent: StudentProfile = {
      ...currentStudent,
      prefix: nextPrefix,
      firstName: nextFirstName,
      lastName: nextLastName,
      fullName: `${nextPrefix} ${nextFirstName} ${nextLastName}`.trim(),
      number: nextNumber,
      classId: targetClass?.id ?? currentStudent.classId,
      className: targetClass?.name ?? currentStudent.className,
      shortClass: targetClass?.shortName ?? currentStudent.shortClass,
    };

    const currentProgress =
      progressByStudent[currentStudent.id] ??
      createDefaultProgress(updatedStudent);

    const levelBefore = calculateLevelInfo(currentProgress.xp).level;
    const withUpdatedFields: StudentProgressData = {
      ...currentProgress,
      ...(updates.nickname !== undefined
        ? { nickname: updates.nickname.trim() || updatedStudent.firstName }
        : {}),
      ...(updates.avatarIcon ? { avatarIcon: updates.avatarIcon } : {}),
      ...(updates.avatarTheme ? { avatarTheme: updates.avatarTheme } : {}),
      ...(updates.titleBadge !== undefined
        ? { titleBadge: updates.titleBadge.trim() || "นักเรียนฝึกหัด CS Hub" }
        : {}),
    };

    const { nextProgress, newlyUnlocked } = applyUnlockedAchievements(
      withUpdatedFields,
      ["profile-stylist"],
      levelBefore
    );

    const nextCloudStudents = cloudStudents.some(
      (s) => s.id === updatedStudent.id
    )
      ? cloudStudents.map((s) =>
          s.id === updatedStudent.id ? updatedStudent : s
        )
      : [...cloudStudents, updatedStudent];

    const nextRegisteredStudents = registeredStudents.some(
      (s) => s.id === updatedStudent.id
    )
      ? registeredStudents.map((s) =>
          s.id === updatedStudent.id ? updatedStudent : s
        )
      : registeredStudents;

    const nextClassrooms = buildClassroomsRoster(
      nextCloudStudents,
      nextRegisteredStudents,
      classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        shortName: c.shortName,
        levelGroup: c.levelGroup,
      }))
    );

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [currentStudent.id]: nextProgress,
    };

    writeStorageJson(CLOUD_STUDENTS_KEY, nextCloudStudents);
    writeStorageJson(REGISTERED_STUDENTS_KEY, nextRegisteredStudents);
    writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);

    const rosterAll = nextClassrooms.flatMap((c) => c.students);
    const unlockedStylist = newlyUnlocked.includes("profile-stylist");

    set({
      currentStudent: updatedStudent,
      cloudStudents: nextCloudStudents,
      registeredStudents: nextRegisteredStudents,
      classrooms: nextClassrooms,
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      recentToast: unlockedStylist
        ? {
            id: nextToastId("profile-ach"),
            title: "ปลดล็อก Badge: นักออกแบบตัวตน!",
            description: "บันทึกโปรไฟล์สำเร็จ (+35 XP, +20 🪙)",
            emoji: "🎨",
            tone: "achievement",
          }
        : {
            id: nextToastId("profile"),
            title: "บันทึกโปรไฟล์ส่วนตัวเรียบร้อย",
            description: "ข้อมูลนักเรียน อวตาร และฉายาได้รับการอัปเดตแล้ว",
            emoji: "✨",
            tone: "reward",
          },
    });

    if (isSupabaseConfigured()) {
      void (async () => {
        const res = await upsertStudentProgressToSupabase(
          updatedStudent,
          nextProgress
        );
        if (res.ok) {
          await syncAchievementsToSupabase(
            updatedStudent,
            nextProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }
  },

  redeemReward: (rewardId) => {
    const { currentStudent, progressByStudent, classrooms } = get();
    if (!currentStudent) return;

    const item = REWARD_SHOP_ITEMS.find((r) => r.id === rewardId);
    if (!item) return;

    const baseProgress =
      progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent);

    const alreadyOwned = baseProgress.redeemedRewardIds.includes(rewardId);
    const rosterAll = classrooms.flatMap((c) => c.students);

    if (alreadyOwned) {
      if (!item.unlocksTitle && !item.unlocksGoldFrame) {
        set({
          recentToast: {
            id: nextToastId("owned"),
            title: `คุณสะสม "${item.title}" แล้ว`,
            description: "ของสะสมชิ้นนี้อยู่ในคลังของคุณเรียบร้อย",
            emoji: item.emoji,
            tone: "reward",
          },
        });
        return;
      }

      const nextProgress: StudentProgressData = {
        ...baseProgress,
        ...(item.unlocksTitle ? { titleBadge: item.unlocksTitle } : {}),
        ...(item.unlocksGoldFrame
          ? { equippedGoldFrame: !baseProgress.equippedGoldFrame }
          : {}),
      };
      const nextProgressMap = {
        ...progressByStudent,
        [currentStudent.id]: nextProgress,
      };
      writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);
      set({
        progressByStudent: nextProgressMap,
        leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
        recentToast: {
          id: nextToastId("equip"),
          title: item.unlocksGoldFrame
            ? nextProgress.equippedGoldFrame
              ? "สวมใส่กรอบอวตารทองคำแล้ว"
              : "ถอดกรอบอวตารทองคำชั่วคราว"
            : `เปลี่ยนฉายาเป็น "${item.unlocksTitle ?? item.title}"`,
          description: "อัปเดตของรางวัลบนโปรไฟล์ของคุณแล้ว",
          emoji: item.emoji,
          tone: "reward",
        },
      });

      if (isSupabaseConfigured()) {
        void (async () => {
          const res = await upsertStudentProgressToSupabase(
            currentStudent,
            nextProgress
          );
          set({
            syncStatus: resolveStatusFromResult(res),
            ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
          });
        })();
      }
      return;
    }

    if (baseProgress.coins < item.costCoins) {
      set({
        recentToast: {
          id: nextToastId("nocoins"),
          title: "เหรียญยังไม่พอสำหรับการแลก",
          description: `ต้องการ ${item.costCoins} 🪙`,
          emoji: "🪙",
          tone: "medal",
        },
      });
      return;
    }

    const levelBefore = calculateLevelInfo(baseProgress.xp).level;
    const afterSpend: StudentProgressData = {
      ...baseProgress,
      coins: baseProgress.coins - item.costCoins,
      redeemedRewardIds: [...baseProgress.redeemedRewardIds, rewardId],
      ...(item.unlocksTitle ? { titleBadge: item.unlocksTitle } : {}),
      ...(item.unlocksGoldFrame ? { equippedGoldFrame: true } : {}),
    };

    const { nextProgress } = applyUnlockedAchievements(
      afterSpend,
      ["shop-explorer"],
      levelBefore
    );

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [currentStudent.id]: nextProgress,
    };
    writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);

    set({
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      recentToast: {
        id: nextToastId("redeem"),
        title: `แลกรางวัลสำเร็จ: ${item.title}`,
        description: `ใช้ไป ${item.costCoins} 🪙 เหลือ ${nextProgress.coins} 🪙`,
        emoji: item.emoji,
        tone: "reward",
      },
    });

    if (isSupabaseConfigured()) {
      void (async () => {
        const res = await upsertStudentProgressToSupabase(
          currentStudent,
          nextProgress
        );
        if (res.ok) {
          await syncRewardRedemptionToSupabase(currentStudent, rewardId);
          await syncAchievementsToSupabase(
            currentStudent,
            nextProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }
  },

  recordMazeStageResult: (input) => {
    const { currentStudent, progressByStudent, classrooms } = get();
    if (!currentStudent || !input.won) return;

    const baseProgress =
      progressByStudent[currentStudent.id] ??
      createDefaultProgress(currentStudent);
    const levelBefore = calculateLevelInfo(baseProgress.xp).level;

    const afterReward: StudentProgressData = {
      ...baseProgress,
      xp: baseProgress.xp + input.xpEarned,
      totalScore: baseProgress.totalScore + input.score,
      coins: baseProgress.coins + input.coinsEarned,
      medals: {
        gold: baseProgress.medals.gold + (input.medal === "gold" ? 1 : 0),
        silver: baseProgress.medals.silver + (input.medal === "silver" ? 1 : 0),
        bronze: baseProgress.medals.bronze + (input.medal === "bronze" ? 1 : 0),
      },
    };

    const { nextProgress, leveledUpTo } = applyUnlockedAchievements(
      afterReward,
      [],
      levelBefore
    );

    const nextProgressMap: Record<string, StudentProgressData> = {
      ...progressByStudent,
      [currentStudent.id]: nextProgress,
    };
    writeStorageJson(STUDENT_PROGRESS_KEY, nextProgressMap);

    const rosterAll = classrooms.flatMap((c) => c.students);
    set({
      progressByStudent: nextProgressMap,
      leaderboard: buildLocalLeaderboard(rosterAll, nextProgressMap),
      recentToast: leveledUpTo
        ? {
            id: nextToastId("maze-lvl"),
            title: `อัปเลเวล Lv.${leveledUpTo}! ผ่านด่าน ${input.stageId}`,
            description: `+${input.xpEarned} XP · +${input.score} คะแนน · +${input.coinsEarned} 🪙`,
            emoji: "🚀",
            tone: "level",
          }
        : {
            id: nextToastId("maze-win"),
            title: `ผ่านด่าน ${input.stageId}: ${input.stageTitle}`,
            description: `รับ +${input.xpEarned} XP · +${input.score} คะแนน · +${input.coinsEarned} 🪙`,
            emoji: "🏆",
            tone: "achievement",
          },
    });

    if (isSupabaseConfigured()) {
      void (async () => {
        const res = await upsertStudentProgressToSupabase(
          currentStudent,
          nextProgress
        );
        if (res.ok) {
          await syncAchievementsToSupabase(
            currentStudent,
            nextProgress.unlockedAchievementIds
          );
        }
        set({
          syncStatus: resolveStatusFromResult(res),
          ...(res.ok ? { lastSyncedAt: formatCurrentTimeLabel() } : {}),
        });
      })();
    }
  },

  dismissToast: () => {
    set({ recentToast: null });
  },

  clearLoginTransition: () => {
    set({ loginTransition: null });
  },
}));
