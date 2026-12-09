-- Resume Builder: saved resume profiles, screening questions on jobs,
-- and "apply with your nHRMS profile" fields on job applications.

-- 1. Saved resumes (one user can keep several: main + tailored copies)
CREATE TABLE IF NOT EXISTS public.resume_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'My resume',
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resume_profiles_user ON public.resume_profiles(user_id, updated_at DESC);

ALTER TABLE public.resume_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own resumes"
  ON public.resume_profiles FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own resumes"
  ON public.resume_profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own resumes"
  ON public.resume_profiles FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own resumes"
  ON public.resume_profiles FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- 2. Questions the hiring team asks every applicant for a job
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS screening_questions TEXT[] NOT NULL DEFAULT '{}';

-- 3. Applications sent through the Resume Builder
ALTER TABLE public.job_applications
  ADD COLUMN IF NOT EXISTS applicant_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resume_profile_id UUID,
  ADD COLUMN IF NOT EXISTS profile_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS answers JSONB,
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website';

-- One profile application per person per job
CREATE UNIQUE INDEX IF NOT EXISTS uq_job_applications_job_applicant
  ON public.job_applications(job_id, applicant_user_id)
  WHERE applicant_user_id IS NOT NULL;

CREATE POLICY "Signed-in users can apply with their profile"
  ON public.job_applications FOR INSERT TO authenticated
  WITH CHECK (applicant_user_id = auth.uid() AND source = 'resume_builder');

CREATE POLICY "Applicants can view their own applications"
  ON public.job_applications FOR SELECT TO authenticated
  USING (applicant_user_id = auth.uid());

-- 4. Job matching reads open nHRMS roles. Add a public read policy only if
--    the jobs table has none yet (it may already exist from earlier setup).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'jobs' AND cmd IN ('SELECT', 'ALL')
  ) THEN
    CREATE POLICY "Anyone can view active jobs"
      ON public.jobs FOR SELECT
      USING (is_active = true);
  END IF;
END $$;
