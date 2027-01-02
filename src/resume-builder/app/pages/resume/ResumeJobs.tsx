import { useEffect, useMemo, useState } from 'react';
import { R } from '@/routes';
import { Link, useNavigate } from 'react-router-dom';
import SEO from '@/components/SEO';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Download, ExternalLink, Loader2, MapPin, Search, Sparkles, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { useResumeStore } from '@/components/resume/ResumeStore';
import { rankJobs, topGaps, type Job, type JobMatch } from '@/lib/resume/matching';
import { appliesOnCareersSite, fetchFeedJobs, fetchNhrmsJobs } from '@/lib/resume/jobs';
import { download, fileBase, toDocx } from '@/lib/resume/export';
import { displaySkill } from '@/lib/resume/skills';
import { tailorResume } from '@/lib/resume/ai';
import { cn } from '@/lib/utils';
import { scoreColor } from '@/components/resume/CheckPanel';

type SourceFilter = 'all' | 'nhrms' | 'public';

export default function ResumeJobs() {
  const { active, add, signedIn } = useResumeStore();
  const navigate = useNavigate();
  const [nhrms, setNhrms] = useState<Job[] | null>(null);
  const [feed, setFeed] = useState<Job[] | null>(null);
  const [feedError, setFeedError] = useState(false);
  const [nhrmsError, setNhrmsError] = useState(false);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<SourceFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [gapFilter, setGapFilter] = useState<string | null>(null);
  const [tailoring, setTailoring] = useState(false);

  useEffect(() => {
    fetchNhrmsJobs()
      .then(setNhrms)
      .catch(() => {
        setNhrms([]);
        setNhrmsError(true);
      });
    fetchFeedJobs()
      .then(setFeed)
      .catch(() => {
        setFeed([]);
        setFeedError(true);
      });
  }, []);

  const loading = nhrms === null || feed === null;
  const ranked = useMemo<JobMatch[]>(() => rankJobs(active, [...(nhrms ?? []), ...(feed ?? [])]), [active, nhrms, feed]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ranked.filter((m) => {
      if (source === 'nhrms' && m.job.source !== 'nhrms') return false;
      if (source === 'public' && m.job.source === 'nhrms') return false;
      if (gapFilter && !m.gaps.includes(gapFilter)) return false;
      if (q && !`${m.job.title} ${m.job.company} ${m.job.location}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ranked, query, source, gapFilter]);

  const gaps = useMemo(() => topGaps(ranked.slice(0, 30)), [ranked]);
  const selected = visible.find((m) => m.job.id === selectedId) ?? visible[0];

  // Arrow keys step through the list.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const i = visible.findIndex((m) => m.job.id === selected?.job.id);
      const next = visible[Math.max(0, Math.min(visible.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) {
        e.preventDefault();
        setSelectedId(next.job.id);
        document.getElementById(`job-${next.job.id}`)?.scrollIntoView({ block: 'nearest' });
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [visible, selected]);

  const tailor = async (m: JobMatch) => {
    setTailoring(true);
    try {
      const { resume, via, notes } = await tailorResume(active, m.job.description, { jobTitle: m.job.title, company: m.job.company }, signedIn);
      add(resume);
      toast.success('Tailored copy created', {
        description: via === 'ai' ? notes[0] ?? 'Lines were rephrased toward the job. Check each one.' : 'Your most relevant skills and lines now come first.',
      });
      navigate(R.home);
    } finally {
      setTailoring(false);
    }
  };

  const downloadWord = async () => {
    try {
      download(`${fileBase(active)}.docx`, await toDocx(active));
    } catch {
      toast.error('The Word file could not be made. Try the Download menu on the Resume tab.');
    }
  };

  const hasProfile = active.skills.some((g) => g.items.length) || active.experience.length > 0;

  return (
    <>
      <SEO title="Jobs that match your resume | nHRMS" description="Open roles ranked against your resume, with the skills you bring and the gaps to close." canonicalUrl="https://nhrms.com/resume-builder/jobs/" />
      <div className="container mx-auto px-4 py-5">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <h1 className="text-xl font-semibold">Jobs ranked for “{active.label}”</h1>
            <p className="text-sm text-muted-foreground">Scores compare each listing with the skills and titles on this resume. Nothing about you is sent to the job boards.</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by title, company, place" className="h-9 w-64 pl-8" aria-label="Filter jobs" />
            </div>
            <div className="flex rounded-md border p-0.5" role="group" aria-label="Job source">
              {(
                [
                  ['all', 'All'],
                  ['nhrms', 'nHRMS roles'],
                  ['public', 'Remote boards'],
                ] as const
              ).map(([v, l]) => (
                <button key={v} onClick={() => setSource(v)} className={cn('rounded px-2.5 py-1 text-sm', source === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!hasProfile && (
          <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
            This resume has no skills or roles yet, so matches will be rough. <Link to={R.home} className="underline">Add them first</Link>.
          </div>
        )}
        {feedError && <p className="mb-3 text-xs text-muted-foreground">Public job boards could not be reached just now; showing nHRMS roles only.</p>}
        {nhrmsError && (
          <p className="mb-3 text-xs text-muted-foreground">
            nHRMS openings could not be loaded just now. You can still browse them on{' '}
            <a href="https://jobs.nhrms.com/jobs/Careers" target="_blank" rel="noopener noreferrer" className="underline">jobs.nhrms.com</a>.
          </p>
        )}

        {gaps.length > 0 && (
          <div className="mb-4 rounded-lg border bg-background p-3">
            <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-primary" /> What your top matches ask for that your resume does not show
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gaps.map((g) => (
                <button
                  key={g.skill}
                  onClick={() => setGapFilter(gapFilter === g.skill ? null : g.skill)}
                  className={cn('rounded-full border px-2.5 py-0.5 text-xs', gapFilter === g.skill ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary')}
                  title={`Show the ${g.count} roles that want ${displaySkill(g.skill)}`}
                >
                  {displaySkill(g.skill)} · {g.count}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">If you have one of these, add it to your resume. If not, it is a direction to grow in.</p>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <ul className="space-y-2" aria-label="Matching jobs" data-testid="job-list">
            {loading &&
              Array.from({ length: 5 }, (_, i) => (
                <li key={i}>
                  <Skeleton className="h-24 w-full" />
                </li>
              ))}
            {!loading && visible.length === 0 && <li className="rounded-lg border bg-background p-6 text-center text-sm text-muted-foreground">No roles match these filters.</li>}
            {visible.length > 80 && (
              <li className="px-1 text-xs text-muted-foreground">Showing the best 80 of {visible.length} roles. Use the filter to narrow them down.</li>
            )}
            {visible.slice(0, 80).map((m) => (
              <li key={m.job.id} id={`job-${m.job.id}`}>
                <button
                  onClick={() => setSelectedId(m.job.id)}
                  className={cn('w-full rounded-lg border bg-background p-3 text-left transition-colors hover:border-primary', selected?.job.id === m.job.id && 'border-primary ring-1 ring-primary')}
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{m.job.title}</div>
                      <div className="truncate text-sm text-muted-foreground">
                        {m.job.company} · {m.job.location || (m.job.remote ? 'Remote' : '—')}
                      </div>
                    </div>
                    <div className={cn('text-2xl font-bold tabular-nums', scoreColor(m.score))} aria-label={`Match ${m.score}`}>
                      {m.score}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.job.source === 'nhrms' && <Badge className="bg-primary/10 text-primary hover:bg-primary/10">nHRMS</Badge>}
                    {m.matched.slice(0, 4).map((s) => (
                      <Badge key={s} variant="secondary" className="font-normal">
                        {displaySkill(s)}
                      </Badge>
                    ))}
                    {m.gaps[0] && (
                      <Badge variant="outline" className="border-dashed font-normal text-muted-foreground">
                        Gap: {displaySkill(m.gaps[0])}
                      </Badge>
                    )}
                    <span className="ml-auto text-xs text-muted-foreground">{m.job.salary || 'Pay not disclosed'}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Job details">
            {selected ? (
              <div className="rounded-lg border bg-background p-4" data-testid="job-detail">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold">{selected.job.title}</h2>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      {selected.job.company} · <MapPin className="h-3.5 w-3.5" /> {selected.job.location || 'Not stated'}
                    </div>
                  </div>
                  <div className={cn('text-3xl font-bold tabular-nums', scoreColor(selected.score))}>{selected.score}</div>
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {selected.reasons.map((r) => (
                    <li key={r}>• {r}</li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  {appliesOnCareersSite(selected.job) ? (
                    <>
                      <Button asChild>
                        <a href={selected.job.url} target="_blank" rel="noopener noreferrer" data-testid="apply-careers">
                          Apply on nHRMS careers <ExternalLink className="ml-1 h-4 w-4" />
                        </a>
                      </Button>
                      <Button variant="outline" onClick={() => void downloadWord()} data-testid="download-word">
                        <Download className="mr-2 h-4 w-4" /> Download resume (Word)
                      </Button>
                    </>
                  ) : selected.job.source === 'nhrms' ? (
                    <Button asChild>
                      <Link to={R.apply(selected.job.id)}>Apply with this resume</Link>
                    </Button>
                  ) : (
                    selected.job.url && (
                      <Button asChild>
                        <a href={selected.job.url} target="_blank" rel="noopener noreferrer">
                          Open listing <ExternalLink className="ml-1 h-4 w-4" />
                        </a>
                      </Button>
                    )
                  )}
                  <Button variant="outline" onClick={() => void tailor(selected)} disabled={tailoring}>
                    {tailoring ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                    Make a tailored copy
                  </Button>
                </div>
                {appliesOnCareersSite(selected.job) && (
                  <p className="mt-2 text-xs text-muted-foreground" data-testid="careers-hint">
                    The application form on jobs.nhrms.com asks for your resume file. Download it here first, or make a tailored copy for this role and download that.
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  The tailored copy {signedIn ? 'rephrases your own lines toward this job with AI' : 'puts your most relevant skills and lines first'}. Your original stays as it is.
                </p>
                <div className="mt-4 max-h-[50vh] overflow-y-auto whitespace-pre-line border-t pt-3 text-sm text-muted-foreground">{selected.job.description || 'No description provided.'}</div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Source: {appliesOnCareersSite(selected.job) ? 'nHRMS careers (jobs.nhrms.com)' : selected.job.source === 'nhrms' ? 'nHRMS' : selected.job.source === 'remotive' ? 'Remotive' : 'Arbeitnow'}
                  {selected.job.postedAt ? ` · posted ${selected.job.postedAt}` : ''}
                </p>
              </div>
            ) : (
              !loading && <div className="rounded-lg border bg-background p-6 text-sm text-muted-foreground">Pick a role to see why it matched.</div>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
