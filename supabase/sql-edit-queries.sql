-- =============================================================================
-- CS Student Hub — Teacher / Admin SQL Edit Toolkit (Supabase SQL Editor)
-- เลือกเฉพาะคำสั่งที่ต้องการใช้งาน (ไฮไลต์แล้วกด Run Selected)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. ดูภาพรวมข้อมูลนักเรียน / Rank รวมทั้งหมด / Rank เฉพาะชั้น / สรุปรายห้อง
-- -----------------------------------------------------------------------------
SELECT * FROM public.v_student_overview;

-- อันดับ Rank รวมนักเรียนทั้งหมดในระบบ
SELECT * FROM public.v_student_leaderboard LIMIT 50;

-- อันดับ Rank เฉพาะชั้น (เปลี่ยน 'm1' เป็น 'm2', 'm3', 'p4', 'p5', 'p6' ได้)
SELECT * FROM public.v_classroom_leaderboard
WHERE class_id = 'm1'
ORDER BY class_rank ASC;

-- ตารางเปรียบเทียบอันดับและคะแนนเฉลี่ยแต่ละชั้นเรียน
SELECT * FROM public.v_classroom_rank_summary;

SELECT
  s.full_name,
  a.achievement_id,
  a.title,
  a.xp_bonus,
  a.coin_bonus,
  a.unlocked_at
FROM public.student_achievements a
JOIN public.students s ON s.id = a.student_id
ORDER BY a.unlocked_at DESC;

SELECT
  s.full_name,
  r.reward_title,
  r.cost_coins,
  r.redeemed_at
FROM public.student_rewards r
JOIN public.students s ON s.id = r.student_id
ORDER BY r.redeemed_at DESC;

-- -----------------------------------------------------------------------------
-- 2. เพิ่มรายชื่อนักเรียนใหม่ (เช่น เพิ่มนักเรียนห้อง ม.2 หรือ ป.6)
-- -----------------------------------------------------------------------------
INSERT INTO public.students (
  id,
  student_number,
  prefix,
  first_name,
  last_name,
  full_name,
  class_id,
  class_name,
  short_class,
  is_custom_registered
)
VALUES
  ('m2-1', 1, 'เด็กชาย', 'กิตติภพ', 'ใจดี', 'เด็กชาย กิตติภพ ใจดี', 'm2', 'ชั้นมัธยมศึกษาปีที่ 2', 'ม.2', false),
  ('m2-2', 2, 'เด็กหญิง', 'ณัฐิดา', 'เรียนเก่ง', 'เด็กหญิง ณัฐิดา เรียนเก่ง', 'm2', 'ชั้นมัธยมศึกษาปีที่ 2', 'ม.2', false)
ON CONFLICT (id) DO UPDATE SET
  student_number = EXCLUDED.student_number,
  prefix = EXCLUDED.prefix,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  full_name = EXCLUDED.full_name,
  class_id = EXCLUDED.class_id,
  class_name = EXCLUDED.class_name,
  short_class = EXCLUDED.short_class;

-- -----------------------------------------------------------------------------
-- 3. แก้ไขชื่อ-นามสกุล เลขที่ หรือระดับชั้นของนักเรียน (อัปเดตแล้วหน้าเว็บเปลี่ยนทันที)
-- -----------------------------------------------------------------------------
UPDATE public.students
SET
  prefix = 'เด็กชาย',
  first_name = 'กัณณวัชรน์',
  last_name = 'ฤทธิ์แผ่ว',
  full_name = 'เด็กชาย กัณณวัชรน์ ฤทธิ์แผ่ว',
  student_number = 1
WHERE id = 'm1-1';

-- แก้ไขชื่อเล่น หรือฉายาในโปรไฟล์
UPDATE public.student_profiles
SET
  nickname = 'กัณณ์',
  title_badge = 'นักเรียนฝึกหัด CS Hub'
WHERE student_id = 'm1-1';

-- -----------------------------------------------------------------------------
-- 4. รีเซ็ตรหัส 2 ชั้น 4 หลัก (กรณีนักเรียนลืมรหัส — รอบถัดไปเว็บจะให้ตั้งรหัสใหม่)
-- -----------------------------------------------------------------------------
UPDATE public.student_profiles
SET
  pin_hash = NULL,
  pin_updated_at = NULL
WHERE student_id = 'm1-1';

-- -----------------------------------------------------------------------------
-- 5. มอบคะแนน / XP / เหรียญทอง / เหรียญเกียรติยศ ให้นักเรียนเป็นพิเศษ
-- -----------------------------------------------------------------------------
UPDATE public.student_profiles
SET
  xp = xp + 100,
  total_score = total_score + 200,
  coins = coins + 50,
  medals_gold = medals_gold + 1
WHERE student_id = 'm1-1';

-- -----------------------------------------------------------------------------
-- 6. ลบตารางเกมเก่าออก (ถ้าเคยสร้างไว้ก่อนหน้า) หรือลบนักเรียนทดสอบ
-- -----------------------------------------------------------------------------
-- DROP TABLE IF EXISTS public.student_game_progress, public.student_favorites, public.play_history CASCADE;

DELETE FROM public.students
WHERE id = 'custom-test-id';

-- -----------------------------------------------------------------------------
-- 7. ตรวจสอบและวิเคราะห์ผลการเรียนรู้ (Learning Analytics)
-- -----------------------------------------------------------------------------
-- สรุปผลการวิเคราะห์รายบุคคล (จำนวนครั้งที่เล่น, คะแนน, เวลา, ไม่ผ่าน, อัตราผ่าน, จุดแข็ง/จุดพัฒนา)
SELECT * FROM public.v_learning_analytics_overview;

-- สรุป Learning Analytics แยกรายห้องเรียน
SELECT * FROM public.v_classroom_learning_analytics;

-- สรุปทักษะที่ทำได้ดี vs ทักษะที่ต้องพัฒนาในภาพรวมแต่ละด้าน
SELECT * FROM public.v_skill_performance_summary;

-- ดูประวัติการเล่นรายครั้งของนักเรียน 1 คน (เปลี่ยน 'm1-1' เป็นรหัสนักเรียนอื่นได้)
SELECT
  played_at,
  activity_title,
  stage_code,
  skill_id,
  score,
  max_score,
  duration_seconds,
  passed,
  attempt_number
FROM public.learning_sessions
WHERE student_id = 'm1-1'
ORDER BY played_at DESC;

-- ตัวอย่างการบันทึก session ทดสอบผ่าน SQL (แนะนำให้บันทึกผ่าน POST /api/analytics/sessions เพื่อให้คำนวณสรุปอัตโนมัติ)
-- INSERT INTO public.learning_sessions (
--   student_id, activity_id, activity_title, stage_code, skill_id,
--   score, max_score, duration_seconds, passed, attempt_number, mistakes_count
-- )
-- VALUES (
--   'm1-1', 'logic-quest', 'ภารกิจตรรกะด่าน 1', 'stage-1', 'logic-reasoning',
--   90, 100, 125, true, 1, 0
-- );
