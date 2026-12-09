import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ScaledPreview } from '@/components/resume/ScaledPreview';
import { normalizeResume } from '@/lib/resume/factory';
import { matchJob, type Job } from '@/lib/resume/matching';
import { displaySkill } from '@/lib/resume/skills';
import { scoreColor } from '@/components/resume/CheckPanel';
import { cn } from '@/lib/utils';
import type { Resume } from '@/lib/resume/types';

interface JobRow {
  id: string;
  title: string;
  location: string;
  department: string;
  description: string;
  is_active: boolean;
  responsibilities: string[];
  qualifications: string[];
  screening_questions: string[];
}

interface AppRow {
  id: string;
  created_at: string;
  status: string;
  name: string;
  email: string;
  phone: string;
  linkedin_url: string | null;
  cover_letter: string | null;
  source: string;
  answers: { question: string; answer: string }[] | null;
  profile_snapshot: unknown;
}

const STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired'];

const toJob = (j: JobRow): Job => ({
  id: j.id,
  source: 'nhrms',
  title: j.title,
  company: 'nHRMS',
  location: j.location,
  remote: false,
  url: '',
  description: [j.description, ...(j.responsibilities ?? []), ...(j.qualifications ?? [])].join('\n'),
  salary: '',
  postedAt: '',
  tags: [],
});

/** Admin-only: every applicant for a role, answers side by side. */
export default function RecruiterInbox() {
  const { user, isLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [jobId, setJobId] = useState<string>('');
  const [apps, setApps] = useState<AppRow[] | null>(null);
  const [questions, setQuestions] = useState('');
  const [savingQ, setSavingQ] = useState(false);
  const [view, setView] = useState<{ app: AppRow; resume: Resume } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .rpc('has_role', { _user_id: user.id, _role: 'admin' })
      .then(({ data }) => setIsAdmin(Boolean(data)));
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    supabase
      .from('jobs')
      .select('id,title,location,department,description,is_active,responsibilities,qualifications,screening_questions')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const rows = (data ?? []) as JobRow[];
        setJobs(rows);
        if (rows[0]) setJobId((cur) => cur || rows[0].id);
      });
  }, [isAdmin]);

  const job = jobs.find((j) => j.id === jobId);

  const loadApps = useCallback(async () => {
    if (!jobId) return;
    setApps(null);
    const { data } = await supabase
      .from('job_applications')
      .select('id,created_at,status,name,email,phone,linkedin_url,cover_letter,source,answers,profile_snapshot')
      .eq('job_id', jobId)
      .order('created_at', { ascending: false });
    setApps((data ?? []) as unknown as AppRow[]);
  }, [jobId]);

  useEffect(() => {
    void loadApps();
    setQuestions((job?.screening_questions ?? []).join('\n'));
  }, [jobId, loadApps, job?.screening_questions]);

  const scored = useMemo(() => {
    if (!apps || !job) return [];
    return apps.map((a) => {
      const resume = a.profile_snapshot ? normalizeResume(a.profile_snapshot) : null;
      return { app: a, resume, match: resume ? matchJob(resume, toJob(job)) : null };
    });
  }, [apps, job]);

  const questionList = useMemo(() => {
    const qs = new Set<string>(job?.screening_questions ?? []);
    for (const a of apps ?? []) for (const x of a.answers ?? []) qs.add(x.question);
    return Array.from(qs);
  }, [apps, job]);

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('job_applications').update({ status }).eq('id', id);
    if (error) toast.error('Could not update status', { description: error.message });
    else setApps((xs) => (xs ?? []).map((a) => (a.id === id ? { ...a, status } : a)));
  };

  const saveQuestions = async () => {
    if (!job) return;
    setSavingQ(true);
    const list = questions.split('\n').map((q) => q.trim()).filter(Boolean).slice(0, 8);
    const { error } = await supabase.from('jobs').update({ screening_questions: list }).eq('id', job.id);
    setSavingQ(false);
    if (error) toast.error('Could not save questions', { description: error.message });
    else {
      setJobs((js) => js.map((j) => (j.id === job.id ? { ...j, screening_questions: list } : j)));
      toast.success('Questions saved. New applicants will answer them.');
    }
  };

  let body: JSX.Element;
  if (isLoading || (user && isAdmin === null)) {
    body = <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-primary" />;
  } else if (!user) {
    body = (
      <div className="mx-auto mt-16 max-w-md text-center">
        <h1 className="text-xl font-semibold">Recruiter inbox</h1>
        <Button asChild className="mt-4">
          <Link to="/auth?redirect=/recruiter">Sign in</Link>
        </Button>
      </div>
    );
  } else if (!isAdmin) {
    body = (
      <div className="mx-auto mt-16 max-w-md text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h1 className="mt-2 text-xl font-semibold">Admins only</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your account does not have the admin role.</p>
      </div>
    );
  } else {
    body = (
      <div className="container mx-auto px-4 py-6">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <h1 className="text-xl font-semibold">Recruiter inbox</h1>
            <p className="text-sm text-muted-foreground">Every applicant answers the same questions, so they read side by side.</p>
          </div>
          <div className="ml-auto w-72">
            <Select value={jobId} onValueChange={setJobId}>
              <SelectTrigger aria-label="Role">
                <SelectValue placeholder="Choose a role" />
              </SelectTrigger>
              <SelectContent>
                {jobs.map((j) => (
                  <SelectItem key={j.id} value={j.id}>
                    {j.title} {j.is_active ? '' : '(closed)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {job && (
          <div className="mb-5 rounded-lg border bg-background p-4">
            <Label htmlFor="rq" className="text-sm font-semibold">
              Questions for every applicant to “{job.title}” (one per line, up to 8)
            </Label>
            <Textarea id="rq" rows={3} value={questions} onChange={(e) => setQuestions(e.target.value)} className="mt-1" placeholder="Why this role, and why now?" />
            <Button size="sm" className="mt-2" onClick={() => void saveQuestions()} disabled={savingQ}>
              {savingQ && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save questions
            </Button>
          </div>
        )}

        {apps === null ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
        ) : apps.length === 0 ? (
          <div className="rounded-lg border bg-background p-8 text-center text-sm text-muted-foreground">No applications for this role yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-background">
            <table className="w-full min-w-[800px] text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="p-3">Applicant</th>
                  <th className="p-3">Match</th>
                  {questionList.map((q) => (
                    <th key={q} className="min-w-[14rem] p-3 font-medium">
                      {q}
                    </th>
                  ))}
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {scored.map(({ app, resume, match }) => (
                  <tr key={app.id} className="border-t align-top">
                    <td className="p-3">
                      <div className="font-medium">{app.name}</div>
                      <div className="text-muted-foreground">{app.email}</div>
                      <div className="text-muted-foreground">{app.phone}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {(app.answers ?? []).length}/{questionList.length} answered · {new Date(app.created_at).toLocaleDateString('en-IN')}
                      </div>
                      {resume && (
                        <Button size="sm" variant="link" className="h-auto p-0" onClick={() => setView({ app, resume })}>
                          View resume
                        </Button>
                      )}
                    </td>
                    <td className="p-3">
                      {match ? (
                        <>
                          <div className={cn('text-xl font-bold tabular-nums', scoreColor(match.score))}>{match.score}</div>
                          <div className="text-xs text-muted-foreground">{match.matched.slice(0, 3).map(displaySkill).join(', ')}</div>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">No profile</span>
                      )}
                    </td>
                    {questionList.map((q) => (
                      <td key={q} className="whitespace-pre-line p-3">
                        {(app.answers ?? []).find((a) => a.question === q)?.answer ?? <span className="text-muted-foreground">—</span>}
                      </td>
                    ))}
                    <td className="p-3">
                      <Select value={app.status} onValueChange={(s) => void setStatus(app.id, s)}>
                        <SelectTrigger className="h-8 w-36" aria-label={`Status for ${app.name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from(new Set([app.status, ...STATUSES])).map((s) => (
                            <SelectItem key={s} value={s} className="capitalize">
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <SEO title="Recruiter inbox | nHRMS" description="Applications received through the nHRMS Resume Builder." />
      <Navbar />
      <div className="bg-primary pt-24 pb-4 text-primary-foreground">
        <div className="container mx-auto px-4 text-lg font-semibold">nHRMS hiring</div>
      </div>
      {body}
      <Dialog open={Boolean(view)} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          {view && (
            <>
              <DialogHeader>
                <DialogTitle>{view.app.name}</DialogTitle>
              </DialogHeader>
              {view.app.cover_letter && <p className="whitespace-pre-line text-sm">{view.app.cover_letter}</p>}
              <ScaledPreview resume={view.resume} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
