# Resume Builder (source)

This folder is the source for the free Resume Builder served at **https://nhrms.com/resume-builder/**.
The rest of nhrms.com is a pre-built static site, so the builder is its own small React app,
built into the `/resume-builder` folder at the repo root. Both are served as plain files.

## Pages

| URL | What it is |
| --- | --- |
| `/resume-builder/` | Editor with live A4 preview, resume checker, 5 templates, downloads (PDF, Word, LaTeX, text, backup), import from PDF/Word/text |
| `/resume-builder/jobs/` | Live nHRMS openings from jobs.nhrms.com (Zoho Recruit) and remote job-board roles, ranked against the resume; tailored copies. nHRMS openings are applied to on jobs.nhrms.com |
| `/resume-builder/apply/?job=<id>` | In-site apply for roles in the website's own `jobs` table (not used for Zoho Recruit openings) |
| `/resume-builder/applications/` | What the signed-in person has sent |
| `/resume-builder/recruiter/` | Recruiter inbox, admins only |
| `/resume-builder/sign-in/` | Sign in or create an account (same Supabase accounts as the main site) |

## Changing it

```bash
cd src/resume-builder
npm install
npm run dev      # http://127.0.0.1:8090/resume-builder/
npm test         # unit tests
npm run build    # type-checks, then rebuilds /resume-builder at the repo root
```

Commit the rebuilt `/resume-builder` folder along with the source change. The build reads the
Supabase URL and public key from the `.env` file at the repo root.

## Backend (one-time setup)

1. **Database:** apply `supabase/migrations/20261209090000_resume_builder.sql`. It adds
   `resume_profiles`, `jobs.screening_questions`, and applicant columns on `job_applications`,
   with row-level security so people only see their own data.
2. **Functions:** deploy `nhrms-openings` (live openings read from the public Zoho Recruit
   careers page at jobs.nhrms.com, cached 15 minutes, no Zoho login needed), `resume-jobs`
   (public job feed from Remotive and Arbeitnow) and `resume-ai` (AI import and tailoring,
   signed-in users only). Test the openings parser with
   `deno test --allow-read --allow-env supabase/functions/nhrms-openings/parse_test.ts`.
3. **AI key (optional):** set the `ANTHROPIC_API_KEY` secret for Supabase functions. Without it,
   import and tailoring use the on-device reader, which is less accurate.
4. **Recruiters:** give hiring staff the `admin` role in `user_roles`:
   ```sql
   insert into user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'recruiter@example.com'
   on conflict do nothing;
   ```

Without steps 1–2 the editor, checker, templates, import and downloads still work; saving to an
account, the jobs list, applying and the recruiter inbox need the backend.
