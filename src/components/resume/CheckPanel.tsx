import { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, Lightbulb, Zap } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { checkResume, type Severity } from '@/lib/resume/check';
import { useResumeStore } from './ResumeStore';

const ICON: Record<Severity, JSX.Element> = {
  error: <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-label="Needs fixing" />,
  warning: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-label="Worth fixing" />,
  tip: <Lightbulb className="h-4 w-4 shrink-0 text-sky-600" aria-label="Tip" />,
};

export function scoreColor(n: number) {
  return n >= 80 ? 'text-emerald-600' : n >= 60 ? 'text-amber-600' : 'text-red-600';
}

export function CheckPanel() {
  const { active } = useResumeStore();
  const [jd, setJd] = useState('');
  const result = useMemo(() => checkResume(active, jd), [active, jd]);

  return (
    <div className="space-y-5" data-testid="check-panel">
      <div className="flex items-center gap-4 rounded-lg border p-4">
        <div className={`text-4xl font-bold tabular-nums ${scoreColor(result.score)}`} data-testid="check-score">
          {result.score}
        </div>
        <div className="text-sm text-muted-foreground">
          out of 100. This is a checklist score from fixed rules, not a prediction of whether you will be shortlisted.
          It goes up as you fix the items below.
        </div>
      </div>

      <div className="space-y-3">
        {result.dimensions.map((d) => (
          <div key={d.key}>
            <div className="flex justify-between text-sm">
              <span className="font-medium">{d.label}</span>
              <span className={`tabular-nums ${scoreColor(d.score)}`}>{d.score}</span>
            </div>
            <Progress value={d.score} className="mt-1 h-1.5" aria-label={`${d.label} ${d.score} out of 100`} />
            <p className="mt-0.5 text-xs text-muted-foreground">{d.note}</p>
          </div>
        ))}
      </div>

      {result.fastestWin && (
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm">
          <div className="flex items-center gap-1.5 font-medium text-orange-800">
            <Zap className="h-4 w-4" /> Fix this first
          </div>
          <p className="mt-1">{result.fastestWin.message}</p>
          <p className="text-muted-foreground">{result.fastestWin.fix}</p>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold">
          {result.issues.length === 0 ? 'Nothing to fix.' : `${result.issues.length} thing${result.issues.length > 1 ? 's' : ''} to look at`}
        </h3>
        <ul className="space-y-2">
          {result.issues.map((i) => (
            <li key={i.id} className="flex gap-2 rounded-md border p-2.5 text-sm">
              {ICON[i.severity]}
              <div>
                <p>{i.message}</p>
                <p className="text-muted-foreground">{i.fix}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Label htmlFor="check-jd" className="text-sm font-semibold">
          Compare with a job (optional)
        </Label>
        <p className="text-xs text-muted-foreground">Paste a job description to see which of its skills your resume shows.</p>
        <Textarea id="check-jd" rows={5} value={jd} onChange={(e) => setJd(e.target.value)} className="mt-1 text-sm" placeholder="Paste the job description here" />
      </div>
    </div>
  );
}
