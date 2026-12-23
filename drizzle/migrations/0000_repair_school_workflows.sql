ALTER TABLE public.exams
  ADD COLUMN IF NOT EXISTS max_ufm_alerts integer NOT NULL DEFAULT 2;
ALTER TABLE public.exams
  ADD CONSTRAINT exams_max_ufm_alerts_range CHECK (max_ufm_alerts BETWEEN 1 AND 10);

ALTER TABLE public.fee_rules
  ADD COLUMN IF NOT EXISTS reminder_day integer NOT NULL DEFAULT 28,
  ADD COLUMN IF NOT EXISTS reminders_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.fee_rules
  ADD CONSTRAINT fee_rules_reminder_day_range CHECK (reminder_day BETWEEN 1 AND 31);

ALTER TABLE public.custom_buttons
  ADD COLUMN IF NOT EXISTS admin_upi text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_exam boolean NOT NULL DEFAULT false;

ALTER TABLE public.custom_applications
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE public.custom_applications
  ADD CONSTRAINT custom_applications_status_valid CHECK (status IN ('pending', 'approved', 'rejected')),
  ADD CONSTRAINT custom_applications_payment_status_valid CHECK (payment_status IN ('pending', 'approved', 'rejected', 'not_required'));

ALTER TABLE public.complaints
  ADD COLUMN IF NOT EXISTS student_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS teacher_id uuid REFERENCES public.teachers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS ref_code text;
UPDATE public.complaints
  SET ref_code = 'SSVM-G' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  WHERE ref_code IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS complaints_ref_code_key ON public.complaints (ref_code) WHERE ref_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS complaints_student_created_idx ON public.complaints (student_id, created_at DESC) WHERE student_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS complaints_teacher_created_idx ON public.complaints (teacher_id, created_at DESC) WHERE teacher_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.driver_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id text NOT NULL,
  bus_number text NOT NULL,
  student_id uuid NOT NULL UNIQUE REFERENCES public.students(id) ON DELETE CASCADE,
  stop_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.driver_students TO service_role;
ALTER TABLE public.driver_students ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS driver_students_driver_bus_idx ON public.driver_students (driver_id, bus_number);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_role text NOT NULL CHECK (owner_role IN ('student', 'teacher')),
  owner_id uuid NOT NULL,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS push_subscriptions_owner_idx ON public.push_subscriptions (owner_role, owner_id);

CREATE TABLE IF NOT EXISTS public.custom_exam_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  button_id uuid NOT NULL REFERENCES public.custom_buttons(id) ON DELETE CASCADE,
  subject text NOT NULL,
  full_marks numeric NOT NULL CHECK (full_marks > 0 AND full_marks <= 10000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (button_id, subject)
);
GRANT ALL ON public.custom_exam_subjects TO service_role;
ALTER TABLE public.custom_exam_subjects ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS custom_exam_subjects_button_idx ON public.custom_exam_subjects (button_id);

CREATE TABLE IF NOT EXISTS public.custom_exam_marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.custom_applications(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.custom_exam_subjects(id) ON DELETE CASCADE,
  obtained numeric NOT NULL DEFAULT 0 CHECK (obtained >= 0 AND obtained <= 10000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (application_id, subject_id)
);
GRANT ALL ON public.custom_exam_marks TO service_role;
ALTER TABLE public.custom_exam_marks ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS custom_exam_marks_subject_idx ON public.custom_exam_marks (subject_id);

CREATE TABLE IF NOT EXISTS public.custom_exam_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  button_id uuid NOT NULL REFERENCES public.custom_buttons(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.custom_applications(id) ON DELETE CASCADE,
  attendance_status text NOT NULL DEFAULT 'present' CHECK (attendance_status IN ('present', 'absent')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (button_id, application_id)
);
GRANT ALL ON public.custom_exam_attendance TO service_role;
ALTER TABLE public.custom_exam_attendance ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS custom_exam_attendance_button_idx ON public.custom_exam_attendance (button_id);

CREATE TABLE IF NOT EXISTS public.weekly_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_name text NOT NULL,
  subject text NOT NULL,
  title text NOT NULL,
  week_label text NOT NULL,
  content_md text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.weekly_notes TO service_role;
ALTER TABLE public.weekly_notes ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS weekly_notes_class_status_idx ON public.weekly_notes (class_name, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.students(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES public.teachers(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  target_path text NOT NULL DEFAULT '/portal',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((student_id IS NOT NULL)::integer + (teacher_id IS NOT NULL)::integer = 1)
);
GRANT ALL ON public.user_notifications TO service_role;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS user_notifications_student_created_idx ON public.user_notifications (student_id, created_at DESC) WHERE student_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS user_notifications_teacher_created_idx ON public.user_notifications (teacher_id, created_at DESC) WHERE teacher_id IS NOT NULL;