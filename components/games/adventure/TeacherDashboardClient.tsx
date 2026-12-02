"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  Clock,
  Download,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import {
  exportSessionsToCsv,
  loadAdventureSessions,
  type AdventureGameSession,
} from "@/lib/flowchart-adventure-service";

const EMPTY_SESSIONS: AdventureGameSession[] = [];
let cachedSessionsRaw: string | null = null;
let cachedSessionsList: AdventureGameSession[] = EMPTY_SESSIONS;

function subscribeStorage(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

function getSessionsSnapshot(): AdventureGameSession[] {
  if (typeof window === "undefined") return EMPTY_SESSIONS;
  const raw = window.localStorage.getItem("flowchart-adventure-sessions-v1");
  if (raw === cachedSessionsRaw) return cachedSessionsList;
  cachedSessionsRaw = raw;
  cachedSessionsList = loadAdventureSessions();
  return cachedSessionsList;
}

function getServerSessionsSnapshot(): AdventureGameSession[] {
  return EMPTY_SESSIONS;
}

export function TeacherDashboardClient() {
  const sessions = React.useSyncExternalStore(
    subscribeStorage,
    getSessionsSnapshot,
    getServerSessionsSnapshot
  );
  const [query, setQuery] = React.useState("");
  const [selectedSession, setSelectedSession] =
    React.useState<AdventureGameSession | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.classroom.toLowerCase().includes(q)
    );
  }, [sessions, query]);

  const stats = React.useMemo(() => {
    const uniqueStudents = new Set(sessions.map((s) => s.studentId)).size;
    const completedCount = sessions.filter(
      (s) => s.completionStatus === "completed"
    ).length;
    const avgScore =
      sessions.length > 0
        ? Math.round(
            sessions.reduce((sum, s) => sum + s.totalScore, 0) / sessions.length
          )
        : 0;
    const avgTime =
      sessions.length > 0
        ? Math.round(
            sessions.reduce((sum, s) => sum + s.totalTimeSeconds, 0) /
              sessions.length
          )
        : 0;

    const missionAvg = (id: "mission-1" | "mission-2" | "mission-3") => {
      const vals = sessions
        .map((s) => s.missionResults.find((m) => m.missionId === id)?.score)
        .filter((v): v is number => typeof v === "number");
      if (vals.length === 0) return 0;
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    };

    const mistakeCounts = new Map<string, number>();
    sessions.forEach((s) => {
      s.missionResults.forEach((m) => {
        m.wrongItems.forEach((w) => {
          mistakeCounts.set(w, (mistakeCounts.get(w) ?? 0) + 1);
        });
      });
    });

    const commonMistakes = Array.from(mistakeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      uniqueStudents,
      completedCount,
      avgScore,
      avgTime,
      chartData: [
        { name: "Mission 1 (30)", score: missionAvg("mission-1"), fill: "#49B9F5" },
        { name: "Mission 2 (30)", score: missionAvg("mission-2"), fill: "#38B77B" },
        { name: "Mission 3 (40)", score: missionAvg("mission-3"), fill: "#9865D8" },
      ],
      commonMistakes,
    };
  }, [sessions]);

  const handleExportCsv = () => {
    const csv = exportSessionsToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowchart-adventure-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EAF6FF]">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#FFC83D]/70 bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/games/flowchart-adventure"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 text-[#2463B7] hover:bg-sky-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <p className="text-xs font-extrabold text-[#9865D8]">
                Teacher Analytics Dashboard • ข้อมูลจากการเล่นจริงเท่านั้น
              </p>
              <h1 className="text-xl font-black text-[#2463B7]">
                รายงานผลการเรียนรู้: FLOWCHART ADVENTURE
              </h1>
            </div>
          </div>

          <Button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="rounded-2xl bg-[#38B77B] font-extrabold text-white hover:bg-emerald-600 disabled:opacity-40"
          >
            <Download className="mr-1.5 h-4 w-4" /> Export CSV
          </Button>
        </div>

        {/* Summary KPI Cards */}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-3xl border border-sky-100 bg-white p-4 shadow-sm">
            <Users className="h-6 w-6 text-[#49B9F5]" />
            <p className="mt-2 text-xs font-bold text-slate-500">จำนวนนักเรียนที่บันทึก</p>
            <p className="text-2xl font-black text-slate-900">{stats.uniqueStudents}</p>
          </div>
          <div className="rounded-3xl border border-emerald-100 bg-white p-4 shadow-sm">
            <Trophy className="h-6 w-6 text-[#38B77B]" />
            <p className="mt-2 text-xs font-bold text-slate-500">ทำภารกิจผ่านเกณฑ์</p>
            <p className="text-2xl font-black text-emerald-700">{stats.completedCount}</p>
          </div>
          <div className="rounded-3xl border border-amber-100 bg-white p-4 shadow-sm">
            <Trophy className="h-6 w-6 text-[#FFC83D]" />
            <p className="mt-2 text-xs font-bold text-slate-500">คะแนนเฉลี่ยรวม</p>
            <p className="text-2xl font-black text-[#2463B7]">{stats.avgScore}/100</p>
          </div>
          <div className="rounded-3xl border border-purple-100 bg-white p-4 shadow-sm">
            <Clock className="h-6 w-6 text-[#9865D8]" />
            <p className="mt-2 text-xs font-bold text-slate-500">เวลาเฉลี่ยต่อรอบ</p>
            <p className="text-2xl font-black text-slate-900">{stats.avgTime} วิ</p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h2 className="mb-4 text-sm font-black text-[#2463B7]">
              📊 คะแนนเฉลี่ยแยกตามภารกิจ (Mission 1–3)
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fontWeight: 700 }} />
                  <YAxis domain={[0, 40]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="score" radius={[10, 10, 0, 0]}>
                    {stats.chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <h2 className="mb-4 text-sm font-black text-[#FF914D]">
              ⚠️ ข้อผิดพลาดที่พบบ่อย
            </h2>
            {stats.commonMistakes.length === 0 ? (
              <p className="text-sm font-semibold text-slate-500">
                ยังไม่มีข้อมูลข้อผิดพลาดที่บันทึกไว้ (ระบบจะแสดงเฉพาะข้อมูลจริงจากการเล่น)
              </p>
            ) : (
              <div className="space-y-2.5">
                {stats.commonMistakes.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-2xl bg-orange-50 px-3.5 py-2.5 text-xs font-bold text-orange-900"
                  >
                    <span>{item.name}</span>
                    <span className="rounded-full bg-orange-200 px-2.5 py-0.5 font-black">
                      {item.count} ครั้ง
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Student Records Table */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-black text-[#2463B7]">
              📋 รายการผลการเล่นจริงของนักเรียน ({filtered.length} รายการ)
            </h2>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อ รหัส หรือห้อง..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#49B9F5]"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 py-10 text-center">
              <p className="text-sm font-extrabold text-slate-600">
                ยังไม่มีประวัติการเล่นที่บันทึกไว้ในเครื่องนี้
              </p>
              <p className="mt-1 text-xs text-slate-500">
                เมื่อนักเรียนเล่นจบครบทั้ง 3 ภารกิจ ระบบจะบันทึกคะแนนจริงและแสดงผลที่นี่ทันที
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-extrabold">นักเรียน</th>
                    <th className="py-2.5 pr-3 font-extrabold">ห้อง</th>
                    <th className="py-2.5 pr-3 font-extrabold">คะแนนรวม</th>
                    <th className="py-2.5 pr-3 font-extrabold">ดาว</th>
                    <th className="py-2.5 pr-3 font-extrabold">เวลา</th>
                    <th className="py-2.5 font-extrabold">รายละเอียด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-sky-50/50">
                      <td className="py-3 pr-3 font-extrabold text-slate-900">
                        {s.displayName}{" "}
                        <span className="text-slate-400">({s.studentCode})</span>
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-600">
                        {s.classroom}
                      </td>
                      <td className="py-3 pr-3 font-black text-[#2463B7]">
                        {s.totalScore}/100
                      </td>
                      <td className="py-3 pr-3">
                        {"⭐".repeat(s.stars) || "—"}
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-600">
                        {s.totalTimeSeconds} วิ
                      </td>
                      <td className="py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedSession(s)}
                          className="rounded-xl text-[11px] font-bold"
                        >
                          ดูรายภารกิจ
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedSession && (
            <div className="mt-4 rounded-2xl border-2 border-[#49B9F5] bg-[#EAF6FF]/60 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-black text-[#2463B7]">
                  ผลรายบุคคล: {selectedSession.displayName} ({selectedSession.totalScore}/100)
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedSession(null)}
                  className="text-xs font-extrabold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ปิด ✕
                </button>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {selectedSession.missionResults.map((m) => (
                  <div key={m.missionId} className="rounded-xl bg-white p-3 text-xs">
                    <p className="font-extrabold text-slate-800">{m.missionTitle}</p>
                    <p className="mt-1 font-black text-[#38B77B]">
                      {m.score}/{m.maxScore} คะแนน
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ผิด {m.incorrectCount} • คำใบ้ {m.hintsUsed} • {m.completionTime} วิ
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
