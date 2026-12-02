import type { StudentProfile } from "@/data/students";

export type AvatarIconId =
  | "sparkles"
  | "crown"
  | "shield"
  | "compass"
  | "wand"
  | "rocket";

export type AvatarThemeId = "indigo" | "sky" | "rose" | "emerald";

export interface AvatarIconOption {
  id: AvatarIconId;
  label: string;
  emoji: string;
}

export interface AvatarThemeMeta {
  id: AvatarThemeId;
  label: string;
  gradientClass: string;
  swatchClass: string;
  ringClass: string;
  softBgClass: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
  xpBonus: number;
  coinBonus: number;
  rarity: "ทั่วไป" | "หายาก" | "ตำนาน";
}

export interface RewardShopItem {
  id: string;
  title: string;
  description: string;
  costCoins: number;
  emoji: string;
  category: "title" | "frame" | "badge";
  unlocksTitle?: string;
  unlocksGoldFrame?: boolean;
}

export interface StudentProgressData {
  studentId: string;
  nickname: string;
  avatarIcon: AvatarIconId;
  avatarTheme: AvatarThemeId;
  titleBadge: string;
  xp: number;
  totalScore: number;
  coins: number;
  medals: {
    gold: number;
    silver: number;
    bronze: number;
  };
  unlockedAchievementIds: string[];
  redeemedRewardIds: string[];
  equippedGoldFrame: boolean;
  pinHash?: string | null;
}

export interface LevelInfo {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  xpForNextLevel: number;
  progressPercent: number;
  xpRemaining: number;
}

export const AVATAR_ICON_OPTIONS: AvatarIconOption[] = [
  { id: "sparkles", label: "ประกายดาว", emoji: "✨" },
  { id: "crown", label: "มงกุฎนักปราชญ์", emoji: "👑" },
  { id: "shield", label: "โล่ผู้พิทักษ์", emoji: "🛡️" },
  { id: "compass", label: "เข็มทิศนักสำรวจ", emoji: "🧭" },
  { id: "wand", label: "คทาเวทโค้ด", emoji: "🪄" },
  { id: "rocket", label: "จรวดทะยานฟ้า", emoji: "🚀" },
];

export const AVATAR_THEME_META: Record<AvatarThemeId, AvatarThemeMeta> = {
  indigo: {
    id: "indigo",
    label: "อัญมณีม่วงคราม",
    gradientClass: "from-indigo-500 to-violet-600",
    swatchClass: "bg-gradient-to-br from-indigo-500 to-violet-600",
    ringClass: "ring-indigo-300",
    softBgClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  sky: {
    id: "sky",
    label: "ไพลินฟ้าใส",
    gradientClass: "from-sky-500 to-cyan-600",
    swatchClass: "bg-gradient-to-br from-sky-500 to-cyan-600",
    ringClass: "ring-sky-300",
    softBgClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  rose: {
    id: "rose",
    label: "ทับทิมชมพู",
    gradientClass: "from-rose-500 to-pink-600",
    swatchClass: "bg-gradient-to-br from-rose-500 to-pink-600",
    ringClass: "ring-rose-300",
    softBgClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  emerald: {
    id: "emerald",
    label: "มรกตพิสุทธิ์",
    gradientClass: "from-emerald-500 to-teal-600",
    swatchClass: "bg-gradient-to-br from-emerald-500 to-teal-600",
    ringClass: "ring-emerald-300",
    softBgClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-login",
    title: "ก้าวแรกสู่อะคาเดมี",
    description: "เข้าสู่ระบบและเริ่มต้นใช้งานแพลตฟอร์มนักเรียนเป็นครั้งแรก",
    emoji: "🎒",
    xpBonus: 25,
    coinBonus: 15,
    rarity: "ทั่วไป",
  },
  {
    id: "pin-guardian",
    title: "ผู้พิทักษ์รหัส 2 ชั้น",
    description: "ตั้งรหัสผ่าน 2 ชั้น 4 หลักเพื่อปกป้องบัญชีส่วนตัวเรียบร้อย",
    emoji: "🔐",
    xpBonus: 30,
    coinBonus: 20,
    rarity: "ทั่วไป",
  },
  {
    id: "profile-stylist",
    title: "นักออกแบบตัวตน",
    description: "ปรับแต่งข้อมูลส่วนตัว อวตาร และฉายาในหน้าโปรไฟล์สำเร็จ",
    emoji: "🎨",
    xpBonus: 35,
    coinBonus: 20,
    rarity: "ทั่วไป",
  },
  {
    id: "shop-explorer",
    title: "นักช้อปแห่งสถาบัน",
    description: "นำเหรียญสะสมมาแลกของรางวัลพิเศษจากร้านค้าได้สำเร็จ",
    emoji: "🛍️",
    xpBonus: 40,
    coinBonus: 25,
    rarity: "หายาก",
  },
  {
    id: "high-scorer",
    title: "ยอดนักทำคะแนน",
    description: "สะสมคะแนนรวมของนักเรียนถึง 500 คะแนนขึ้นไป",
    emoji: "🎯",
    xpBonus: 60,
    coinBonus: 40,
    rarity: "หายาก",
  },
  {
    id: "level-up-3",
    title: "ดาวรุ่งแห่งสถาบัน",
    description: "พัฒนาทักษะและอัปเลเวลนักสำรวจถึง Lv.3 ขึ้นไป",
    emoji: "🌟",
    xpBonus: 70,
    coinBonus: 45,
    rarity: "ตำนาน",
  },
];

export const REWARD_SHOP_ITEMS: RewardShopItem[] = [
  {
    id: "title-explorer",
    title: "ฉายา: นักสำรวจวิทยาการ",
    description: "ประดับฉายาสุดเท่ใต้ชื่อของคุณบนหน้าโปรไฟล์",
    costCoins: 30,
    emoji: "🧭",
    category: "title",
    unlocksTitle: "นักสำรวจวิทยาการ",
  },
  {
    id: "honor-scroll",
    title: "ม้วนคัมภีร์เกียรติยศ",
    description: "ของสะสมหายากสำหรับนักเรียนที่ตั้งใจเรียนรู้",
    costCoins: 50,
    emoji: "📜",
    category: "badge",
  },
  {
    id: "title-legend",
    title: "ฉายา: จอมเวทอัลกอริทึม",
    description: "แสดงศักดิ์ศรีแห่งนักคิดเชิงตรรกะระดับสูงของสถาบัน",
    costCoins: 80,
    emoji: "🧙‍♂️",
    category: "title",
    unlocksTitle: "จอมเวทอัลกอริทึม",
  },
  {
    id: "gold-frame",
    title: "กรอบอวตารทองคำเรืองแสง",
    description: "เพิ่มกรอบทองคำสุดหรูรอบอวตารทั้งบนแถบเมนูและโปรไฟล์",
    costCoins: 100,
    emoji: "👑",
    category: "frame",
    unlocksGoldFrame: true,
  },
];

const RANK_TITLES = [
  "นักเรียนฝึกหัด",
  "นักสำรวจหน้าใหม่",
  "จอมเวทตรรกะ",
  "อัศวินอัลกอริทึม",
  "ปรมาจารย์แห่งสถาบัน",
];

export function calculateLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safeXp;
  let requirement = 100;

  while (remaining >= requirement) {
    remaining -= requirement;
    level += 1;
    requirement = 50 + level * 50;
  }

  const rankIndex = Math.min(level - 1, RANK_TITLES.length - 1);
  const progressPercent = Math.min(
    100,
    Math.round((remaining / requirement) * 100)
  );

  return {
    level,
    rankTitle: RANK_TITLES[rankIndex],
    currentLevelXp: remaining,
    xpForNextLevel: requirement,
    progressPercent,
    xpRemaining: Math.max(0, requirement - remaining),
  };
}

export function getAchievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((item) => item.id === id);
}

export function getAvatarEmoji(iconId: AvatarIconId): string {
  return (
    AVATAR_ICON_OPTIONS.find((item) => item.id === iconId)?.emoji ?? "✨"
  );
}

const DEFAULT_THEME_BY_CLASS: Record<string, AvatarThemeId> = {
  m1: "indigo",
  m2: "sky",
  m3: "rose",
  p4: "emerald",
  p5: "sky",
  p6: "indigo",
};

export function createDefaultProgress(
  student: StudentProfile,
  overrides?: Partial<
    Pick<
      StudentProgressData,
      "nickname" | "avatarIcon" | "avatarTheme" | "pinHash"
    >
  >
): StudentProgressData {
  const firstLoginAchievement = getAchievementById("first-login");
  const defaultTheme = DEFAULT_THEME_BY_CLASS[student.classId] ?? "indigo";

  return {
    studentId: student.id,
    nickname: overrides?.nickname?.trim() || student.firstName,
    avatarIcon: overrides?.avatarIcon ?? "sparkles",
    avatarTheme: overrides?.avatarTheme ?? defaultTheme,
    titleBadge: "นักเรียนฝึกหัด CS Hub",
    xp: firstLoginAchievement?.xpBonus ?? 25,
    totalScore: 0,
    coins: firstLoginAchievement?.coinBonus ?? 15,
    medals: {
      gold: 0,
      silver: 0,
      bronze: 0,
    },
    unlockedAchievementIds: firstLoginAchievement ? ["first-login"] : [],
    redeemedRewardIds: [],
    equippedGoldFrame: false,
    pinHash: overrides?.pinHash ?? null,
  };
}
