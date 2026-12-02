import type { FlowchartMissionLevel } from "@/lib/flowchart-mission-engine";

export const FLOWCHART_MISSION_LEVELS: FlowchartMissionLevel[] = [
  // =========================================================================
  // ด่าน 1: ระบบตรวจผลสอบผ่าน / ไม่ผ่าน (ตัวอย่างภารกิจหลักจากโจทย์!)
  // =========================================================================
  {
    id: 1,
    title: "ระบบตัดสินผลสอบผ่าน / ไม่ผ่าน",
    difficulty: "เริ่มต้น",
    conceptTag: "Decision พื้นฐาน",
    skillId: "logic-reasoning",
    scenario:
      "ออกแบบผังงานรับคะแนนสอบ (score) หากคะแนนมากกว่าหรือเท่ากับ 50 ให้แสดงผล 'สอบผ่าน' มิฉะนั้นแสดงผล 'ไม่ผ่าน'",
    analysisPoints: [
      "ข้อมูลเข้า (Input): คะแนนสอบ score",
      "เงื่อนไข (Decision): score >= 50",
      "ผลลัพธ์ (Output): ใช่ → สอบผ่าน | ไม่ใช่ → ไม่ผ่าน",
    ],
    hint: "รับค่า score → ตรวจเงื่อนไข score >= 50 → สาขาใช่แสดง 'สอบผ่าน' / สาขาไม่ใช่แสดง 'ไม่ผ่าน'",
    slots: [
      {
        id: "s1-start",
        expectedKind: "start",
        gridX: 0,
        gridZ: 0,
        nextSlotId: "s1-in",
        lockedBlockId: "b1-start",
        slotLabel: "จุดเริ่มต้น",
      },
      {
        id: "s1-in",
        expectedKind: "input",
        gridX: 0,
        gridZ: 1,
        nextSlotId: "s1-dec",
        slotLabel: "รับข้อมูลคะแนน",
      },
      {
        id: "s1-dec",
        expectedKind: "decision",
        gridX: 0,
        gridZ: 2,
        yesSlotId: "s1-yes",
        noSlotId: "s1-no",
        slotLabel: "เงื่อนไขตัดสินผล",
      },
      {
        id: "s1-yes",
        expectedKind: "output",
        gridX: -1.35,
        gridZ: 3,
        nextSlotId: "s1-end",
        slotLabel: "ผลลัพธ์ (ใช่ / Yes)",
      },
      {
        id: "s1-no",
        expectedKind: "output",
        gridX: 1.35,
        gridZ: 3,
        nextSlotId: "s1-end",
        slotLabel: "ผลลัพธ์ (ไม่ใช่ / No)",
      },
      {
        id: "s1-end",
        expectedKind: "end",
        gridX: 0,
        gridZ: 4,
        lockedBlockId: "b1-end",
        slotLabel: "จุดสิ้นสุด",
      },
    ],
    palette: [
      {
        id: "b1-start",
        nodeKind: "start",
        label: "เริ่มต้น (Start)",
        shortLabel: "Start",
        op: { kind: "start" },
      },
      {
        id: "b1-in",
        nodeKind: "input",
        label: "รับค่าคะแนนสอบ (score)",
        shortLabel: "รับ score",
        op: { kind: "input", varName: "score" },
      },
      {
        id: "b1-dec-ok",
        nodeKind: "decision",
        label: "score >= 50 ?",
        shortLabel: "score >= 50",
        op: { kind: "compare", varName: "score", operator: ">=", threshold: 50 },
      },
      {
        id: "b1-dec-wrong",
        nodeKind: "decision",
        label: "score > 80 ?",
        shortLabel: "score > 80",
        op: { kind: "compare", varName: "score", operator: ">", threshold: 80 },
        isDistractor: true,
      },
      {
        id: "b1-out-pass",
        nodeKind: "output",
        label: "แสดงผล: สอบผ่าน",
        shortLabel: "สอบผ่าน",
        op: { kind: "output", message: "สอบผ่าน" },
      },
      {
        id: "b1-out-fail",
        nodeKind: "output",
        label: "แสดงผล: ไม่ผ่าน",
        shortLabel: "ไม่ผ่าน",
        op: { kind: "output", message: "ไม่ผ่าน" },
      },
      {
        id: "b1-end",
        nodeKind: "end",
        label: "สิ้นสุด (End)",
        shortLabel: "End",
        op: { kind: "end" },
      },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s1-in": "b1-in",
      "s1-dec": "b1-dec-ok",
      "s1-yes": "b1-out-pass",
      "s1-no": "b1-out-fail",
    },
    testCases: [
      { id: "tc1-1", label: "คะแนน 78", inputs: { score: 78 }, expectedOutput: "สอบผ่าน" },
      { id: "tc1-2", label: "คะแนน 50 (ขอบเขต)", inputs: { score: 50 }, expectedOutput: "สอบผ่าน" },
      { id: "tc1-3", label: "คะแนน 35", inputs: { score: 35 }, expectedOutput: "ไม่ผ่าน" },
    ],
    theme: {
      skyHex: "#e0f2fe",
      platformHex: "#0f172a",
      gridHex: "#38bdf8",
      accentHex: "#0284c7",
      glowHex: "#7dd3fc",
    },
  },

  // =========================================================================
  // ด่าน 2: ระบบให้ส่วนลดร้านสหกรณ์โรงเรียน
  // =========================================================================
  {
    id: 2,
    title: "ระบบส่วนลดร้านสหกรณ์ 50 บาท",
    difficulty: "เริ่มต้น",
    conceptTag: "Process + Decision",
    skillId: "algorithm-design",
    scenario:
      "รับยอดซื้อสินค้า (total) หากยอดซื้อ >= 500 บาท ให้ลดราคา 50 บาทแล้วแสดงยอดสุทธิ มิฉะนั้นแสดงยอดปกติ",
    analysisPoints: [
      "รับค่ายอดซื้อ total",
      "ตรวจเงื่อนไข total >= 500",
      "ถ้าใช่: ลบ 50 บาทก่อนแสดงผล | ถ้าไม่ใช่: แสดงราคาปกติ",
    ],
    hint: "ในสาขาใช่ ต้องวางบล็อกคำนวณ 'ลดราคา 50 บาท' ก่อนแล้วค่อยเชื่อมไปแสดงยอดสุทธิ",
    slots: [
      { id: "s2-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s2-in", lockedBlockId: "b2-start", slotLabel: "เริ่มต้น" },
      { id: "s2-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s2-dec", slotLabel: "รับยอดซื้อ" },
      { id: "s2-dec", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s2-proc", noSlotId: "s2-out", slotLabel: "ตรวจยอดซื้อ" },
      { id: "s2-proc", expectedKind: "process", gridX: -1.4, gridZ: 3, nextSlotId: "s2-out", slotLabel: "คำนวณส่วนลด (Yes)" },
      { id: "s2-out", expectedKind: "output", gridX: 0, gridZ: 4, nextSlotId: "s2-end", slotLabel: "แสดงยอดชำระ" },
      { id: "s2-end", expectedKind: "end", gridX: 0, gridZ: 5, lockedBlockId: "b2-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b2-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b2-in", nodeKind: "input", label: "รับยอดซื้อ (total)", shortLabel: "รับ total", op: { kind: "input", varName: "total" } },
      { id: "b2-dec-ok", nodeKind: "decision", label: "total >= 500 ?", shortLabel: "total >= 500", op: { kind: "compare", varName: "total", operator: ">=", threshold: 500 } },
      { id: "b2-dec-bad", nodeKind: "decision", label: "total < 500 ?", shortLabel: "total < 500", op: { kind: "compare", varName: "total", operator: "<", threshold: 500 }, isDistractor: true },
      { id: "b2-proc-ok", nodeKind: "process", label: "total = total - 50", shortLabel: "ลด 50 บาท", op: { kind: "sub", varName: "total", amount: 50 } },
      { id: "b2-proc-bad", nodeKind: "process", label: "total = total + 50", shortLabel: "บวก 50 บาท", op: { kind: "add", varName: "total", amount: 50 }, isDistractor: true },
      { id: "b2-out", nodeKind: "output", label: "แสดงยอดสุทธิ (total)", shortLabel: "แสดงยอดสุทธิ", op: { kind: "output", message: "ยอดชำระ", includeVar: "total" } },
      { id: "b2-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s2-in": "b2-in",
      "s2-dec": "b2-dec-ok",
      "s2-proc": "b2-proc-ok",
      "s2-out": "b2-out",
    },
    testCases: [
      { id: "tc2-1", label: "ซื้อ 600 บาท", inputs: { total: 600 }, expectedOutput: "ยอดชำระ (550)" },
      { id: "tc2-2", label: "ซื้อ 500 บาท", inputs: { total: 500 }, expectedOutput: "ยอดชำระ (450)" },
      { id: "tc2-3", label: "ซื้อ 320 บาท", inputs: { total: 320 }, expectedOutput: "ยอดชำระ (320)" },
    ],
    theme: {
      skyHex: "#dcfce7",
      platformHex: "#064e3b",
      gridHex: "#34d399",
      accentHex: "#059669",
      glowHex: "#6ee7b7",
    },
  },

  // =========================================================================
  // ด่าน 3: ระบบรดน้ำต้นไม้อัตโนมัติ Smart Farm
  // =========================================================================
  {
    id: 3,
    title: "สมาร์ตฟาร์มรดน้ำอัตโนมัติ",
    difficulty: "เริ่มต้น",
    conceptTag: "IoT Condition",
    skillId: "logic-reasoning",
    scenario:
      "เซนเซอร์อ่านค่าความชื้นดิน (moisture) หากความชื้นน้อยกว่า 40% ให้สั่ง 'เปิดปั๊มน้ำ' มิฉะนั้นสั่ง 'ปิดปั๊มน้ำ'",
    analysisPoints: [
      "รับค่าความชื้นดิน moisture",
      "เงื่อนไข: moisture < 40",
      "ใช่ → เปิดปั๊มน้ำ | ไม่ใช่ → ปิดปั๊มน้ำ",
    ],
    hint: "ดินแห้งคือความชื้นน้อยกว่า 40 (moisture < 40) จึงต้องเปิดปั๊มน้ำในสาขาใช่",
    slots: [
      { id: "s3-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s3-in", lockedBlockId: "b3-start", slotLabel: "เริ่มต้น" },
      { id: "s3-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s3-dec", slotLabel: "อ่านค่าเซนเซอร์" },
      { id: "s3-dec", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s3-yes", noSlotId: "s3-no", slotLabel: "ตรวจความชื้น" },
      { id: "s3-yes", expectedKind: "output", gridX: -1.35, gridZ: 3, nextSlotId: "s3-end", slotLabel: "สั่งงาน (Yes)" },
      { id: "s3-no", expectedKind: "output", gridX: 1.35, gridZ: 3, nextSlotId: "s3-end", slotLabel: "สั่งงาน (No)" },
      { id: "s3-end", expectedKind: "end", gridX: 0, gridZ: 4, lockedBlockId: "b3-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b3-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b3-in", nodeKind: "input", label: "รับค่าความชื้น (moisture)", shortLabel: "รับ moisture", op: { kind: "input", varName: "moisture" } },
      { id: "b3-dec-ok", nodeKind: "decision", label: "moisture < 40 ?", shortLabel: "moisture < 40", op: { kind: "compare", varName: "moisture", operator: "<", threshold: 40 } },
      { id: "b3-dec-bad", nodeKind: "decision", label: "moisture > 40 ?", shortLabel: "moisture > 40", op: { kind: "compare", varName: "moisture", operator: ">", threshold: 40 }, isDistractor: true },
      { id: "b3-out-on", nodeKind: "output", label: "แสดงผล: เปิดปั๊มน้ำ", shortLabel: "เปิดปั๊มน้ำ", op: { kind: "output", message: "เปิดปั๊มน้ำ" } },
      { id: "b3-out-off", nodeKind: "output", label: "แสดงผล: ปิดปั๊มน้ำ", shortLabel: "ปิดปั๊มน้ำ", op: { kind: "output", message: "ปิดปั๊มน้ำ" } },
      { id: "b3-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {
      "s3-in": "b3-in",
      "s3-dec": "b3-dec-bad", // Buggy starter to debug!
    },
    solutionPlacements: {
      "s3-in": "b3-in",
      "s3-dec": "b3-dec-ok",
      "s3-yes": "b3-out-on",
      "s3-no": "b3-out-off",
    },
    testCases: [
      { id: "tc3-1", label: "ความชื้น 25%", inputs: { moisture: 25 }, expectedOutput: "เปิดปั๊มน้ำ" },
      { id: "tc3-2", label: "ความชื้น 40%", inputs: { moisture: 40 }, expectedOutput: "ปิดปั๊มน้ำ" },
      { id: "tc3-3", label: "ความชื้น 68%", inputs: { moisture: 68 }, expectedOutput: "ปิดปั๊มน้ำ" },
    ],
    theme: {
      skyHex: "#ecfdf5",
      platformHex: "#14532d",
      gridHex: "#4ade80",
      accentHex: "#16a34a",
      glowHex: "#86efac",
    },
  },

  // =========================================================================
  // ด่าน 4: ระบบคำนวณคะแนนรวม + ตัดสินผลสอบ (กลางภาค + ปลายภาค)
  // =========================================================================
  {
    id: 4,
    title: "คำนวณคะแนนสอบรวม + ตัดสินผล",
    difficulty: "ปานกลาง",
    conceptTag: "Input → Process → Decision",
    skillId: "algorithm-design",
    scenario:
      "รับคะแนนกลางภาค (mid) และปลายภาค (fin) นำมารวมเป็น score หาก score >= 50 แสดง 'ผ่าน' มิฉะนั้นแสดง 'ซ่อม'",
    analysisPoints: [
      "ประมวลผลรวมคะแนน: score = mid + fin",
      "ตรวจสอบเงื่อนไข: score >= 50",
      "แยกผลลัพธ์ 2 ทาง: ผ่าน / ซ่อม",
    ],
    hint: "รับข้อมูล → คำนวณ score = mid + fin → ตรวจ score >= 50 → แสดงผลผ่านหรือซ่อม",
    slots: [
      { id: "s4-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s4-in", lockedBlockId: "b4-start", slotLabel: "เริ่มต้น" },
      { id: "s4-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s4-proc", slotLabel: "รับคะแนน mid, fin" },
      { id: "s4-proc", expectedKind: "process", gridX: 0, gridZ: 2, nextSlotId: "s4-dec", slotLabel: "คำนวณคะแนนรวม" },
      { id: "s4-dec", expectedKind: "decision", gridX: 0, gridZ: 3, yesSlotId: "s4-yes", noSlotId: "s4-no", slotLabel: "ตัดสินผลสอบ" },
      { id: "s4-yes", expectedKind: "output", gridX: -1.4, gridZ: 4, nextSlotId: "s4-end", slotLabel: "ผลลัพธ์ (Yes)" },
      { id: "s4-no", expectedKind: "output", gridX: 1.4, gridZ: 4, nextSlotId: "s4-end", slotLabel: "ผลลัพธ์ (No)" },
      { id: "s4-end", expectedKind: "end", gridX: 0, gridZ: 5, lockedBlockId: "b4-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b4-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b4-in", nodeKind: "input", label: "รับค่า mid และ fin", shortLabel: "รับ mid, fin", op: { kind: "input", varName: "mid" } },
      { id: "b4-proc-ok", nodeKind: "process", label: "score = mid + fin", shortLabel: "score = mid+fin", op: { kind: "sumVars", targetVar: "score", varA: "mid", varB: "fin" } },
      { id: "b4-proc-bad", nodeKind: "process", label: "score = 40 (ค่าคงที่)", shortLabel: "score = 40", op: { kind: "set", varName: "score", value: 40 }, isDistractor: true },
      { id: "b4-dec-ok", nodeKind: "decision", label: "score >= 50 ?", shortLabel: "score >= 50", op: { kind: "compare", varName: "score", operator: ">=", threshold: 50 } },
      { id: "b4-out-pass", nodeKind: "output", label: "แสดงผล: ผ่าน (score)", shortLabel: "ผ่าน", op: { kind: "output", message: "ผ่าน", includeVar: "score" } },
      { id: "b4-out-fix", nodeKind: "output", label: "แสดงผล: ซ่อม (score)", shortLabel: "ซ่อม", op: { kind: "output", message: "ซ่อม", includeVar: "score" } },
      { id: "b4-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s4-in": "b4-in",
      "s4-proc": "b4-proc-ok",
      "s4-dec": "b4-dec-ok",
      "s4-yes": "b4-out-pass",
      "s4-no": "b4-out-fix",
    },
    testCases: [
      { id: "tc4-1", label: "mid=30, fin=35", inputs: { mid: 30, fin: 35 }, expectedOutput: "ผ่าน (65)" },
      { id: "tc4-2", label: "mid=25, fin=25", inputs: { mid: 25, fin: 25 }, expectedOutput: "ผ่าน (50)" },
      { id: "tc4-3", label: "mid=20, fin=18", inputs: { mid: 20, fin: 18 }, expectedOutput: "ซ่อม (38)" },
    ],
    theme: {
      skyHex: "#e0e7ff",
      platformHex: "#1e1b4b",
      gridHex: "#818cf8",
      accentHex: "#4f46e5",
      glowHex: "#a5b4fc",
    },
  },

  // =========================================================================
  // ด่าน 5: ตู้ ATM ตรวจสอบยอดเงินก่อนถอน
  // =========================================================================
  {
    id: 5,
    title: "ระบบถอนเงิน ATM 500 บาท",
    difficulty: "ปานกลาง",
    conceptTag: "Validation Logic",
    skillId: "debugging",
    scenario:
      "ลูกค้าต้องการถอนเงิน 500 บาท รับยอดเงินคงเหลือ (balance) หาก balance >= 500 ให้หักเงิน 500 บาทแล้วแสดงยอดคงเหลือ มิฉะนั้นแสดง 'เงินไม่พอ'",
    analysisPoints: [
      "ตรวจ balance >= 500 ก่อนหักเงินเสมอ",
      "สาขาใช่: balance = balance - 500 → แสดงยอดคงเหลือ",
      "สาขาไม่ใช่: แสดง 'เงินไม่พอ'",
    ],
    hint: "อย่าลืมแก้เงื่อนไขเริ่มต้นที่ผิดพลาด ให้เช็ก balance >= 500 และหักเงิน 500 บาท",
    slots: [
      { id: "s5-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s5-in", lockedBlockId: "b5-start", slotLabel: "เริ่มต้น" },
      { id: "s5-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s5-dec", slotLabel: "รับยอดเงินในบัญชี" },
      { id: "s5-dec", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s5-proc", noSlotId: "s5-no", slotLabel: "ตรวจยอดเงินเพียงพอ" },
      { id: "s5-proc", expectedKind: "process", gridX: -1.4, gridZ: 3, nextSlotId: "s5-yes", slotLabel: "หักเงิน 500 บาท" },
      { id: "s5-yes", expectedKind: "output", gridX: -1.4, gridZ: 4, nextSlotId: "s5-end", slotLabel: "แสดงยอดคงเหลือ" },
      { id: "s5-no", expectedKind: "output", gridX: 1.4, gridZ: 3.5, nextSlotId: "s5-end", slotLabel: "แจ้งเตือน (No)" },
      { id: "s5-end", expectedKind: "end", gridX: 0, gridZ: 5, lockedBlockId: "b5-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b5-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b5-in", nodeKind: "input", label: "รับยอดเงิน (balance)", shortLabel: "รับ balance", op: { kind: "input", varName: "balance" } },
      { id: "b5-dec-ok", nodeKind: "decision", label: "balance >= 500 ?", shortLabel: "balance >= 500", op: { kind: "compare", varName: "balance", operator: ">=", threshold: 500 } },
      { id: "b5-dec-bad", nodeKind: "decision", label: "balance > 1000 ?", shortLabel: "balance > 1000", op: { kind: "compare", varName: "balance", operator: ">", threshold: 1000 }, isDistractor: true },
      { id: "b5-proc-ok", nodeKind: "process", label: "balance = balance - 500", shortLabel: "หัก 500 บาท", op: { kind: "sub", varName: "balance", amount: 500 } },
      { id: "b5-proc-bad", nodeKind: "process", label: "balance = balance + 500", shortLabel: "เพิ่ม 500 บาท", op: { kind: "add", varName: "balance", amount: 500 }, isDistractor: true },
      { id: "b5-out-ok", nodeKind: "output", label: "แสดง: ถอนสำเร็จ เหลือ (balance)", shortLabel: "ถอนสำเร็จ", op: { kind: "output", message: "คงเหลือ", includeVar: "balance" } },
      { id: "b5-out-no", nodeKind: "output", label: "แสดง: เงินไม่พอ", shortLabel: "เงินไม่พอ", op: { kind: "output", message: "เงินไม่พอ" } },
      { id: "b5-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {
      "s5-dec": "b5-dec-bad",
      "s5-proc": "b5-proc-bad",
    },
    solutionPlacements: {
      "s5-in": "b5-in",
      "s5-dec": "b5-dec-ok",
      "s5-proc": "b5-proc-ok",
      "s5-yes": "b5-out-ok",
      "s5-no": "b5-out-no",
    },
    testCases: [
      { id: "tc5-1", label: "มีเงิน 1,200 บาท", inputs: { balance: 1200 }, expectedOutput: "คงเหลือ (700)" },
      { id: "tc5-2", label: "มีเงิน 500 บาท", inputs: { balance: 500 }, expectedOutput: "คงเหลือ (0)" },
      { id: "tc5-3", label: "มีเงิน 300 บาท", inputs: { balance: 300 }, expectedOutput: "เงินไม่พอ" },
    ],
    theme: {
      skyHex: "#fef3c7",
      platformHex: "#451a03",
      gridHex: "#fbbf24",
      accentHex: "#d97706",
      glowHex: "#fde68a",
    },
  },

  // =========================================================================
  // ด่าน 6: ระบบคิดค่าจอดรถ (ชั่วโมงละ 20 บาท ฟรี 1 ชม.แรก? -> เกิน 2 ชม.คิด 20/ชม.)
  // =========================================================================
  {
    id: 6,
    title: "ระบบคิดค่าจอดรถอัจฉริยะ",
    difficulty: "ปานกลาง",
    conceptTag: "Branch Calculation",
    skillId: "algorithm-design",
    scenario:
      "รับจำนวนชั่วโมงจอดรถ (hours) หากจอด <= 1 ชั่วโมง แสดง 'จอดฟรี' มิฉะนั้นคำนวณค่าจอด hours × 20 แล้วแสดงราคา",
    analysisPoints: [
      "ตรวจเงื่อนไข hours <= 1",
      "ใช่ → แสดง 'จอดฟรี'",
      "ไม่ใช่ → คำนวณ hours = hours × 20 แล้วแสดงค่าจอด",
    ],
    hint: "สาขาไม่ใช่ต้องนำจำนวนชั่วโมงไปคูณ 20 ก่อนส่งไปยังบล็อกแสดงค่าจอด",
    slots: [
      { id: "s6-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s6-in", lockedBlockId: "b6-start", slotLabel: "เริ่มต้น" },
      { id: "s6-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s6-dec", slotLabel: "รับชั่วโมงจอด" },
      { id: "s6-dec", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s6-yes", noSlotId: "s6-proc", slotLabel: "ตรวจสิทธิ์จอดฟรี" },
      { id: "s6-yes", expectedKind: "output", gridX: -1.4, gridZ: 3.5, nextSlotId: "s6-end", slotLabel: "แสดงผล (Yes)" },
      { id: "s6-proc", expectedKind: "process", gridX: 1.4, gridZ: 3, nextSlotId: "s6-no", slotLabel: "คำนวณค่าจอด (No)" },
      { id: "s6-no", expectedKind: "output", gridX: 1.4, gridZ: 4, nextSlotId: "s6-end", slotLabel: "แสดงราคา (No)" },
      { id: "s6-end", expectedKind: "end", gridX: 0, gridZ: 5, lockedBlockId: "b6-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b6-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b6-in", nodeKind: "input", label: "รับชั่วโมงจอด (hours)", shortLabel: "รับ hours", op: { kind: "input", varName: "hours" } },
      { id: "b6-dec-ok", nodeKind: "decision", label: "hours <= 1 ?", shortLabel: "hours <= 1", op: { kind: "compare", varName: "hours", operator: "<=", threshold: 1 } },
      { id: "b6-dec-bad", nodeKind: "decision", label: "hours >= 5 ?", shortLabel: "hours >= 5", op: { kind: "compare", varName: "hours", operator: ">=", threshold: 5 }, isDistractor: true },
      { id: "b6-proc-ok", nodeKind: "process", label: "ค่าจอด = hours × 20", shortLabel: "hours × 20", op: { kind: "mul", varName: "hours", factor: 20 } },
      { id: "b6-proc-bad", nodeKind: "process", label: "ค่าจอด = hours × 10", shortLabel: "hours × 10", op: { kind: "mul", varName: "hours", factor: 10 }, isDistractor: true },
      { id: "b6-out-free", nodeKind: "output", label: "แสดง: จอดฟรี", shortLabel: "จอดฟรี", op: { kind: "output", message: "จอดฟรี" } },
      { id: "b6-out-pay", nodeKind: "output", label: "แสดง: ค่าจอด (hours)", shortLabel: "แสดงค่าจอด", op: { kind: "output", message: "ค่าจอด", includeVar: "hours" } },
      { id: "b6-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s6-in": "b6-in",
      "s6-dec": "b6-dec-ok",
      "s6-yes": "b6-out-free",
      "s6-proc": "b6-proc-ok",
      "s6-no": "b6-out-pay",
    },
    testCases: [
      { id: "tc6-1", label: "จอด 1 ชม.", inputs: { hours: 1 }, expectedOutput: "จอดฟรี" },
      { id: "tc6-2", label: "จอด 3 ชม.", inputs: { hours: 3 }, expectedOutput: "ค่าจอด (60)" },
      { id: "tc6-3", label: "จอด 5 ชม.", inputs: { hours: 5 }, expectedOutput: "ค่าจอด (100)" },
    ],
    theme: {
      skyHex: "#f3e8ff",
      platformHex: "#3b0764",
      gridHex: "#c084fc",
      accentHex: "#9333ea",
      glowHex: "#d8b4fe",
    },
  },

  // =========================================================================
  // ด่าน 7: ระบบตัดเกรด 3 ระดับ (A / B / ไม่ผ่าน) — Nested Decision
  // =========================================================================
  {
    id: 7,
    title: "เครื่องคัดแยกเกรด A / B / ไม่ผ่าน",
    difficulty: "ปานกลาง",
    conceptTag: "Nested Decision 2 ชั้น",
    skillId: "logic-reasoning",
    scenario:
      "รับคะแนนสอบ (score) หาก score >= 80 แสดง 'เกรด A' | มิฉะนั้นตรวจต่อว่า score >= 50 หรือไม่ (ใช่ → 'เกรด B', ไม่ใช่ → 'ไม่ผ่าน')",
    analysisPoints: [
      "เงื่อนไขชั้นที่ 1: score >= 80 → เกรด A",
      "เงื่อนไขชั้นที่ 2 (เมื่อไม่ถึง 80): score >= 50 → เกรด B",
      "นอกเหนือจากนั้น → ไม่ผ่าน",
    ],
    hint: "วางเงื่อนไขที่สูงกว่า (score >= 80) ไว้ด้านบนก่อน แล้วค่อยตรวจ score >= 50 ในสาขาไม่ใช่",
    slots: [
      { id: "s7-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s7-in", lockedBlockId: "b7-start", slotLabel: "เริ่มต้น" },
      { id: "s7-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s7-dec1", slotLabel: "รับคะแนนสอบ" },
      { id: "s7-dec1", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s7-outA", noSlotId: "s7-dec2", slotLabel: "เงื่อนไขที่ 1 (เกรด A)" },
      { id: "s7-outA", expectedKind: "output", gridX: -1.6, gridZ: 3.2, nextSlotId: "s7-end", slotLabel: "ผลลัพธ์เกรด A" },
      { id: "s7-dec2", expectedKind: "decision", gridX: 1.2, gridZ: 3, yesSlotId: "s7-outB", noSlotId: "s7-outF", slotLabel: "เงื่อนไขที่ 2 (เกรด B)" },
      { id: "s7-outB", expectedKind: "output", gridX: 0.2, gridZ: 4.2, nextSlotId: "s7-end", slotLabel: "ผลลัพธ์เกรด B" },
      { id: "s7-outF", expectedKind: "output", gridX: 2.0, gridZ: 4.2, nextSlotId: "s7-end", slotLabel: "ผลลัพธ์ไม่ผ่าน" },
      { id: "s7-end", expectedKind: "end", gridX: 0, gridZ: 5.2, lockedBlockId: "b7-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b7-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b7-in", nodeKind: "input", label: "รับคะแนน (score)", shortLabel: "รับ score", op: { kind: "input", varName: "score" } },
      { id: "b7-dec80", nodeKind: "decision", label: "score >= 80 ?", shortLabel: "score >= 80", op: { kind: "compare", varName: "score", operator: ">=", threshold: 80 } },
      { id: "b7-dec50", nodeKind: "decision", label: "score >= 50 ?", shortLabel: "score >= 50", op: { kind: "compare", varName: "score", operator: ">=", threshold: 50 } },
      { id: "b7-outA", nodeKind: "output", label: "แสดง: เกรด A", shortLabel: "เกรด A", op: { kind: "output", message: "เกรด A" } },
      { id: "b7-outB", nodeKind: "output", label: "แสดง: เกรด B", shortLabel: "เกรด B", op: { kind: "output", message: "เกรด B" } },
      { id: "b7-outF", nodeKind: "output", label: "แสดง: ไม่ผ่าน", shortLabel: "ไม่ผ่าน", op: { kind: "output", message: "ไม่ผ่าน" } },
      { id: "b7-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s7-in": "b7-in",
      "s7-dec1": "b7-dec80",
      "s7-outA": "b7-outA",
      "s7-dec2": "b7-dec50",
      "s7-outB": "b7-outB",
      "s7-outF": "b7-outF",
    },
    testCases: [
      { id: "tc7-1", label: "คะแนน 88", inputs: { score: 88 }, expectedOutput: "เกรด A" },
      { id: "tc7-2", label: "คะแนน 64", inputs: { score: 64 }, expectedOutput: "เกรด B" },
      { id: "tc7-3", label: "คะแนน 42", inputs: { score: 42 }, expectedOutput: "ไม่ผ่าน" },
    ],
    theme: {
      skyHex: "#fce7f3",
      platformHex: "#500724",
      gridHex: "#f472b6",
      accentHex: "#db2777",
      glowHex: "#f9a8d4",
    },
  },

  // =========================================================================
  // ด่าน 8: ระบบเตือนอุณหภูมิห้องเซิร์ฟเวอร์ (3 ระดับ)
  // =========================================================================
  {
    id: 8,
    title: "ระบบเตือนอุณหภูมิห้องเซิร์ฟเวอร์",
    difficulty: "ท้าทาย",
    conceptTag: "Alert Escalation",
    skillId: "debugging",
    scenario:
      "รับอุณหภูมิห้อง (temp) หาก temp >= 35 แสดง 'ฉุกเฉิน' | หาก temp >= 28 แสดง 'เปิดแอร์เพิ่ม' | ต่ำกว่านั้นแสดง 'ปกติ'",
    analysisPoints: [
      "ตรวจจุดวิกฤตก่อน: temp >= 35 → ฉุกเฉิน",
      "ระดับเฝ้าระวัง: temp >= 28 → เปิดแอร์เพิ่ม",
      "ปลอดภัย: ต่ำกว่า 28 → ปกติ",
    ],
    hint: "มีบั๊กสลับลำดับเงื่อนไขเริ่มต้นอยู่! ต้องตรวจ temp >= 35 ก่อน temp >= 28",
    slots: [
      { id: "s8-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s8-in", lockedBlockId: "b8-start", slotLabel: "เริ่มต้น" },
      { id: "s8-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s8-dec1", slotLabel: "อ่านอุณหภูมิ" },
      { id: "s8-dec1", expectedKind: "decision", gridX: 0, gridZ: 2, yesSlotId: "s8-crit", noSlotId: "s8-dec2", slotLabel: "ตรวจวิกฤต (>=35)" },
      { id: "s8-crit", expectedKind: "output", gridX: -1.6, gridZ: 3.2, nextSlotId: "s8-end", slotLabel: "แจ้งเตือนฉุกเฉิน" },
      { id: "s8-dec2", expectedKind: "decision", gridX: 1.2, gridZ: 3, yesSlotId: "s8-warn", noSlotId: "s8-ok", slotLabel: "ตรวจเฝ้าระวัง (>=28)" },
      { id: "s8-warn", expectedKind: "output", gridX: 0.2, gridZ: 4.2, nextSlotId: "s8-end", slotLabel: "เปิดแอร์เพิ่ม" },
      { id: "s8-ok", expectedKind: "output", gridX: 2.0, gridZ: 4.2, nextSlotId: "s8-end", slotLabel: "สถานะปกติ" },
      { id: "s8-end", expectedKind: "end", gridX: 0, gridZ: 5.2, lockedBlockId: "b8-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b8-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b8-in", nodeKind: "input", label: "รับอุณหภูมิ (temp)", shortLabel: "รับ temp", op: { kind: "input", varName: "temp" } },
      { id: "b8-dec35", nodeKind: "decision", label: "temp >= 35 ?", shortLabel: "temp >= 35", op: { kind: "compare", varName: "temp", operator: ">=", threshold: 35 } },
      { id: "b8-dec28", nodeKind: "decision", label: "temp >= 28 ?", shortLabel: "temp >= 28", op: { kind: "compare", varName: "temp", operator: ">=", threshold: 28 } },
      { id: "b8-out-crit", nodeKind: "output", label: "แสดง: ฉุกเฉิน", shortLabel: "ฉุกเฉิน", op: { kind: "output", message: "ฉุกเฉิน" } },
      { id: "b8-out-warn", nodeKind: "output", label: "แสดง: เปิดแอร์เพิ่ม", shortLabel: "เปิดแอร์เพิ่ม", op: { kind: "output", message: "เปิดแอร์เพิ่ม" } },
      { id: "b8-out-ok", nodeKind: "output", label: "แสดง: ปกติ", shortLabel: "ปกติ", op: { kind: "output", message: "ปกติ" } },
      { id: "b8-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {
      "s8-in": "b8-in",
      "s8-dec1": "b8-dec28", // Inverted bug!
      "s8-dec2": "b8-dec35",
    },
    solutionPlacements: {
      "s8-in": "b8-in",
      "s8-dec1": "b8-dec35",
      "s8-crit": "b8-out-crit",
      "s8-dec2": "b8-dec28",
      "s8-warn": "b8-out-warn",
      "s8-ok": "b8-out-ok",
    },
    testCases: [
      { id: "tc8-1", label: "อุณหภูมิ 38°C", inputs: { temp: 38 }, expectedOutput: "ฉุกเฉิน" },
      { id: "tc8-2", label: "อุณหภูมิ 30°C", inputs: { temp: 30 }, expectedOutput: "เปิดแอร์เพิ่ม" },
      { id: "tc8-3", label: "อุณหภูมิ 24°C", inputs: { temp: 24 }, expectedOutput: "ปกติ" },
    ],
    theme: {
      skyHex: "#ffedd5",
      platformHex: "#431407",
      gridHex: "#fb923c",
      accentHex: "#ea580c",
      glowHex: "#fdba74",
    },
  },

  // =========================================================================
  // ด่าน 9: ระบบคำนวณโบนัสจิตอาสา + ตัดสินผลผ่านเกณฑ์
  // =========================================================================
  {
    id: 9,
    title: "คะแนนสอบ + โบนัสจิตอาสา 10 คะแนน",
    difficulty: "ท้าทาย",
    conceptTag: "Multi-step Process & Decision",
    skillId: "algorithm-design",
    scenario:
      "รับคะแนนสอบ (score) บวกโบนัสจิตอาสา +10 คะแนน จากนั้นตรวจว่า score >= 80 แสดง 'ดีเยี่ยม' | >= 50 แสดง 'ผ่าน' | น้อยกว่านั้นแสดง 'ไม่ผ่าน'",
    analysisPoints: [
      "ต้องบวกโบนัส +10 ก่อนเข้าเงื่อนไขตัดสิน",
      "เงื่อนไขที่ 1: score >= 80 → ดีเยี่ยม",
      "เงื่อนไขที่ 2: score >= 50 → ผ่าน | ไม่ใช่ → ไม่ผ่าน",
    ],
    hint: "รับ score → บวก 10 → ตรวจ >= 80 (ดีเยี่ยม) → ตรวจ >= 50 (ผ่าน / ไม่ผ่าน)",
    slots: [
      { id: "s9-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s9-in", lockedBlockId: "b9-start", slotLabel: "เริ่มต้น" },
      { id: "s9-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s9-proc", slotLabel: "รับคะแนนสอบ" },
      { id: "s9-proc", expectedKind: "process", gridX: 0, gridZ: 2, nextSlotId: "s9-dec1", slotLabel: "บวกโบนัสจิตอาสา" },
      { id: "s9-dec1", expectedKind: "decision", gridX: 0, gridZ: 3, yesSlotId: "s9-out1", noSlotId: "s9-dec2", slotLabel: "ตรวจดีเยี่ยม (>=80)" },
      { id: "s9-out1", expectedKind: "output", gridX: -1.7, gridZ: 4.1, nextSlotId: "s9-end", slotLabel: "แสดงดีเยี่ยม" },
      { id: "s9-dec2", expectedKind: "decision", gridX: 1.2, gridZ: 4, yesSlotId: "s9-out2", noSlotId: "s9-out3", slotLabel: "ตรวจผ่าน (>=50)" },
      { id: "s9-out2", expectedKind: "output", gridX: 0.2, gridZ: 5, nextSlotId: "s9-end", slotLabel: "แสดงผ่าน" },
      { id: "s9-out3", expectedKind: "output", gridX: 2.0, gridZ: 5, nextSlotId: "s9-end", slotLabel: "แสดงไม่ผ่าน" },
      { id: "s9-end", expectedKind: "end", gridX: 0, gridZ: 6, lockedBlockId: "b9-end", slotLabel: "สิ้นสุด" },
    ],
    palette: [
      { id: "b9-start", nodeKind: "start", label: "เริ่มต้น", shortLabel: "Start", op: { kind: "start" } },
      { id: "b9-in", nodeKind: "input", label: "รับคะแนนสอบ (score)", shortLabel: "รับ score", op: { kind: "input", varName: "score" } },
      { id: "b9-add10", nodeKind: "process", label: "score = score + 10", shortLabel: "โบนัส +10", op: { kind: "add", varName: "score", amount: 10 } },
      { id: "b9-sub10", nodeKind: "process", label: "score = score - 10", shortLabel: "หัก -10", op: { kind: "sub", varName: "score", amount: 10 }, isDistractor: true },
      { id: "b9-dec80", nodeKind: "decision", label: "score >= 80 ?", shortLabel: "score >= 80", op: { kind: "compare", varName: "score", operator: ">=", threshold: 80 } },
      { id: "b9-dec50", nodeKind: "decision", label: "score >= 50 ?", shortLabel: "score >= 50", op: { kind: "compare", varName: "score", operator: ">=", threshold: 50 } },
      { id: "b9-out1", nodeKind: "output", label: "แสดง: ดีเยี่ยม (score)", shortLabel: "ดีเยี่ยม", op: { kind: "output", message: "ดีเยี่ยม", includeVar: "score" } },
      { id: "b9-out2", nodeKind: "output", label: "แสดง: ผ่าน (score)", shortLabel: "ผ่าน", op: { kind: "output", message: "ผ่าน", includeVar: "score" } },
      { id: "b9-out3", nodeKind: "output", label: "แสดง: ไม่ผ่าน (score)", shortLabel: "ไม่ผ่าน", op: { kind: "output", message: "ไม่ผ่าน", includeVar: "score" } },
      { id: "b9-end", nodeKind: "end", label: "สิ้นสุด", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s9-in": "b9-in",
      "s9-proc": "b9-add10",
      "s9-dec1": "b9-dec80",
      "s9-out1": "b9-out1",
      "s9-dec2": "b9-dec50",
      "s9-out2": "b9-out2",
      "s9-out3": "b9-out3",
    },
    testCases: [
      { id: "tc9-1", label: "คะแนนเดิม 72 (+10=82)", inputs: { score: 72 }, expectedOutput: "ดีเยี่ยม (82)" },
      { id: "tc9-2", label: "คะแนนเดิม 45 (+10=55)", inputs: { score: 45 }, expectedOutput: "ผ่าน (55)" },
      { id: "tc9-3", label: "คะแนนเดิม 30 (+10=40)", inputs: { score: 30 }, expectedOutput: "ไม่ผ่าน (40)" },
    ],
    theme: {
      skyHex: "#ccfbf1",
      platformHex: "#134e4a",
      gridHex: "#2dd4bf",
      accentHex: "#0d9488",
      glowHex: "#5eead4",
    },
  },

  // =========================================================================
  // ด่าน 10: ปราสาทนักออกแบบผังงาน — ระบบคัดกรองทุนการศึกษาจอมปราชญ์
  // =========================================================================
  {
    id: 10,
    title: "ระบบคัดกรองทุนการศึกษาจอมปราชญ์ 👑",
    difficulty: "ท้าทาย",
    conceptTag: "Grand Flowchart Mission",
    skillId: "logic-reasoning",
    scenario:
      "รับคะแนนสอบ (exam) และคะแนนโครงงาน (proj) รวมเป็น total จากนั้นคัดกรอง: total >= 85 → 'ทุนเต็มจำนวน' | total >= 65 → 'ทุนบางส่วน' | น้อยกว่านั้น → 'ไม่ผ่านเกณฑ์'",
    analysisPoints: [
      "ประมวลผลรวมคะแนน: total = exam + proj",
      "เงื่อนไข 1: total >= 85 → ทุนเต็มจำนวน",
      "เงื่อนไข 2: total >= 65 → ทุนบางส่วน | ไม่ใช่ → ไม่ผ่านเกณฑ์",
    ],
    hint: "ออกแบบครบทุกจุดเองตั้งแต่รับข้อมูล → รวมคะแนน → ตรวจ >= 85 → ตรวจ >= 65 → แสดงผลพร้อมคะแนนรวม",
    slots: [
      { id: "s10-start", expectedKind: "start", gridX: 0, gridZ: 0, nextSlotId: "s10-in", slotLabel: "จุดเริ่มต้น" },
      { id: "s10-in", expectedKind: "input", gridX: 0, gridZ: 1, nextSlotId: "s10-proc", slotLabel: "รับคะแนนสอบ+โครงงาน" },
      { id: "s10-proc", expectedKind: "process", gridX: 0, gridZ: 2, nextSlotId: "s10-dec1", slotLabel: "รวมคะแนน total" },
      { id: "s10-dec1", expectedKind: "decision", gridX: 0, gridZ: 3, yesSlotId: "s10-out1", noSlotId: "s10-dec2", slotLabel: "ตรวจทุนเต็ม (>=85)" },
      { id: "s10-out1", expectedKind: "output", gridX: -1.7, gridZ: 4.1, nextSlotId: "s10-end", slotLabel: "ทุนเต็มจำนวน" },
      { id: "s10-dec2", expectedKind: "decision", gridX: 1.2, gridZ: 4, yesSlotId: "s10-out2", noSlotId: "s10-out3", slotLabel: "ตรวจทุนบางส่วน (>=65)" },
      { id: "s10-out2", expectedKind: "output", gridX: 0.2, gridZ: 5, nextSlotId: "s10-end", slotLabel: "ทุนบางส่วน" },
      { id: "s10-out3", expectedKind: "output", gridX: 2.0, gridZ: 5, nextSlotId: "s10-end", slotLabel: "ไม่ผ่านเกณฑ์" },
      { id: "s10-end", expectedKind: "end", gridX: 0, gridZ: 6, slotLabel: "จุดสิ้นสุด" },
    ],
    palette: [
      { id: "b10-start", nodeKind: "start", label: "เริ่มต้น (Start)", shortLabel: "Start", op: { kind: "start" } },
      { id: "b10-in", nodeKind: "input", label: "รับค่า exam และ proj", shortLabel: "รับ exam, proj", op: { kind: "input", varName: "exam" } },
      { id: "b10-sum", nodeKind: "process", label: "total = exam + proj", shortLabel: "total = exam+proj", op: { kind: "sumVars", targetVar: "total", varA: "exam", varB: "proj" } },
      { id: "b10-dec85", nodeKind: "decision", label: "total >= 85 ?", shortLabel: "total >= 85", op: { kind: "compare", varName: "total", operator: ">=", threshold: 85 } },
      { id: "b10-dec65", nodeKind: "decision", label: "total >= 65 ?", shortLabel: "total >= 65", op: { kind: "compare", varName: "total", operator: ">=", threshold: 65 } },
      { id: "b10-dec50", nodeKind: "decision", label: "total >= 50 ?", shortLabel: "total >= 50", op: { kind: "compare", varName: "total", operator: ">=", threshold: 50 }, isDistractor: true },
      { id: "b10-out1", nodeKind: "output", label: "แสดง: ทุนเต็มจำนวน (total)", shortLabel: "ทุนเต็มจำนวน", op: { kind: "output", message: "ทุนเต็มจำนวน", includeVar: "total" } },
      { id: "b10-out2", nodeKind: "output", label: "แสดง: ทุนบางส่วน (total)", shortLabel: "ทุนบางส่วน", op: { kind: "output", message: "ทุนบางส่วน", includeVar: "total" } },
      { id: "b10-out3", nodeKind: "output", label: "แสดง: ไม่ผ่านเกณฑ์ (total)", shortLabel: "ไม่ผ่านเกณฑ์", op: { kind: "output", message: "ไม่ผ่านเกณฑ์", includeVar: "total" } },
      { id: "b10-end", nodeKind: "end", label: "สิ้นสุด (End)", shortLabel: "End", op: { kind: "end" } },
    ],
    starterPlacements: {},
    solutionPlacements: {
      "s10-start": "b10-start",
      "s10-in": "b10-in",
      "s10-proc": "b10-sum",
      "s10-dec1": "b10-dec85",
      "s10-out1": "b10-out1",
      "s10-dec2": "b10-dec65",
      "s10-out2": "b10-out2",
      "s10-out3": "b10-out3",
      "s10-end": "b10-end",
    },
    testCases: [
      { id: "tc10-1", label: "exam=45, proj=45", inputs: { exam: 45, proj: 45 }, expectedOutput: "ทุนเต็มจำนวน (90)" },
      { id: "tc10-2", label: "exam=35, proj=35", inputs: { exam: 35, proj: 35 }, expectedOutput: "ทุนบางส่วน (70)" },
      { id: "tc10-3", label: "exam=25, proj=25", inputs: { exam: 25, proj: 25 }, expectedOutput: "ไม่ผ่านเกณฑ์ (50)" },
    ],
    theme: {
      skyHex: "#eef2ff",
      platformHex: "#1e1b4b",
      gridHex: "#fbbf24",
      accentHex: "#4338ca",
      glowHex: "#fcd34d",
    },
  },
];
