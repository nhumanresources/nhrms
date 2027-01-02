import { useEffect, useState, type ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import type { Resume, SectionKey } from '@/lib/resume/types';
import { SECTION_LABELS } from '@/lib/resume/types';
import {
  newCertification,
  newEducation,
  newExperience,
  newLanguage,
  newProject,
  newSkillGroup,
} from '@/lib/resume/factory';
import { useResumeStore } from './ResumeStore';

// ---------- small building blocks ----------

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  id,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  id: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input id={id} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-1 h-9" />
    </div>
  );
}

function BulletsField({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <div>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Bullet points — one per line
      </Label>
      <Textarea
        id={id}
        value={value.join('\n')}
        rows={Math.max(3, value.length + 1)}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.split('\n').map((l) => l.replace(/^\s*[•●▪\-*]\s+/, '')))}
        className="mt-1 text-sm"
      />
    </div>
  );
}

/** Comma-separated skills, kept as free text while typing so commas are not eaten. */
function SkillsInput({ id, items, onChange }: { id: string; items: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(items.join(', '));
  useEffect(() => {
    const parsed = text.split(',').map((s) => s.trim()).filter(Boolean);
    if (parsed.join('|') !== items.join('|')) setText(items.join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.join('|')]);
  return (
    <div>
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Skills — separate with commas
      </Label>
      <Textarea
        id={id}
        rows={2}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean));
        }}
        className="mt-1 text-sm"
        placeholder="e.g. Talent Acquisition, Workday, Excel"
      />
    </div>
  );
}

function ItemCard({
  title,
  onUp,
  onDown,
  onDelete,
  children,
}: {
  title: string;
  onUp?: () => void;
  onDown?: () => void;
  onDelete: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border bg-card p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium truncate">{title}</div>
        <div className="flex shrink-0">
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onUp} disabled={!onUp} aria-label="Move up">
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onDown} disabled={!onDown} aria-label="Move down">
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={onDelete} aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {children}
    </div>
  );
}

function move<T>(xs: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= xs.length) return xs;
  const out = [...xs];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

type ListKey = 'experience' | 'education' | 'projects' | 'skills' | 'certifications' | 'languages';

function useList<K extends ListKey>(key: K) {
  const { active, update } = useResumeStore();
  const items = active[key] as Resume[K];
  const set = (fn: (xs: Resume[K]) => Resume[K]) => update((r) => void ((r[key] as Resume[K]) = fn(r[key] as Resume[K])));
  const patch = (id: string, p: Partial<Resume[K][number]>) =>
    set((xs) => (xs as { id: string }[]).map((x) => (x.id === id ? { ...x, ...p } : x)) as Resume[K]);
  const remove = (id: string) => set((xs) => (xs as { id: string }[]).filter((x) => x.id !== id) as Resume[K]);
  const shift = (i: number, d: -1 | 1) => set((xs) => move(xs as unknown[], i, d) as Resume[K]);
  const add = (item: Resume[K][number]) => set((xs) => [...(xs as unknown[]), item] as Resume[K]);
  return { items, patch, remove, shift, add };
}

function SectionToggle({ k }: { k: SectionKey }) {
  const { active, update } = useResumeStore();
  const on = active.settings.sections[k];
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        update((r) => void (r.settings.sections[k] = !on));
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          update((r) => void (r.settings.sections[k] = !on));
        }
      }}
      className="ml-auto mr-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-muted"
      title={on ? 'Shown on the resume. Click to hide (it stays saved).' : 'Hidden from the resume. Click to show.'}
      aria-label={on ? `Hide ${SECTION_LABELS[k]}` : `Show ${SECTION_LABELS[k]}`}
    >
      {on ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {on ? 'Shown' : 'Hidden'}
    </span>
  );
}

const Trigger = ({ children, k }: { children: ReactNode; k?: SectionKey }) => (
  <AccordionTrigger className="px-1 text-sm hover:no-underline">
    <span className="flex flex-1 items-center text-left">
      {children}
      {k && <SectionToggle k={k} />}
    </span>
  </AccordionTrigger>
);

// ---------- the editor ----------

export function Editor() {
  const { active, update } = useResumeStore();
  const b = active.basics;
  const setBasic = (k: keyof Resume['basics']) => (v: string) => update((r) => void (r.basics[k] = v));

  const exp = useList('experience');
  const edu = useList('education');
  const proj = useList('projects');
  const skills = useList('skills');
  const certs = useList('certifications');
  const langs = useList('languages');

  return (
    <Accordion type="multiple" defaultValue={['basics', 'experience']} className="w-full">
      <AccordionItem value="basics">
        <Trigger>Personal details</Trigger>
        <AccordionContent className="space-y-3 px-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id="b-name" label="Full name" value={b.name} onChange={setBasic('name')} placeholder="Ananya Sharma" />
            <Field id="b-title" label="Headline" value={b.title} onChange={setBasic('title')} placeholder="HR Business Partner" />
            <Field id="b-email" label="Email" type="email" value={b.email} onChange={setBasic('email')} placeholder="you@example.com" />
            <Field id="b-phone" label="Phone" type="tel" value={b.phone} onChange={setBasic('phone')} placeholder="+91 98765 43210" />
            <Field id="b-location" label="City" value={b.location} onChange={setBasic('location')} placeholder="Bengaluru, India" />
            <Field id="b-linkedin" label="LinkedIn" value={b.linkedin} onChange={setBasic('linkedin')} placeholder="linkedin.com/in/your-name" />
            <Field id="b-github" label="GitHub (optional)" value={b.github} onChange={setBasic('github')} placeholder="github.com/you" />
            <Field id="b-website" label="Website (optional)" value={b.website} onChange={setBasic('website')} placeholder="yourname.com" />
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="summary">
        <Trigger k="summary">Summary</Trigger>
        <AccordionContent className="px-1">
          <Label htmlFor="b-summary" className="text-xs text-muted-foreground">
            2–3 sentences: your role, years of experience and one result you are proud of
          </Label>
          <Textarea id="b-summary" rows={4} value={b.summary} onChange={(e) => setBasic('summary')(e.target.value)} className="mt-1 text-sm" />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="experience">
        <Trigger k="experience">Experience ({exp.items.length})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {exp.items.map((e, i) => (
            <ItemCard
              key={e.id}
              title={[e.role, e.company].filter(Boolean).join(' · ') || 'New role'}
              onUp={i > 0 ? () => exp.shift(i, -1) : undefined}
              onDown={i < exp.items.length - 1 ? () => exp.shift(i, 1) : undefined}
              onDelete={() => exp.remove(e.id)}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id={`e-role-${e.id}`} label="Job title" value={e.role} onChange={(v) => exp.patch(e.id, { role: v })} />
                <Field id={`e-company-${e.id}`} label="Company" value={e.company} onChange={(v) => exp.patch(e.id, { company: v })} />
                <Field id={`e-start-${e.id}`} label="Start" type="month" value={e.start} onChange={(v) => exp.patch(e.id, { start: v })} />
                {e.current ? (
                  <div className="flex items-end pb-2 text-sm text-muted-foreground">Present</div>
                ) : (
                  <Field id={`e-end-${e.id}`} label="End" type="month" value={e.end} onChange={(v) => exp.patch(e.id, { end: v })} />
                )}
                <Field id={`e-loc-${e.id}`} label="Location (optional)" value={e.location} onChange={(v) => exp.patch(e.id, { location: v })} />
                <label className="flex items-center gap-2 self-end pb-2 text-sm">
                  <Checkbox checked={e.current} onCheckedChange={(c) => exp.patch(e.id, { current: Boolean(c), end: c ? '' : e.end })} />I work here now
                </label>
              </div>
              <BulletsField
                id={`e-bullets-${e.id}`}
                value={e.bullets}
                onChange={(v) => exp.patch(e.id, { bullets: v })}
                placeholder={'Led hiring for 40 roles in 6 months\nCut time-to-hire from 45 to 28 days'}
              />
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => exp.add(newExperience())}>
            <Plus className="mr-1 h-4 w-4" /> Add role
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="education">
        <Trigger k="education">Education ({edu.items.length})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {edu.items.map((e, i) => (
            <ItemCard
              key={e.id}
              title={[e.degree, e.institution].filter(Boolean).join(' · ') || 'New education'}
              onUp={i > 0 ? () => edu.shift(i, -1) : undefined}
              onDown={i < edu.items.length - 1 ? () => edu.shift(i, 1) : undefined}
              onDelete={() => edu.remove(e.id)}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id={`d-deg-${e.id}`} label="Degree" value={e.degree} onChange={(v) => edu.patch(e.id, { degree: v })} placeholder="MBA" />
                <Field id={`d-field-${e.id}`} label="Field of study" value={e.field} onChange={(v) => edu.patch(e.id, { field: v })} placeholder="Human Resources" />
                <Field id={`d-inst-${e.id}`} label="Institution" value={e.institution} onChange={(v) => edu.patch(e.id, { institution: v })} className="sm:col-span-2" />
                <Field id={`d-start-${e.id}`} label="Start" type="month" value={e.start} onChange={(v) => edu.patch(e.id, { start: v })} />
                <Field id={`d-end-${e.id}`} label="End" type="month" value={e.end} onChange={(v) => edu.patch(e.id, { end: v })} />
                <Field id={`d-grade-${e.id}`} label="Grade (optional)" value={e.grade} onChange={(v) => edu.patch(e.id, { grade: v })} placeholder="CGPA 8.4 / 10" />
              </div>
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => edu.add(newEducation())}>
            <Plus className="mr-1 h-4 w-4" /> Add education
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="skills">
        <Trigger k="skills">Skills ({skills.items.reduce((n, g) => n + g.items.length, 0)})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {skills.items.map((g, i) => (
            <ItemCard
              key={g.id}
              title={g.name || 'Skills'}
              onUp={i > 0 ? () => skills.shift(i, -1) : undefined}
              onDown={i < skills.items.length - 1 ? () => skills.shift(i, 1) : undefined}
              onDelete={() => skills.remove(g.id)}
            >
              <Field id={`s-name-${g.id}`} label="Group name (optional)" value={g.name} onChange={(v) => skills.patch(g.id, { name: v })} placeholder="Tools" />
              <SkillsInput id={`s-items-${g.id}`} items={g.items} onChange={(v) => skills.patch(g.id, { items: v })} />
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => skills.add(newSkillGroup())}>
            <Plus className="mr-1 h-4 w-4" /> Add skill group
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="projects">
        <Trigger k="projects">Projects ({proj.items.length})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {proj.items.map((p, i) => (
            <ItemCard
              key={p.id}
              title={p.name || 'New project'}
              onUp={i > 0 ? () => proj.shift(i, -1) : undefined}
              onDown={i < proj.items.length - 1 ? () => proj.shift(i, 1) : undefined}
              onDelete={() => proj.remove(p.id)}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id={`p-name-${p.id}`} label="Project name" value={p.name} onChange={(v) => proj.patch(p.id, { name: v })} />
                <Field id={`p-link-${p.id}`} label="Link (optional)" value={p.link} onChange={(v) => proj.patch(p.id, { link: v })} />
                <Field id={`p-desc-${p.id}`} label="One-line description" value={p.description} onChange={(v) => proj.patch(p.id, { description: v })} className="sm:col-span-2" />
              </div>
              <BulletsField id={`p-bullets-${p.id}`} value={p.bullets} onChange={(v) => proj.patch(p.id, { bullets: v })} />
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => proj.add(newProject())}>
            <Plus className="mr-1 h-4 w-4" /> Add project
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="certifications">
        <Trigger k="certifications">Certifications ({certs.items.length})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {certs.items.map((c, i) => (
            <ItemCard
              key={c.id}
              title={c.name || 'New certification'}
              onUp={i > 0 ? () => certs.shift(i, -1) : undefined}
              onDown={i < certs.items.length - 1 ? () => certs.shift(i, 1) : undefined}
              onDelete={() => certs.remove(c.id)}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field id={`c-name-${c.id}`} label="Name" value={c.name} onChange={(v) => certs.patch(c.id, { name: v })} />
                <Field id={`c-issuer-${c.id}`} label="Issued by" value={c.issuer} onChange={(v) => certs.patch(c.id, { issuer: v })} />
                <Field id={`c-date-${c.id}`} label="Date" type="month" value={c.date} onChange={(v) => certs.patch(c.id, { date: v })} />
                <Field id={`c-link-${c.id}`} label="Link (optional)" value={c.link} onChange={(v) => certs.patch(c.id, { link: v })} />
              </div>
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => certs.add(newCertification())}>
            <Plus className="mr-1 h-4 w-4" /> Add certification
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="languages">
        <Trigger k="languages">Languages ({langs.items.length})</Trigger>
        <AccordionContent className="space-y-3 px-1">
          {langs.items.map((l, i) => (
            <ItemCard
              key={l.id}
              title={l.name || 'New language'}
              onUp={i > 0 ? () => langs.shift(i, -1) : undefined}
              onDown={i < langs.items.length - 1 ? () => langs.shift(i, 1) : undefined}
              onDelete={() => langs.remove(l.id)}
            >
              <div className="grid grid-cols-2 gap-3">
                <Field id={`l-name-${l.id}`} label="Language" value={l.name} onChange={(v) => langs.patch(l.id, { name: v })} />
                <Field id={`l-level-${l.id}`} label="Level" value={l.level} onChange={(v) => langs.patch(l.id, { level: v })} placeholder="Fluent" />
              </div>
            </ItemCard>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => langs.add(newLanguage())}>
            <Plus className="mr-1 h-4 w-4" /> Add language
          </Button>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="order">
        <Trigger>Section order</Trigger>
        <AccordionContent className="px-1">
          <SectionOrder />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function SectionOrder() {
  const { active, update } = useResumeStore();
  const order = active.settings.order;
  return (
    <ul className="space-y-1">
      {order.map((k, i) => (
        <li key={k} className="flex items-center gap-2 rounded border px-2 py-1 text-sm">
          <span className="flex-1">{SECTION_LABELS[k]}</span>
          <Switch
            checked={active.settings.sections[k]}
            onCheckedChange={(c) => update((r) => void (r.settings.sections[k] = c))}
            aria-label={`Show ${SECTION_LABELS[k]}`}
          />
          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={i === 0} onClick={() => update((r) => void (r.settings.order = move(r.settings.order, i, -1)))} aria-label={`Move ${SECTION_LABELS[k]} up`}>
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={i === order.length - 1} onClick={() => update((r) => void (r.settings.order = move(r.settings.order, i, 1)))} aria-label={`Move ${SECTION_LABELS[k]} down`}>
            <ArrowDown className="h-4 w-4" />
          </Button>
        </li>
      ))}
    </ul>
  );
}
