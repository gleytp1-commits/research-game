"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export type PinInputSize = "sm" | "md" | "lg";
export type PinInputStatus = "idle" | "error" | "success";

interface PinCodeInputProps {
  value: string;
  onChange: (next: string) => void;
  showDigits?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  hasError?: boolean;
  size?: PinInputSize;
  status?: PinInputStatus;
  idPrefix?: string;
  onComplete?: (pin: string) => void;
  ariaLabelPrefix?: string;
}

const PIN_SLOTS = [0, 1, 2, 3] as const;

const SIZE_CLASSES: Record<
  PinInputSize,
  { wrapper: string; box: string }
> = {
  sm: {
    wrapper: "gap-2",
    box: "h-11 w-10 rounded-xl text-lg",
  },
  md: {
    wrapper: "gap-2.5",
    box: "h-12 w-11 rounded-2xl text-xl sm:h-13 sm:w-12",
  },
  lg: {
    wrapper: "gap-3",
    box: "h-13 w-12 rounded-2xl text-2xl sm:h-14 sm:w-14",
  },
};

export function PinCodeInput({
  value,
  onChange,
  showDigits = false,
  disabled = false,
  autoFocus = false,
  hasError = false,
  size = "md",
  status = "idle",
  idPrefix = "pin",
  onComplete,
  ariaLabelPrefix = "รหัสผ่านหลักที่",
}: PinCodeInputProps) {
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = PIN_SLOTS.map((idx) => value[idx] ?? "");
  const effectiveStatus: PinInputStatus = hasError ? "error" : status;
  const sizeStyle = SIZE_CLASSES[size];

  const focusSlot = (idx: number) => {
    const clamped = Math.max(0, Math.min(3, idx));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const commitDigits = (nextArray: string[], focusNextIndex?: number) => {
    const joined = nextArray.join("").slice(0, 4);
    onChange(joined);
    if (joined.length === 4 && /^\d{4}$/.test(joined)) {
      onComplete?.(joined);
      return;
    }
    if (
      focusNextIndex !== undefined &&
      focusNextIndex >= 0 &&
      focusNextIndex <= 3
    ) {
      focusSlot(focusNextIndex);
    }
  };

  const handleSlotChange = (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...digits];
      next[idx] = "";
      commitDigits(next);
      return;
    }

    if (raw.length > 1) {
      const next = ["", "", "", ""];
      const merged = `${value.slice(0, idx)}${raw}`
        .replace(/\D/g, "")
        .slice(0, 4);
      for (let i = 0; i < merged.length; i += 1) {
        next[i] = merged[i];
      }
      commitDigits(next, Math.min(3, merged.length));
      return;
    }

    const next = [...digits];
    next[idx] = raw;
    const compact = next.join("").replace(/\D/g, "").slice(0, 4);
    onChange(compact);
    if (compact.length === 4) {
      onComplete?.(compact);
      return;
    }
    if (idx < 3) {
      focusSlot(idx + 1);
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[idx]) {
        next[idx] = "";
        commitDigits(next, idx);
      } else if (idx > 0) {
        next[idx - 1] = "";
        commitDigits(next, idx - 1);
      }
      return;
    }
    if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      focusSlot(idx - 1);
      return;
    }
    if (e.key === "ArrowRight" && idx < 3) {
      e.preventDefault();
      focusSlot(idx + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    const next = PIN_SLOTS.map((i) => pasted[i] ?? "");
    commitDigits(next, Math.min(3, pasted.length));
  };

  return (
    <motion.div
      animate={
        effectiveStatus === "error"
          ? { x: [0, -6, 6, -4, 4, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className={cn("flex items-center justify-center", sizeStyle.wrapper)}
    >
      {PIN_SLOTS.map((slotIdx) => {
        const filled = Boolean(digits[slotIdx]);
        return (
          <input
            key={`${idPrefix}-${slotIdx}`}
            id={`${idPrefix}-${slotIdx}`}
            ref={(el) => {
              inputRefs.current[slotIdx] = el;
            }}
            type={showDigits ? "text" : "password"}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={4}
            disabled={disabled}
            autoFocus={autoFocus && slotIdx === 0}
            value={digits[slotIdx]}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => handleSlotChange(slotIdx, e)}
            onKeyDown={(e) => handleKeyDown(slotIdx, e)}
            onPaste={handlePaste}
            aria-label={`${ariaLabelPrefix} ${slotIdx + 1}`}
            className={cn(
              "border-2 text-center font-extrabold tracking-widest transition-all focus:outline-none",
              sizeStyle.box,
              effectiveStatus === "error"
                ? "border-rose-400 bg-rose-50/75 text-rose-700 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
                : effectiveStatus === "success"
                ? "border-emerald-400 bg-emerald-50/65 text-emerald-800 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                : filled
                ? "border-indigo-500 bg-indigo-50/50 text-slate-900 shadow-2xs focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100"
                : "border-slate-200 bg-white text-slate-900 focus:border-violet-400 focus:ring-4 focus:ring-violet-100",
              disabled && "cursor-not-allowed opacity-60"
            )}
          />
        );
      })}
    </motion.div>
  );
}
