import { useMemo, useState } from 'react';
import { R } from '@/routes';
import { Link } from 'react-router-dom';
import SEO from '@/components/SEO';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Briefcase } from 'lucide-react';
import { Editor } from '@/components/resume/Editor';
import { CheckPanel, scoreColor } from '@/components/resume/CheckPanel';
import { ScaledPreview } from '@/components/resume/ScaledPreview';
import { PrintRoot } from '@/components/resume/PrintRoot';
import { DownloadMenu, ImportButton, ResumeSwitcher, SyncBadge } from '@/components/resume/Toolbar';
import { useResumeStore } from '@/components/resume/ResumeStore';
import { ACCENTS, TEMPLATES } from '@/components/resume/ResumeDocument';
import { checkResume } from '@/lib/resume/check';
import { cn } from '@/lib/utils';

export default function ResumeBuilder() {
  const { active, update } = useResumeStore();
  const score = useMemo(() => checkResume(active).score, [active]);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');

  return (
    <>
      <SEO
        title="Free Resume Builder | nHRMS"
        description="Build a clean, recruiter-ready resume for free. Import your old resume, fix what is wrong, choose a template and download PDF or Word. No sign-up needed."
        keywords="free resume builder, resume maker India, CV builder, ATS resume, resume checker"
        canonicalUrl="https://nhrms.com/resume-builder/"
      />
      <PrintRoot resume={active} />

      <div className="container mx-auto px-4 py-4">
        {active.tailoredFor && (
          <div className="mb-3 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm">
            Tailored copy for <strong>{active.tailoredFor.jobTitle}</strong>
            {active.tailoredFor.company ? ` at ${active.tailoredFor.company}` : ''}. Read every line before you use it.
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <ResumeSwitcher />
          <ImportButton />
          <div className="ml-auto flex items-center gap-3">
            <SyncBadge />
            <DownloadMenu />
          </div>
        </div>

        {/* mobile: switch between edit and preview */}
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 lg:hidden">
          {(['edit', 'preview'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setMobileView(v)}
              className={cn('rounded-md py-1.5 text-sm font-medium', mobileView === v ? 'bg-background shadow' : 'text-muted-foreground')}
            >
              {v === 'edit' ? 'Edit' : 'Preview'}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <section className={cn('min-w-0 rounded-xl border bg-background p-4', mobileView === 'preview' && 'hidden lg:block')} aria-label="Edit resume">
            <Tabs defaultValue="edit">
              <TabsList className="mb-3 grid w-full grid-cols-3">
                <TabsTrigger value="edit">Edit</TabsTrigger>
                <TabsTrigger value="design">Design</TabsTrigger>
                <TabsTrigger value="check" data-testid="check-tab">
                  Check <span className={cn('ml-1.5 tabular-nums', scoreColor(score))}>{score}</span>
                </TabsTrigger>
              </TabsList>
              <TabsContent value="edit">
                <Editor />
              </TabsContent>
              <TabsContent value="design" className="space-y-6">
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Template</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        data-testid={`template-${t.id}`}
                        onClick={() => update((r) => void (r.settings.template = t.id))}
                        className={cn(
                          'rounded-lg border p-3 text-left transition-colors hover:border-primary',
                          active.settings.template === t.id && 'border-primary bg-primary/5 ring-1 ring-primary',
                        )}
                      >
                        <div className="text-sm font-medium">{t.name}</div>
                        <div className="text-xs text-muted-foreground">{t.note}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-semibold">Accent colour</h3>
                  <div className="flex flex-wrap gap-2">
                    {ACCENTS.map((c) => (
                      <button
                        key={c}
                        aria-label={`Accent ${c}`}
                        onClick={() => update((r) => void (r.settings.accent = c))}
                        className={cn('h-8 w-8 rounded-full ring-offset-2', active.settings.accent === c && 'ring-2 ring-foreground')}
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Switching templates never changes your text. Hide a section from the Edit tab and it stays saved.</p>
              </TabsContent>
              <TabsContent value="check">
                <CheckPanel />
              </TabsContent>
            </Tabs>
          </section>

          <section className={cn('min-w-0', mobileView === 'edit' && 'hidden lg:block')} aria-label="Preview">
            <div className="lg:sticky lg:top-24">
              <ScaledPreview resume={active} />
              <div className="mt-4 rounded-lg border bg-background p-3 text-sm">
                <div className="flex items-center gap-2 font-medium">
                  <Briefcase className="h-4 w-4 text-primary" /> See jobs that fit this resume
                </div>
                <p className="mt-1 text-muted-foreground">Open roles are ranked against what is on your page, with what matches and what is missing.</p>
                <Button asChild size="sm" variant="outline" className="mt-2">
                  <Link to={R.jobs}>Show matching jobs</Link>
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
