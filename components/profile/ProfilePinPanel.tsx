"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Check, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { PinCodeInput } from "@/components/auth/PinCodeInput";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProfilePinPanelProps {
  hasExistingPin: boolean;
  onChangePin: (
    currentPin: string,
    newPin: string
  ) => { ok: boolean; error?: string };
}

export function ProfilePinPanel({
  hasExistingPin,
  onChangePin,
}: ProfilePinPanelProps) {
  const [currentPin, setCurrentPin] = React.useState("");
  const [newPin, setNewPin] = React.useState("");
  const [confirmPin, setConfirmPin] = React.useState("");
  const [showDigits, setShowDigits] = React.useState(false);
  const [pinError, setPinError] = React.useState<string | null>(null);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const newPinReady = /^\d{4}$/.test(newPin);
  const confirmMatched = newPinReady && newPin === confirmPin;
  const confirmMismatch =
    newPinReady && /^\d{4}$/.test(confirmPin) && newPin !== confirmPin;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(false);

    if (hasExistingPin && !/^\d{4}$/.test(currentPin)) {
      setPinError("กรอกรหัสเดิมให้ครบ 4 หลัก");
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinError("กรอกรหัสใหม่ให้ครบ 4 หลัก");
      return;
    }
    if (newPin !== confirmPin) {
      setPinError("รหัสใหม่ทั้ง 2 ช่องไม่ตรงกัน");
      return;
    }

    const res = onChangePin(currentPin, newPin);
    if (!res.ok) {
      setPinError(res.error ?? "ไม่สามารถเปลี่ยนรหัสได้");
      return;
    }

    setPinError(null);
    setSavedNotice(true);
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
  };

  return (
    <motion.div
      key="tab-pin-panel"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
    >
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              🔐 รหัส PIN 4 หลัก
            </h2>
            <span
              className={cn(
                "mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1",
                hasExistingPin
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-amber-50 text-amber-800 ring-amber-200"
              )}
            >
              {hasExistingPin ? "เปิดใช้งานแล้ว ✓" : "ยังไม่ตั้งรหัส"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDigits((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
        >
          {showDigits ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          <span>{showDigits ? "ซ่อนเลข" : "แสดงเลข"}</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        {hasExistingPin && (
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 py-3.5 sm:flex-row sm:items-center">
            <p className="text-xs font-extrabold text-slate-800">
              1. รหัสเดิม
            </p>
            <PinCodeInput
              idPrefix="profile-current-pin"
              size="md"
              value={currentPin}
              onChange={(next) => {
                setCurrentPin(next);
                if (pinError) setPinError(null);
                if (savedNotice) setSavedNotice(false);
              }}
              onComplete={() => {
                document.getElementById("profile-new-pin-0")?.focus();
              }}
              showDigits={showDigits}
            />
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 py-3.5 sm:flex-row sm:items-center">
          <p className="text-xs font-extrabold text-slate-800">
            {hasExistingPin ? "2. รหัสใหม่" : "1. รหัสใหม่"}
          </p>
          <PinCodeInput
            idPrefix="profile-new-pin"
            size="md"
            value={newPin}
            onChange={(next) => {
              setNewPin(next);
              if (pinError) setPinError(null);
              if (savedNotice) setSavedNotice(false);
            }}
            onComplete={() => {
              document.getElementById("profile-confirm-pin-0")?.focus();
            }}
            showDigits={showDigits}
          />
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <p className="text-xs font-extrabold text-slate-800">
              {hasExistingPin ? "3. ยืนยันรหัสใหม่" : "2. ยืนยันรหัสใหม่"}
            </p>
            {confirmMatched ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                ตรงกัน ✓
              </span>
            ) : confirmMismatch ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                ไม่ตรง
              </span>
            ) : null}
          </div>
          <PinCodeInput
            idPrefix="profile-confirm-pin"
            size="md"
            value={confirmPin}
            onChange={(next) => {
              setConfirmPin(next);
              if (pinError) setPinError(null);
              if (savedNotice) setSavedNotice(false);
            }}
            status={
              confirmMatched
                ? "success"
                : confirmMismatch
                ? "error"
                : "idle"
            }
            showDigits={showDigits}
          />
        </div>

        {pinError && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">
            {pinError}
          </p>
        )}

        {savedNotice && !pinError && (
          <p className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            <span>บันทึกรหัส PIN ใหม่เรียบร้อย ✓</span>
          </p>
        )}

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full rounded-2xl sm:w-auto"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>บันทึกรหัส PIN</span>
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
