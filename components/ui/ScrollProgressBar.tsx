"use client";

import { motion, useScroll, useSpring } from "framer-motion";

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-1 origin-left bg-[linear-gradient(90deg,#fb7185_0%,#fbbf24_30%,#34d399_62%,#38bdf8_82%,#6366f1_100%)] shadow-[0_1px_6px_rgba(79,70,229,0.28)]"
    />
  );
}
