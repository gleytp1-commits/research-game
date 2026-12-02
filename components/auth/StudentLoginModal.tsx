"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { SPRING_SNAPPY } from "@/lib/motion";
import { useStudentStore } from "@/store/useStudentStore";
import { StudentLoginCard } from "./StudentLoginCard";

export function StudentLoginModal() {
  const pathname = usePathname();
  const {
    currentStudent,
    isHydrated,
    loginModalOpen,
    dismissedPrompt,
    hydrateStudent,
    closeLoginModal,
  } = useStudentStore();

  React.useEffect(() => {
    hydrateStudent();
  }, [hydrateStudent]);

  const shouldShowAutoPrompt =
    isHydrated && !currentStudent && !dismissedPrompt && pathname !== "/login";

  const isOpen = loginModalOpen || shouldShowAutoPrompt;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-indigo-950/55 p-4 py-6 backdrop-blur-md sm:items-center"
          onClick={() => {
            if (currentStudent || dismissedPrompt) {
              closeLoginModal();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={SPRING_SNAPPY}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[760px]"
          >
            {/* Enchanted Soft Violet-Amber Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 rounded-[34px] bg-gradient-to-tr from-violet-500/25 via-sky-400/20 to-amber-300/25 blur-2xl"
            />

            {currentStudent && (
              <button
                type="button"
                onClick={() => closeLoginModal(false)}
                aria-label="ปิดหน้าต่างเลือกผู้ใช้งาน"
                className="absolute right-4 top-4 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <div className="relative z-10">
              <StudentLoginCard
                title={
                  currentStudent
                    ? "เปลี่ยนนักผจญภัย"
                    : "ประตูสู่หอคอยนักผจญภัย"
                }
                showSkip={!currentStudent}
                onSkip={() => closeLoginModal(true)}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
