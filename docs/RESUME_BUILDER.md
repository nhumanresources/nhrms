# Resume Builder

A free resume builder at `/resume-builder`, with job matching, tailoring and
"apply with your nHRMS profile". Recruiters review applications at `/recruiter`.

## What works with no setup

Anyone can open `/resume-builder` without an account and:

- edit a resume with a live A4 preview (5 templates, accent colours, hide or reorder sections)
- import a PDF, Word (.docx), text, LaTeX or JSON resume (read in the browser)
- run the resume check (score out of 100, with specific fixes, plus optional comparison with a job description)
- download PDF (browser print), Word, plain text, LaTeX or a JSON backup
- keep several resumes; everything is saved in the browser

## Setup steps (one time)

1. **Database:** apply `supabase/migrations/20261209090000_resume_builder.sql`. It adds
   `resume_profiles`, `jobs.screening_questions`, and the applicant columns on
   `job_applications`, with row-level security so people only see their own data.
2. **Functions:** deploy `resume-jobs` (public job feed) and `resume-ai` (AI import and tailoring).
3. **AI key:** set the `ANTHROPIC_API_KEY` secret for Supabase functions. Without it, import and
   tailoring still work using the on-device reader, which is less accurate.
   AI features are only offered to signed-in users, so anonymous visitors cannot spend credits.
4. **Recruiters:** give hiring staff the `admin` role in `user_roles`. They use `/recruiter` to set
   the questions every applicant answers and to review applications side by side.

## Where things live

| Area | Files |
| --- | --- |
| Data model, checker, parser, matching, tailoring, exports | `src/lib/resume/` |
| Unit tests (`npm test`) | `src/lib/resume/__tests__/` |
| Editor, templates, preview, import, toolbar | `src/components/resume/` |
| Pages (builder, jobs, apply, my applications, recruiter) | `src/pages/resume/` |
| Supabase functions | `supabase/functions/resume-ai/`, `supabase/functions/resume-jobs/` |

## Notes

- Job matching runs in the browser: the resume is never sent to job boards.
- Tailoring makes a separate copy. The AI may only rephrase and reorder existing lines;
  responses that add or remove bullet points are discarded.
- Signing in with Google or GitHub is not set up; it needs those providers enabled in Supabase Auth.
