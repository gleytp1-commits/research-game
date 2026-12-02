"use client";

import * as React from "react";
import { MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import { EASE_GAMING } from "@/lib/motion";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <MotionConfig reducedMotion="user" transition={{ ease: EASE_GAMING }}>
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400"
      />
      {children}
    </MotionConfig>
  );
}
