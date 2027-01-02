import { useEffect, useMemo, useState } from 'react';
import { R } from '@/routes';
import { Link, useSearchParams } from 'react-router-dom';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useResumeStore } from '@/components/resume/ResumeStore';
import { ScaledPreview } from '@/components/resume/ScaledPreview';
import { fetchJobById } from '@/lib/resume/jobs';
import type { Job } from '@/lib/resume/matching';
import { matchJob } from '@/lib/resume/matching';
import { cn } from '@/lib/utils';

type Step = 'details' | 'review' | 'sent';

interface Details {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
}

export default function ResumeApply() {
  const [params] = useSearchParams();
  const jobId = params.get('job') ?? '';
  const { resumes, active, signedIn } = useResumeStore();
  const [job, setJob] = useState<Job | null | undefined>(undefined);
  const [resumeId, setResumeId] = useState(active.id);
  const resume = resumes.find((r) => r.id === resumeId) ?? active;
  const [details, setDetails] = useState<Details>({ name: '', email: '', phone: '', linkedin: '' });
  const [answers, setAnswers] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [step, setStep] = useState<Step>('details');
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchJobById(jobId).then((j) => {
      setJob(j);
      setAnswers((j?.questions ?? []).map(() => ''));
    });
  }, [jobId]);

  // Fill from the chosen resume; anything missing stays blank for the person to fill.
  useEffect(() => {
    setDetails({ name: resume.basics.name, email: resume.basics.email, phone: resume.basics.phone, linkedin: resume.basics.linkedin });
  }, [resume.id, resume.basics.name, resume.basics.email, resume.basics.phone, resume.basics.linkedin]);

  const match = useMemo(() => (job ? matchJob(resume, job) : null), [resume, job]);

  if (job === undefined) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (job === null) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">This role is no longer open</h1>
        <Button asChild className="mt-4">
          <Link to={R.jobs}>See other roles</Link>
        </Button>
      </div>
    );
  }
  if (!signedIn) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-16 text-center">
        <Lock className="mx-auto h-8 w-8 text-primary" />
        <h1 className="mt-3 text-xl font-semibold">Sign in to apply for {job.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">You need an account so you can keep a copy of what you send and see its status later. Your resume on this device comes with you.</p>
        <Button asChild className="mt-4">
          <Link to={R.signIn(R.apply(job.id))}>Sign in or create an account</Link>
        </Button>
      </div>
    );
  }

  const fromResume = (k: keyof Details) => {
    const map: Record<keyof Details, string> = { name: resume.basics.name, email: resume.basics.email, phone: resume.basics.phone, linkedin: resume.basics.linkedin };
    if (!map[k]) return 'Not on your resume — please fill in';
    return details[k] === map[k] ? 'From your resume' : 'Changed by you';
  };

  const missing = [
    !details.name.trim() && 'name',
    !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(details.email.trim()) && 'a valid email',
    details.phone.replace(/\D/g, '').length < 10 && 'a phone number',
    answers.some((a) => !a.trim()) && 'an answer to every question',
  ].filter(Boolean) as string[];

  const send = async () => {
    setSending(true);
    const { data: auth } = await supabase.auth.getUser();
    const { error } = await supabase.from('job_applications').insert({
      job_id: job.id,
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
      linkedin_url: details.linkedin.trim() || null,
      cover_letter: note.trim() || null,
      applicant_user_id: auth.user?.id ?? null,
      resume_profile_id: resume.id,
      profile_snapshot: resume as unknown as Json,
      answers: (job.questions ?? []).map((q, i) => ({ question: q, answer: answers[i].trim() })) as unknown as Json,
      source: 'resume_builder',
    });
    setSending(false);
    if (error) {
      if (error.code === '23505') toast.error('You have already applied for this role.', { description: 'See it in My applications.' });
      else toast.error('Could not send your application', { description: error.message });
      return;
    }
    setStep('sent');
  };

  const Steps = (
    <ol className="mb-5 flex gap-2 text-sm">
      {(['details', 'review', 'sent'] as Step[]).map((s, i) => (
        <li key={s} className={cn('flex items-center gap-1.5', step === s ? 'font-semibold text-primary' : 'text-muted-foreground')}>
          <span className={cn('flex h-5 w-5 items-center justify-center rounded-full border text-xs', step === s && 'border-primary bg-primary text-primary-foreground')}>{i + 1}</span>
          {s === 'details' ? 'Your details' : s === 'review' ? 'Read it' : 'Sent'}
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <SEO title={`Apply: ${job.title} | nHRMS`} description={`Apply for ${job.title} at nHRMS with your saved resume.`} />
      <div className="container mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-xl font-semibold">{job.title}</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          nHRMS · {job.location}
          {match ? ` · match ${match.score}` : ''}
        </p>
        {Steps}

        {step === 'details' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-lg border bg-background p-4">
              <div>
                <Label className="text-xs text-muted-foreground">Resume to send</Label>
                <Select value={resume.id} onValueChange={setResumeId}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {resumes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {(['name', 'email', 'phone', 'linkedin'] as const).map((k) => (
                <div key={k}>
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor={`ap-${k}`} className="text-sm capitalize">
                      {k === 'linkedin' ? 'LinkedIn (optional)' : k}
                    </Label>
                    <span className={cn('text-xs', fromResume(k).startsWith('Not') ? 'text-amber-600' : 'text-muted-foreground')}>{fromResume(k)}</span>
                  </div>
                  <Input id={`ap-${k}`} value={details[k]} onChange={(e) => setDetails({ ...details, [k]: e.target.value })} className="mt-1" />
                </div>
              ))}

              {(job.questions ?? []).length > 0 && (
                <div className="space-y-3 border-t pt-4">
                  <h2 className="text-sm font-semibold">The hiring team asks every applicant</h2>
                  {job.questions!.map((q, i) => (
                    <div key={i}>
                      <Label htmlFor={`ap-q-${i}`} className="text-sm">
                        {q}
                      </Label>
                      <Textarea id={`ap-q-${i}`} rows={3} value={answers[i] ?? ''} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} className="mt-1" placeholder="In your own words" />
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t pt-4">
                <Label htmlFor="ap-note" className="text-sm">
                  A note to the team (optional)
                </Label>
                <Textarea id="ap-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1" />
              </div>

              {missing.length > 0 && <p className="text-sm text-amber-700">Still needed: {missing.join(', ')}.</p>}
              <Button className="w-full" disabled={missing.length > 0} onClick={() => setStep('review')}>
                Next: read what you will send
              </Button>
            </div>
            <div>
              <ScaledPreview resume={resume} />
            </div>
          </div>
        )}

        {step === 'review' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-lg border bg-background p-4 text-sm" data-testid="apply-review">
              <p className="text-muted-foreground">This is exactly what the nHRMS hiring team will see. Nothing is sent until you press Send.</p>
              <dl className="grid grid-cols-[7rem_1fr] gap-y-1">
                <dt className="text-muted-foreground">Name</dt>
                <dd>{details.name}</dd>
                <dt className="text-muted-foreground">Email</dt>
                <dd>{details.email}</dd>
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{details.phone}</dd>
                {details.linkedin && (
                  <>
                    <dt className="text-muted-foreground">LinkedIn</dt>
                    <dd className="break-all">{details.linkedin}</dd>
                  </>
                )}
                <dt className="text-muted-foreground">Resume</dt>
                <dd>{resume.label} (shown alongside)</dd>
              </dl>
              {(job.questions ?? []).map((q, i) => (
                <div key={i}>
                  <div className="font-medium">{q}</div>
                  <p className="whitespace-pre-line">{answers[i]}</p>
                </div>
              ))}
              {note && (
                <div>
                  <div className="font-medium">Your note</div>
                  <p className="whitespace-pre-line">{note}</p>
                </div>
              )}
              <label className="flex items-start gap-2 border-t pt-3">
                <Checkbox checked={confirmed} onCheckedChange={(c) => setConfirmed(Boolean(c))} className="mt-0.5" />
                <span>I have read this and it is accurate. nHRMS may contact me about this role.</span>
              </label>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('details')}>
                  Back
                </Button>
                <Button className="flex-1" disabled={!confirmed || sending} onClick={() => void send()} data-testid="apply-send">
                  {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Send application
                </Button>
              </div>
            </div>
            <ScaledPreview resume={resume} />
          </div>
        )}

        {step === 'sent' && (
          <div className="mx-auto max-w-lg rounded-lg border bg-background p-8 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 text-lg font-semibold">Application sent</h2>
            <p className="mt-1 text-sm text-muted-foreground">A copy of everything you sent is in My applications, with the time it was sent.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button asChild variant="outline">
                <Link to={R.jobs}>More roles</Link>
              </Button>
              <Button asChild>
                <Link to={R.applications}>My applications</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
