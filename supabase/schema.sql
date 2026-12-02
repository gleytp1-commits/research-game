-- =============================================================================
-- CS Student Hub — Clean 5-Table Supabase Schema, Views, RLS & Seeds
-- Run this entire script in Supabase Dashboard -> SQL Editor
-- 100% Idempotent (Safe to re-run at any time)
-- =============================================================================

-- 1. Classrooms / Grade Levels
CREATE TABLE IF NOT EXISTS public.classrooms (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_name text NOT NULL,
  level_group text NOT NULL CHECK (level_group IN ('ประถมศึกษา', 'มัธยมศึกษา')),
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Students Roster (M.1 seeded list + self-registered + teacher-added students)
CREATE TABLE IF NOT EXISTS public.students (
  id text PRIMARY KEY,
  student_number integer NOT NULL,
  prefix text NOT NULL CHECK (prefix IN ('เด็กชาย', 'เด็กหญิง', 'นาย', 'นางสาว')),
  first_name text NOT NULL,
  last_name text NOT NULL,
  full_name text NOT NULL,
  class_id text NOT NULL,
  class_name text NOT NULL,
  short_class text NOT NULL,
  is_custom_registered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 3. Student Profiles, Security PIN, Level/XP, Score, Coins & Medals
CREATE TABLE IF NOT EXISTS public.student_profiles (
  student_id text PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  nickname text NOT NULL,
  avatar_icon text NOT NULL DEFAULT 'sparkles',
  avatar_theme text NOT NULL DEFAULT 'indigo',
  title_badge text NOT NULL DEFAULT 'นักเรียนฝึกหัด CS Hub',
  level integer NOT NULL DEFAULT 1,
  rank_title text NOT NULL DEFAULT 'นักเรียนฝึกหัด',
  xp integer NOT NULL DEFAULT 25,
  total_score integer NOT NULL DEFAULT 0,
  coins integer NOT NULL DEFAULT 15,
  medals_gold integer NOT NULL DEFAULT 0,
  medals_silver integer NOT NULL DEFAULT 0,
  medals_bronze integer NOT NULL DEFAULT 0,
  unlocked_achievement_ids text[] NOT NULL DEFAULT ARRAY['first-login']::text[],
  redeemed_reward_ids text[] NOT NULL DEFAULT '{}'::text[],
  equipped_gold_frame boolean NOT NULL DEFAULT false,
  pin_hash text,
  pin_updated_at timestamptz,
  last_login_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS level integer NOT NULL DEFAULT 1;
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS rank_title text NOT NULL DEFAULT 'นักเรียนฝึกหัด';
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS pin_hash text;
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS pin_updated_at timestamptz;
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

-- 4. Unlocked Achievements / Badges Audit Log
CREATE TABLE IF NOT EXISTS public.student_achievements (
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  title text NOT NULL,
  xp_bonus integer NOT NULL DEFAULT 0,
  coin_bonus integer NOT NULL DEFAULT 0,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, achievement_id)
);

-- 5. Coin Reward Shop Redemptions Log
CREATE TABLE IF NOT EXISTS public.student_rewards (
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  reward_id text NOT NULL,
  reward_title text NOT NULL,
  cost_coins integer NOT NULL DEFAULT 0,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, reward_id)
);

-- =============================================================================
-- Indexes
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_students_class_id
  ON public.students (class_id, student_number);

CREATE INDEX IF NOT EXISTS idx_student_profiles_score_xp
  ON public.student_profiles (total_score DESC, xp DESC);

CREATE INDEX IF NOT EXISTS idx_student_achievements_student
  ON public.student_achievements (student_id, unlocked_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_rewards_student
  ON public.student_rewards (student_id, redeemed_at DESC);

-- =============================================================================
-- Automatic updated_at Triggers
-- =============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- Summary Views for Teacher Inspection
-- =============================================================================
CREATE OR REPLACE VIEW public.v_student_overview
WITH (security_invoker = true)
AS
SELECT
  s.id AS student_id,
  s.student_number,
  s.prefix,
  s.first_name,
  s.last_name,
  s.full_name,
  s.class_id,
  s.class_name,
  s.short_class,
  s.is_custom_registered,
  p.nickname,
  p.avatar_icon,
  p.avatar_theme,
  p.title_badge,
  COALESCE(p.level, 1) AS level,
  COALESCE(p.rank_title, 'นักเรียนฝึกหัด') AS rank_title,
  COALESCE(p.xp, 0) AS xp,
  COALESCE(p.total_score, 0) AS total_score,
  COALESCE(p.coins, 0) AS coins,
  COALESCE(p.medals_gold, 0) AS medals_gold,
  COALESCE(p.medals_silver, 0) AS medals_silver,
  COALESCE(p.medals_bronze, 0) AS medals_bronze,
  (p.pin_hash IS NOT NULL) AS has_pin,
  COALESCE(array_length(p.unlocked_achievement_ids, 1), 0) AS achievements_count,
  p.last_login_at,
  p.updated_at
FROM public.students s
LEFT JOIN public.student_profiles p ON p.student_id = s.id
ORDER BY s.class_id, s.student_number;

DROP VIEW IF EXISTS public.v_classroom_rank_summary;
DROP VIEW IF EXISTS public.v_classroom_leaderboard;
DROP VIEW IF EXISTS public.v_student_leaderboard;

CREATE OR REPLACE VIEW public.v_student_leaderboard
WITH (security_invoker = true)
AS
SELECT
  ROW_NUMBER() OVER (
    ORDER BY
      COALESCE(p.total_score, 0) DESC,
      COALESCE(p.xp, 0) DESC,
      COALESCE(p.coins, 0) DESC,
      (p.student_id IS NOT NULL) DESC,
      s.class_id ASC,
      s.student_number ASC
  ) AS overall_rank,
  ROW_NUMBER() OVER (
    PARTITION BY s.class_id
    ORDER BY
      COALESCE(p.total_score, 0) DESC,
      COALESCE(p.xp, 0) DESC,
      COALESCE(p.coins, 0) DESC,
      (p.student_id IS NOT NULL) DESC,
      s.student_number ASC
  ) AS class_rank,
  s.id AS student_id,
  s.full_name,
  s.class_id,
  s.class_name,
  s.short_class,
  s.student_number,
  COALESCE(p.nickname, s.first_name) AS nickname,
  COALESCE(p.level, 1) AS level,
  COALESCE(p.rank_title, 'นักเรียนฝึกหัด') AS rank_title,
  COALESCE(p.xp, 0) AS xp,
  COALESCE(p.total_score, 0) AS total_score,
  COALESCE(p.coins, 0) AS coins,
  (
    COALESCE(p.medals_gold, 0) +
    COALESCE(p.medals_silver, 0) +
    COALESCE(p.medals_bronze, 0)
  ) AS total_medals,
  COALESCE(p.medals_gold, 0) AS medals_gold,
  COALESCE(p.medals_silver, 0) AS medals_silver,
  COALESCE(p.medals_bronze, 0) AS medals_bronze,
  COALESCE(array_length(p.unlocked_achievement_ids, 1), 0) AS achievements_count,
  (p.student_id IS NOT NULL) AS has_profile
FROM public.students s
LEFT JOIN public.student_profiles p ON p.student_id = s.id
ORDER BY overall_rank ASC;

CREATE OR REPLACE VIEW public.v_classroom_leaderboard
WITH (security_invoker = true)
AS
SELECT
  c.display_order,
  c.level_group,
  l.class_id,
  l.class_name,
  l.short_class,
  l.class_rank,
  l.overall_rank,
  l.student_id,
  l.full_name,
  l.nickname,
  l.student_number,
  l.level,
  l.rank_title,
  l.xp,
  l.total_score,
  l.coins,
  l.total_medals,
  l.achievements_count,
  l.has_profile
FROM public.v_student_leaderboard l
INNER JOIN public.classrooms c ON c.id = l.class_id
ORDER BY c.display_order ASC, l.class_rank ASC;

CREATE OR REPLACE VIEW public.v_classroom_rank_summary
WITH (security_invoker = true)
AS
SELECT
  c.id AS class_id,
  c.name AS class_name,
  c.short_name,
  c.level_group,
  c.display_order,
  COUNT(l.student_id)::integer AS student_count,
  COUNT(*) FILTER (WHERE l.has_profile)::integer AS active_student_count,
  COALESCE(SUM(l.total_score), 0)::integer AS total_score,
  COALESCE(ROUND(AVG(l.total_score))::integer, 0) AS average_score,
  COALESCE(SUM(l.xp), 0)::integer AS total_xp,
  MAX(l.full_name) FILTER (WHERE l.class_rank = 1) AS top_student_name,
  COALESCE(MAX(l.total_score) FILTER (WHERE l.class_rank = 1), 0)::integer AS top_student_score
FROM public.classrooms c
LEFT JOIN public.v_student_leaderboard l ON l.class_id = c.id
GROUP BY c.id, c.name, c.short_name, c.level_group, c.display_order
ORDER BY total_score DESC, c.display_order ASC;

-- =============================================================================
-- Schema & Table Privileges + RLS Policies
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.classrooms,
  public.students,
  public.student_profiles,
  public.student_achievements,
  public.student_rewards
TO anon, authenticated;

GRANT SELECT ON TABLE
  public.v_student_overview,
  public.v_student_leaderboard,
  public.v_classroom_leaderboard,
  public.v_classroom_rank_summary
TO anon, authenticated;

ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow classroom read write classrooms" ON public.classrooms;
CREATE POLICY "Allow classroom read write classrooms"
  ON public.classrooms FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write students" ON public.students;
CREATE POLICY "Allow classroom read write students"
  ON public.students FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write student_profiles" ON public.student_profiles;
CREATE POLICY "Allow classroom read write student_profiles"
  ON public.student_profiles FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write student_achievements" ON public.student_achievements;
CREATE POLICY "Allow classroom read write student_achievements"
  ON public.student_achievements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write student_rewards" ON public.student_rewards;
CREATE POLICY "Allow classroom read write student_rewards"
  ON public.student_rewards FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- =============================================================================
-- Initial Seeds: Classrooms & 13 Exact M.1 Students
-- =============================================================================
INSERT INTO public.classrooms (id, name, short_name, level_group, display_order)
VALUES
  ('m1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', 'มัธยมศึกษา', 1),
  ('m2', 'ชั้นมัธยมศึกษาปีที่ 2', 'ม.2', 'มัธยมศึกษา', 2),
  ('m3', 'ชั้นมัธยมศึกษาปีที่ 3', 'ม.3', 'มัธยมศึกษา', 3),
  ('p4', 'ชั้นประถมศึกษาปีที่ 4', 'ป.4', 'ประถมศึกษา', 4),
  ('p5', 'ชั้นประถมศึกษาปีที่ 5', 'ป.5', 'ประถมศึกษา', 5),
  ('p6', 'ชั้นประถมศึกษาปีที่ 6', 'ป.6', 'ประถมศึกษา', 6)
ON CONFLICT (id) DO NOTHING;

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
  ('m1-1', 1, 'เด็กชาย', 'กัณณวัชรน์', 'ฤทธิ์แผ่ว', 'เด็กชาย กัณณวัชรน์ ฤทธิ์แผ่ว', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-2', 2, 'เด็กชาย', 'จีรศักดิ์', 'มูลวัน', 'เด็กชาย จีรศักดิ์ มูลวัน', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-3', 3, 'เด็กชาย', 'ภัทรพล', 'พันธ์จรุง', 'เด็กชาย ภัทรพล พันธ์จรุง', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-4', 4, 'เด็กชาย', 'วายุ', 'ภูน้ำเสียง', 'เด็กชาย วายุ ภูน้ำเสียง', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-5', 5, 'เด็กชาย', 'ทักษกร', 'รักการ', 'เด็กชาย ทักษกร รักการ', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-6', 6, 'เด็กชาย', 'แจคพอต', 'มีอุดร', 'เด็กชาย แจคพอต มีอุดร', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-7', 7, 'เด็กชาย', 'ธนกร', 'แน่นอุดร', 'เด็กชาย ธนกร แน่นอุดร', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-8', 8, 'เด็กชาย', 'ศตวรรษศ์', 'ศรีอุไล', 'เด็กชาย ศตวรรษศ์ ศรีอุไล', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-9', 9, 'เด็กชาย', 'ศักดินนท์', 'มุดนาเวท', 'เด็กชาย ศักดินนท์ มุดนาเวท', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-10', 10, 'เด็กชาย', 'วุฒิชัย', 'การมลเรือง', 'เด็กชาย วุฒิชัย การมลเรือง', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-11', 11, 'เด็กหญิง', 'ปิญชาน์', 'จุฬาฤทธิ์', 'เด็กหญิง ปิญชาน์ จุฬาฤทธิ์', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-12', 12, 'เด็กหญิง', 'ศิรดา', 'สังสุวรรณ', 'เด็กหญิง ศิรดา สังสุวรรณ', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false),
  ('m1-13', 13, 'เด็กหญิง', 'มณิฐชญาณ์', 'คำหงษา', 'เด็กหญิง มณิฐชญาณ์ คำหงษา', 'm1', 'ชั้นมัธยมศึกษาปีที่ 1', 'ม.1', false)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- Learning Analytics System (Tables, Indexes, Triggers, Views, RLS & Seeds)
-- =============================================================================

-- 6. Learning Skills Catalog
CREATE TABLE IF NOT EXISTS public.learning_skills (
  id text PRIMARY KEY,
  name_th text NOT NULL,
  name_en text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  target_pass_rate integer NOT NULL DEFAULT 70,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Granular Play / Learning Sessions Log
CREATE TABLE IF NOT EXISTS public.learning_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  activity_id text NOT NULL,
  activity_title text NOT NULL,
  stage_code text NOT NULL DEFAULT 'stage-1',
  skill_id text NOT NULL REFERENCES public.learning_skills(id) ON DELETE RESTRICT,
  score integer NOT NULL CHECK (score >= 0),
  max_score integer NOT NULL CHECK (max_score > 0),
  duration_seconds integer NOT NULL CHECK (duration_seconds >= 0),
  passed boolean NOT NULL,
  attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  mistakes_count integer NOT NULL DEFAULT 0 CHECK (mistakes_count >= 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  played_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Aggregated Per-Student Learning Analytics Summary
CREATE TABLE IF NOT EXISTS public.student_learning_analytics (
  student_id text PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  total_plays integer NOT NULL DEFAULT 0,
  total_score_earned integer NOT NULL DEFAULT 0,
  average_score numeric(8,2) NOT NULL DEFAULT 0,
  best_score integer NOT NULL DEFAULT 0,
  total_duration_seconds integer NOT NULL DEFAULT 0,
  average_duration_seconds numeric(8,2) NOT NULL DEFAULT 0,
  passed_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  pass_rate numeric(5,2) NOT NULL DEFAULT 0,
  strong_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  weak_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  skill_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_played_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Per-Student Per-Skill Mastery Metrics
CREATE TABLE IF NOT EXISTS public.student_skill_metrics (
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  skill_id text NOT NULL REFERENCES public.learning_skills(id) ON DELETE CASCADE,
  total_plays integer NOT NULL DEFAULT 0,
  passed_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  pass_rate numeric(5,2) NOT NULL DEFAULT 0,
  total_score integer NOT NULL DEFAULT 0,
  average_score_pct numeric(5,2) NOT NULL DEFAULT 0,
  total_duration_seconds integer NOT NULL DEFAULT 0,
  mastery_score numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL CHECK (status IN ('strong', 'developing', 'needs_improvement')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, skill_id)
);

-- Learning Analytics Indexes
CREATE INDEX IF NOT EXISTS idx_learning_sessions_student_played
  ON public.learning_sessions (student_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_sessions_skill_passed
  ON public.learning_sessions (student_id, skill_id, passed);

CREATE INDEX IF NOT EXISTS idx_learning_sessions_activity_stage
  ON public.learning_sessions (student_id, activity_id, stage_code);

CREATE INDEX IF NOT EXISTS idx_student_learning_analytics_pass
  ON public.student_learning_analytics (pass_rate DESC, total_score_earned DESC);

CREATE INDEX IF NOT EXISTS idx_student_skill_metrics_mastery
  ON public.student_skill_metrics (skill_id, mastery_score DESC);

-- Learning Analytics updated_at Triggers
DROP TRIGGER IF EXISTS trg_student_learning_analytics_updated_at ON public.student_learning_analytics;
CREATE TRIGGER trg_student_learning_analytics_updated_at
  BEFORE UPDATE ON public.student_learning_analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_skill_metrics_updated_at ON public.student_skill_metrics;
CREATE TRIGGER trg_student_skill_metrics_updated_at
  BEFORE UPDATE ON public.student_skill_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Learning Analytics Views
DROP VIEW IF EXISTS public.v_classroom_learning_analytics;
DROP VIEW IF EXISTS public.v_skill_performance_summary;
DROP VIEW IF EXISTS public.v_learning_analytics_overview;

CREATE OR REPLACE VIEW public.v_learning_analytics_overview
WITH (security_invoker = true)
AS
SELECT
  s.id AS student_id,
  s.student_number,
  s.full_name,
  s.class_id,
  s.class_name,
  s.short_class,
  COALESCE(a.total_plays, 0) AS total_plays,
  COALESCE(a.total_score_earned, 0) AS total_score_earned,
  COALESCE(a.average_score, 0) AS average_score,
  COALESCE(a.best_score, 0) AS best_score,
  COALESCE(a.total_duration_seconds, 0) AS total_duration_seconds,
  COALESCE(a.average_duration_seconds, 0) AS average_duration_seconds,
  COALESCE(a.passed_count, 0) AS passed_count,
  COALESCE(a.failed_count, 0) AS failed_count,
  COALESCE(a.pass_rate, 0) AS pass_rate,
  COALESCE(a.strong_skills, '[]'::jsonb) AS strong_skills,
  COALESCE(a.weak_skills, '[]'::jsonb) AS weak_skills,
  a.last_played_at,
  a.updated_at
FROM public.students s
LEFT JOIN public.student_learning_analytics a ON a.student_id = s.id
ORDER BY COALESCE(a.total_plays, 0) DESC, COALESCE(a.pass_rate, 0) DESC, s.class_id, s.student_number;

CREATE OR REPLACE VIEW public.v_classroom_learning_analytics
WITH (security_invoker = true)
AS
SELECT
  c.id AS class_id,
  c.name AS class_name,
  c.short_name,
  c.display_order,
  COUNT(v.student_id)::integer AS total_students,
  COUNT(*) FILTER (WHERE v.total_plays > 0)::integer AS active_students,
  COALESCE(SUM(v.total_plays), 0)::integer AS total_plays,
  COALESCE(SUM(v.passed_count), 0)::integer AS passed_count,
  COALESCE(SUM(v.failed_count), 0)::integer AS failed_count,
  CASE
    WHEN COALESCE(SUM(v.total_plays), 0) > 0
      THEN ROUND((SUM(v.passed_count)::numeric / SUM(v.total_plays)::numeric) * 100, 2)
    ELSE 0
  END AS pass_rate,
  COALESCE(SUM(v.total_score_earned), 0)::integer AS total_score_earned,
  COALESCE(SUM(v.total_duration_seconds), 0)::integer AS total_duration_seconds
FROM public.classrooms c
LEFT JOIN public.v_learning_analytics_overview v ON v.class_id = c.id
GROUP BY c.id, c.name, c.short_name, c.display_order
ORDER BY c.display_order ASC;

CREATE OR REPLACE VIEW public.v_skill_performance_summary
WITH (security_invoker = true)
AS
SELECT
  sk.id AS skill_id,
  sk.name_th,
  sk.name_en,
  sk.category,
  sk.display_order,
  COUNT(DISTINCT m.student_id)::integer AS students_assessed,
  COALESCE(SUM(m.total_plays), 0)::integer AS total_plays,
  COALESCE(SUM(m.passed_count), 0)::integer AS passed_count,
  COALESCE(SUM(m.failed_count), 0)::integer AS failed_count,
  CASE
    WHEN COALESCE(SUM(m.total_plays), 0) > 0
      THEN ROUND((SUM(m.passed_count)::numeric / SUM(m.total_plays)::numeric) * 100, 2)
    ELSE 0
  END AS pass_rate,
  COALESCE(ROUND(AVG(m.mastery_score), 2), 0) AS average_mastery_score,
  COUNT(*) FILTER (WHERE m.status = 'strong')::integer AS strong_students_count,
  COUNT(*) FILTER (WHERE m.status = 'needs_improvement')::integer AS weak_students_count
FROM public.learning_skills sk
LEFT JOIN public.student_skill_metrics m ON m.skill_id = sk.id
GROUP BY sk.id, sk.name_th, sk.name_en, sk.category, sk.display_order
ORDER BY sk.display_order ASC;

-- Privileges & RLS for Learning Analytics Tables & Views
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.learning_skills,
  public.learning_sessions,
  public.student_learning_analytics,
  public.student_skill_metrics
TO anon, authenticated;

GRANT SELECT ON TABLE
  public.v_learning_analytics_overview,
  public.v_classroom_learning_analytics,
  public.v_skill_performance_summary
TO anon, authenticated;

ALTER TABLE public.learning_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_learning_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skill_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow classroom read write learning_skills" ON public.learning_skills;
CREATE POLICY "Allow classroom read write learning_skills"
  ON public.learning_skills FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write learning_sessions" ON public.learning_sessions;
CREATE POLICY "Allow classroom read write learning_sessions"
  ON public.learning_sessions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write student_learning_analytics" ON public.student_learning_analytics;
CREATE POLICY "Allow classroom read write student_learning_analytics"
  ON public.student_learning_analytics FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow classroom read write student_skill_metrics" ON public.student_skill_metrics;
CREATE POLICY "Allow classroom read write student_skill_metrics"
  ON public.student_skill_metrics FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Seed 8 Standard CS / Computational Thinking Skills
INSERT INTO public.learning_skills (
  id,
  name_th,
  name_en,
  category,
  description,
  target_pass_rate,
  display_order
)
VALUES
  ('decomposition', 'การแยกส่วนประกอบของปัญหา', 'Decomposition', 'แนวคิดเชิงคำนวณ', 'การแบ่งปัญหาใหญ่หรือซับซ้อนออกเป็นปัญหาย่อยที่จัดการได้ง่าย', 70, 1),
  ('pattern-recognition', 'การจดจำรูปแบบ', 'Pattern Recognition', 'แนวคิดเชิงคำนวณ', 'การสังเกตความเหมือน ความแตกต่าง และรูปแบบซ้ำของข้อมูลหรือปัญหา', 70, 2),
  ('abstraction', 'การคิดเชิงนามธรรม', 'Abstraction', 'แนวคิดเชิงคำนวณ', 'การคัดกรองรายละเอียดที่จำเป็นและตัดสิ่งที่ไม่สำคัญออก', 70, 3),
  ('algorithm-design', 'การออกแบบอัลกอริทึม', 'Algorithm Design', 'การเขียนผังงานและขั้นตอนวิธี', 'การวางลำดับขั้นตอน เงื่อนไข และการวนซ้ำอย่างเป็นระบบ', 70, 4),
  ('logic-reasoning', 'การใช้เหตุผลเชิงตรรกะ', 'Logical Reasoning', 'ตรรกะและการแก้ปัญหา', 'การวิเคราะห์เงื่อนไข จริง/เท็จ และคาดการณ์ผลลัพธ์อย่างมีเหตุผล', 70, 5),
  ('debugging', 'การตรวจสอบและแก้ไขข้อผิดพลาด', 'Debugging', 'การแก้ปัญหาทางโค้ด', 'การหาสาเหตุของข้อผิดพลาดในขั้นตอนวิธีหรือคำสั่งและปรับปรุงให้ถูกต้อง', 70, 6),
  ('data-analysis', 'การวิเคราะห์และประมวลผลข้อมูล', 'Data Analysis', 'ข้อมูลและสารสนเทศ', 'การจัดระเบียบ ตีความ และสรุปผลข้อมูลอย่างมีประสิทธิภาพ', 70, 7),
  ('digital-safety', 'ความปลอดภัยและพลเมืองดิจิทัล', 'Digital Citizenship & Safety', 'พลเมืองดิจิทัล', 'การรู้เท่าทันภัยออนไลน์ รักษาความเป็นส่วนตัว และใช้งานดิจิทัลอย่างปลอดภัย', 75, 8)
ON CONFLICT (id) DO NOTHING;


-- =============================================================================
-- FLOWCHART ADVENTURE: Game Sessions & Mission Results Tables
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.game_sessions (
  id text PRIMARY KEY,
  student_id text NOT NULL,
  lesson_id text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  total_score integer NOT NULL DEFAULT 0,
  completion_status text NOT NULL DEFAULT 'completed'
);

CREATE TABLE IF NOT EXISTS public.mission_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  mission_id text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  correct_count integer NOT NULL DEFAULT 0,
  incorrect_count integer NOT NULL DEFAULT 0,
  attempts integer NOT NULL DEFAULT 1,
  completion_time integer NOT NULL DEFAULT 0,
  hints_used integer NOT NULL DEFAULT 0
);
