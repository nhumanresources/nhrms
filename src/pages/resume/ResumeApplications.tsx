import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useResumeStore } from '@/components/resume/ResumeStore';
import { ScaledPreview } from '@/components/resume/ScaledPreview';
import { normalizeResume } from '@/lib/resume/factory';

interface Row {
  id: string;
  created_at: string;
  status: string;
  name: string;
  email: string;
  phone: string;
  cover_letter: string | null;
  answers: { question: string; answer: string }[] | null;
  profile_snapshot: unknown;
  jobs: { title: string; location: string } | null;
}

export const STATUS_LABEL: Record<string, string> = {
  new: 'Sent',
  pending: 'Sent',
  reviewing: 'Being reviewed',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  rejected: 'Not taken forward',
  hired: 'Offer',
};

export default function ResumeApplications() {
  const { signedIn } = useResumeStore();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<Row | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('job_applications')
        .select('id,created_at,status,name,email,phone,cover_letter,answers,profile_snapshot,jobs(title,location)')
        .eq('applicant_user_id', auth.user?.id ?? '')
        .order('created_at', { ascending: false });
      setRows(error ? [] : ((data ?? []) as unknown as Row[]));
    })();
  }, [signedIn]);

  if (!signedIn) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">My applications</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in to see the applications you sent through nHRMS.</p>
        <Button asChild className="mt-4">
          <Link to="/auth?redirect=/resume-builder/applications">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <SEO title="My applications | nHRMS" description="Applications you sent through the nHRMS Resume Builder." />
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <h1 className="mb-4 text-xl font-semibold">My applications</h1>
        {rows === null ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
        ) : rows.length === 0 ? (
          <div className="rounded-lg border bg-background p-8 text-center text-sm text-muted-foreground">
            You have not applied for anything yet.{' '}
            <Link to="/resume-builder/jobs" className="text-primary underline">
              See matching roles
            </Link>
            .
          </div>
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpen(r)} className="w-full rounded-lg border bg-background p-3 text-left hover:border-primary">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{r.jobs?.title ?? 'Role'}</div>
                      <div className="text-sm text-muted-foreground">
                        nHRMS · {r.jobs?.location} · sent {new Date(r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </div>
                    </div>
                    <Badge variant="secondary">{STATUS_LABEL[r.status] ?? r.status}</Badge>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={Boolean(open)} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>{open.jobs?.title}</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">Sent {new Date(open.created_at).toLocaleString('en-IN')} · {STATUS_LABEL[open.status] ?? open.status}</p>
              <div className="space-y-3 text-sm">
                <div>
                  {open.name} · {open.email} · {open.phone}
                </div>
                {(open.answers ?? []).map((a, i) => (
                  <div key={i}>
                    <div className="font-medium">{a.question}</div>
                    <p className="whitespace-pre-line">{a.answer}</p>
                  </div>
                ))}
                {open.cover_letter && (
                  <div>
                    <div className="font-medium">Your note</div>
                    <p className="whitespace-pre-line">{open.cover_letter}</p>
                  </div>
                )}
              </div>
              {open.profile_snapshot && <ScaledPreview resume={normalizeResume(open.profile_snapshot)} />}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
