"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Crown,
  Palette,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AVATAR_ICON_OPTIONS,
  AVATAR_THEME_META,
  getAvatarEmoji,
  type AvatarIconId,
  type AvatarThemeId,
  type StudentProgressData,
} from "@/data/student-progress";
import type {
  ClassRoom,
  StudentPrefix,
  StudentProfile,
} from "@/data/students";
import { SPRING_BOUNCY, SPRING_SNAPPY } from "@/lib/motion";
import type { UpdateProfileInput } from "@/store/useStudentStore";
import { cn } from "@/lib/utils";

const THEME_IDS: AvatarThemeId[] = ["indigo", "sky", "rose", "emerald"];
const PREFIX_OPTIONS: StudentPrefix[] = [
  "เด็กชาย",
  "เด็กหญิง",
  "นาย",
  "นางสาว",
];

interface ProfileAvatarStudioProps {
  student: StudentProfile;
  classrooms: ClassRoom[];
  progress: StudentProgressData;
  unlockedTitleOptions: string[];
  onSave: (updates: UpdateProfileInput) => void;
}

export function ProfileAvatarStudio({
  student,
  classrooms,
  progress,
  unlockedTitleOptions,
  onSave,
}: ProfileAvatarStudioProps) {
  const [draftPrefix, setDraftPrefix] = React.useState<StudentPrefix>(
    student.prefix
  );
  const [draftFirstName, setDraftFirstName] = React.useState(student.firstName);
  const [draftLastName, setDraftLastName] = React.useState(student.lastName);
  const [draftClassId, setDraftClassId] = React.useState(student.classId);
  const [draftNumber, setDraftNumber] = React.useState(String(student.number));
  const [draftNickname, setDraftNickname] = React.useState(progress.nickname);
  const [draftAvatarIcon, setDraftAvatarIcon] = React.useState<AvatarIconId>(
    progress.avatarIcon
  );
  const [draftAvatarTheme, setDraftAvatarTheme] = React.useState<AvatarThemeId>(
    progress.avatarTheme
  );
  const [draftTitleBadge, setDraftTitleBadge] = React.useState(
    progress.titleBadge
  );
  const [showStudentInfo, setShowStudentInfo] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const previewThemeMeta = AVATAR_THEME_META[draftAvatarTheme];
  const previewName = draftNickname.trim() || student.firstName;

  const markDirty = () => {
    if (savedNotice) setSavedNotice(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedNum = Number.parseInt(draftNumber, 10);
    onSave({
      prefix: draftPrefix,
      firstName: draftFirstName.trim() || student.firstName,
      lastName: draftLastName.trim() || student.lastName,
      classId: draftClassId,
      number:
        Number.isFinite(parsedNum) && parsedNum > 0
          ? parsedNum
          : student.number,
      nickname: draftNickname,
      avatarIcon: draftAvatarIcon,
      avatarTheme: draftAvatarTheme,
      titleBadge: draftTitleBadge,
    });
    setSavedNotice(true);
  };

  return (
    <motion.div
      key="tab-style-studio"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Live Interactive Avatar Preview Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/85 p-4 sm:p-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-4">
              <motion.div
                key={`${draftAvatarIcon}-${draftAvatarTheme}`}
                initial={{ scale: 0.88, rotate: -4 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={SPRING_BOUNCY}
                className={cn(
                  "relative flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br text-4xl text-white shadow-lg",
                  previewThemeMeta.gradientClass,
                  progress.equippedGoldFrame
                    ? "ring-4 ring-amber-400 shadow-amber-400/35"
                    : "ring-4 ring-white"
                )}
              >
                {getAvatarEmoji(draftAvatarIcon)}
                {progress.equippedGoldFrame && (
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-indigo-950 shadow-sm ring-2 ring-white">
                    <Crown className="h-3.5 w-3.5" />
                  </span>
                )}
              </motion.div>

              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-600 ring-1 ring-indigo-100">
                  <Palette className="h-3 w-3" />
                  <span>ตัวอย่างอวตาร</span>
                </span>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  น้อง{previewName}
                </p>
                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span>{draftTitleBadge}</span>
                </span>
              </div>
            </div>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-extrabold text-emerald-800">
                <Check className="h-3.5 w-3.5" />
                <span>บันทึกแล้ว ✓</span>
              </span>
            )}
          </div>
        </div>

        {/* Chunky Tap-First Emoji Picker */}
        <div>
          <p className="mb-2.5 text-xs font-extrabold text-slate-800">
            1. เลือกรูปอวตาร
          </p>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {AVATAR_ICON_OPTIONS.map((opt) => {
              const selected = draftAvatarIcon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDraftAvatarIcon(opt.id);
                    markDirty();
                  }}
                  className={cn(
                    "relative flex flex-col items-center justify-center gap-1 rounded-2xl border py-3.5 transition-all cursor-pointer",
                    selected
                      ? "border-2 border-indigo-500 bg-indigo-50/90 shadow-xs"
                      : "border-slate-200 bg-slate-50/60 hover:border-indigo-200 hover:bg-white"
                  )}
                >
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                  <span className="text-3xl leading-none select-none">
                    {opt.emoji}
                  </span>
                  <span className="text-[11px] font-bold text-slate-700">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chunky Theme Color Swatch Cards */}
        <div>
          <p className="mb-2.5 text-xs font-extrabold text-slate-800">
            2. เลือกสีธีมการ์ด
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {THEME_IDS.map((tId) => {
              const meta = AVATAR_THEME_META[tId];
              const selected = draftAvatarTheme === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => {
                    setDraftAvatarTheme(tId);
                    markDirty();
                  }}
                  className={cn(
                    "relative flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all cursor-pointer",
                    selected
                      ? "border-2 border-slate-900 bg-slate-50 shadow-xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  )}
                >
                  <span
                    className={cn(
                      "h-7 w-7 shrink-0 rounded-full shadow-xs",
                      meta.swatchClass
                    )}
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {meta.label}
                  </span>
                  {selected && (
                    <Check className="ml-auto h-4 w-4 shrink-0 text-slate-900" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Nickname & Title Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="studio-nickname"
              className="mb-1.5 block text-xs font-extrabold text-slate-800"
            >
              3. ชื่อเล่น
            </label>
            <input
              id="studio-nickname"
              type="text"
              value={draftNickname}
              onChange={(e) => {
                setDraftNickname(e.target.value);
                markDirty();
              }}
              placeholder={student.firstName}
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-semibold text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label
              htmlFor="studio-title"
              className="mb-1.5 block text-xs font-extrabold text-slate-800"
            >
              4. ฉายาประจำตัว
            </label>
            <select
              id="studio-title"
              value={draftTitleBadge}
              onChange={(e) => {
                setDraftTitleBadge(e.target.value);
                markDirty();
              }}
              className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-semibold text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {unlockedTitleOptions.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Collapsible Official Student Info */}
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3.5">
          <button
            type="button"
            onClick={() => setShowStudentInfo((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span>📝 แก้ไขชื่อ-นามสกุล / ชั้นเรียน / เลขที่</span>
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                showStudentInfo && "rotate-180"
              )}
            />
          </button>

          <AnimatePresence initial={false}>
            {showStudentInfo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={SPRING_SNAPPY}
                className="overflow-hidden"
              >
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3 sm:grid-cols-4">
                  <div>
                    <label
                      htmlFor="studio-prefix"
                      className="mb-1 block text-[11px] font-bold text-slate-600"
                    >
                      คำนำหน้า
                    </label>
                    <select
                      id="studio-prefix"
                      value={draftPrefix}
                      onChange={(e) => {
                        setDraftPrefix(e.target.value as StudentPrefix);
                        markDirty();
                      }}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none"
                    >
                      {PREFIX_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="studio-first-name"
                      className="mb-1 block text-[11px] font-bold text-slate-600"
                    >
                      ชื่อจริง
                    </label>
                    <input
                      id="studio-first-name"
                      type="text"
                      value={draftFirstName}
                      onChange={(e) => {
                        setDraftFirstName(e.target.value);
                        markDirty();
                      }}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="studio-last-name"
                      className="mb-1 block text-[11px] font-bold text-slate-600"
                    >
                      นามสกุล
                    </label>
                    <input
                      id="studio-last-name"
                      type="text"
                      value={draftLastName}
                      onChange={(e) => {
                        setDraftLastName(e.target.value);
                        markDirty();
                      }}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label
                        htmlFor="studio-class"
                        className="mb-1 block text-[11px] font-bold text-slate-600"
                      >
                        ชั้น
                      </label>
                      <select
                        id="studio-class"
                        value={draftClassId}
                        onChange={(e) => {
                          setDraftClassId(e.target.value);
                          markDirty();
                        }}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 focus:border-indigo-400 focus:outline-none"
                      >
                        {classrooms.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.shortName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="studio-number"
                        className="mb-1 block text-[11px] font-bold text-slate-600"
                      >
                        เลขที่
                      </label>
                      <input
                        id="studio-number"
                        type="number"
                        min={1}
                        max={99}
                        value={draftNumber}
                        onChange={(e) => {
                          setDraftNumber(e.target.value);
                          markDirty();
                        }}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Save Action */}
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full rounded-2xl sm:w-auto"
          >
            <Check className="h-4 w-4" />
            <span>บันทึกการแต่งตัว</span>
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
