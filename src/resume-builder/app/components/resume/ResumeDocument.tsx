import './resume.css';
import type { CSSProperties, ReactNode } from 'react';
import type { Resume, SectionKey, TemplateId } from '@/lib/resume/types';
import { SECTION_LABELS } from '@/lib/resume/types';
import { contactParts, displayUrl, formatMonth, formatRange, hrefFor, nonEmpty, visibleSections } from '@/lib/resume/format';

// The printed resume. Sizes are in pt/mm so the screen preview and the PDF
// (browser print) match. Every template reads the same Resume object.

export const TEMPLATES: { id: TemplateId; name: string; note: string }[] = [
  { id: 'classic', name: 'Classic', note: 'Centred header, serif. Safe for any industry.' },
  { id: 'modern', name: 'Modern', note: 'Sidebar for skills and contact.' },
  { id: 'minimal', name: 'Minimal', note: 'Quiet, lots of white space.' },
  { id: 'executive', name: 'Executive', note: 'Strong header for senior roles.' },
  { id: 'compact', name: 'Compact', note: 'Fits more on one page.' },
];

export const ACCENTS = ['#ea580c', '#1d4ed8', '#0f766e', '#7c3aed', '#be123c', '#334155', '#111827'];

interface Props {
  resume: Resume;
  /** Print mode drops the on-screen page frame. */
  print?: boolean;
}

export function ResumeDocument({ resume, print = false }: Props) {
  const t = resume.settings.template;
  const accent = resume.settings.accent;
  const base: CSSProperties = {
    width: '210mm',
    minHeight: print ? undefined : '297mm',
    padding: print ? 0 : t === 'compact' ? '10mm 12mm' : '14mm 16mm',
    background: '#fff',
    color: '#1f2937',
    fontFamily: FONTS[t],
    fontSize: t === 'compact' ? '9pt' : '10pt',
    lineHeight: 1.4,
    boxSizing: 'border-box',
    ['--accent' as string]: accent,
  };
  return (
    <div className="resume-doc" data-template={t} style={base}>
      {t === 'modern' ? <Modern r={resume} /> : <SingleColumn r={resume} t={t} />}
    </div>
  );
}

const FONTS: Record<TemplateId, string> = {
  classic: 'Georgia, "Times New Roman", serif',
  modern: 'Inter, "Helvetica Neue", Arial, sans-serif',
  minimal: '"Helvetica Neue", Arial, sans-serif',
  executive: 'Garamond, Georgia, serif',
  compact: 'Arial, "Helvetica Neue", sans-serif',
};

// ---------------- single-column templates ----------------

function SingleColumn({ r, t }: { r: Resume; t: TemplateId }) {
  const sections = visibleSections(r);
  const contact = contactParts(r);
  const accent = r.settings.accent;

  const header =
    t === 'executive' ? (
      <header style={{ borderTop: `6pt solid ${accent}`, paddingTop: '8pt', marginBottom: '10pt' }}>
        <h1 style={{ fontSize: '24pt', margin: 0, letterSpacing: '0.5pt', color: '#111827' }}>{r.basics.name || 'Your Name'}</h1>
        {r.basics.title && <div style={{ fontSize: '12pt', color: accent, marginTop: '2pt', fontStyle: 'italic' }}>{r.basics.title}</div>}
        <ContactLine items={contact} style={{ marginTop: '6pt', color: '#4b5563' }} />
      </header>
    ) : t === 'minimal' ? (
      <header style={{ marginBottom: '14pt' }}>
        <h1 style={{ fontSize: '20pt', margin: 0, fontWeight: 300, color: '#111827' }}>{r.basics.name || 'Your Name'}</h1>
        {r.basics.title && <div style={{ fontSize: '11pt', color: '#6b7280', marginTop: '2pt' }}>{r.basics.title}</div>}
        <ContactLine items={contact} style={{ marginTop: '6pt', color: '#6b7280' }} />
      </header>
    ) : t === 'compact' ? (
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12pt', borderBottom: `1.5pt solid ${accent}`, paddingBottom: '4pt', marginBottom: '6pt' }}>
        <div>
          <h1 style={{ fontSize: '16pt', margin: 0, color: '#111827' }}>{r.basics.name || 'Your Name'}</h1>
          {r.basics.title && <div style={{ fontSize: '10pt', color: accent, fontWeight: 600 }}>{r.basics.title}</div>}
        </div>
        <ContactLine items={contact} style={{ textAlign: 'right', color: '#4b5563', maxWidth: '60%' }} />
      </header>
    ) : (
      <header style={{ textAlign: 'center', marginBottom: '10pt' }}>
        <h1 style={{ fontSize: '22pt', margin: 0, color: '#111827', letterSpacing: '0.5pt' }}>{r.basics.name || 'Your Name'}</h1>
        {r.basics.title && <div style={{ fontSize: '11.5pt', color: '#374151', marginTop: '2pt' }}>{r.basics.title}</div>}
        <ContactLine items={contact} style={{ marginTop: '5pt', color: '#4b5563', justifyContent: 'center' }} />
      </header>
    );

  return (
    <>
      {header}
      {sections.map((k) => (
        <Section key={k} title={SECTION_LABELS[k]} t={t} accent={accent}>
          <SectionBody r={r} k={k} t={t} />
        </Section>
      ))}
    </>
  );
}

function Section({ title, t, accent, children }: { title: string; t: TemplateId; accent: string; children: ReactNode }) {
  if (t === 'minimal') {
    return (
      <section className="resume-section" style={{ display: 'grid', gridTemplateColumns: '28mm 1fr', gap: '6mm', marginBottom: '10pt' }}>
        <h2 style={{ fontSize: '8.5pt', textTransform: 'uppercase', letterSpacing: '1pt', color: accent, margin: '2pt 0 0', fontWeight: 600 }}>{title}</h2>
        <div>{children}</div>
      </section>
    );
  }
  const titleStyle: CSSProperties =
    t === 'executive'
      ? { fontSize: '12pt', color: '#111827', borderLeft: `3pt solid ${accent}`, paddingLeft: '6pt', margin: '0 0 5pt' }
      : t === 'compact'
        ? { fontSize: '9.5pt', textTransform: 'uppercase', letterSpacing: '0.6pt', color: accent, margin: '0 0 3pt' }
        : { fontSize: '10.5pt', textTransform: 'uppercase', letterSpacing: '1pt', color: accent, borderBottom: '0.75pt solid #d1d5db', paddingBottom: '2pt', margin: '0 0 5pt' };
  return (
    <section className="resume-section" style={{ marginBottom: t === 'compact' ? '6pt' : '10pt' }}>
      <h2 style={titleStyle}>{title}</h2>
      {children}
    </section>
  );
}

function SectionBody({ r, k, t }: { r: Resume; k: SectionKey; t: TemplateId }) {
  const gap = t === 'compact' ? '4pt' : '7pt';
  switch (k) {
    case 'summary':
      return <p style={{ margin: 0 }}>{r.basics.summary}</p>;
    case 'experience':
      return (
        <>
          {r.experience
            .filter((e) => e.company || e.role)
            .map((e) => (
              <Entry
                key={e.id}
                gap={gap}
                title={e.role}
                subtitle={[e.company, e.location].filter(Boolean).join(' · ')}
                right={formatRange(e.start, e.end, e.current)}
                bullets={nonEmpty(e.bullets)}
              />
            ))}
        </>
      );
    case 'projects':
      return (
        <>
          {r.projects
            .filter((p) => p.name)
            .map((p) => (
              <Entry
                key={p.id}
                gap={gap}
                title={p.name}
                subtitle={p.description}
                right={p.link ? <a href={hrefFor(p.link)} style={{ color: 'inherit' }}>{displayUrl(p.link)}</a> : ''}
                bullets={nonEmpty(p.bullets)}
              />
            ))}
        </>
      );
    case 'education':
      return (
        <>
          {r.education
            .filter((e) => e.institution || e.degree)
            .map((e) => (
              <Entry
                key={e.id}
                gap={gap}
                title={[e.degree, e.field].filter(Boolean).join(', ') || e.institution}
                subtitle={[e.degree || e.field ? e.institution : '', e.grade].filter(Boolean).join(' · ')}
                right={formatRange(e.start, e.end)}
                bullets={[]}
              />
            ))}
        </>
      );
    case 'skills':
      return (
        <div style={{ display: 'grid', gridTemplateColumns: t === 'compact' ? '1fr 1fr' : '1fr', gap: '2pt 12pt' }}>
          {r.skills
            .filter((g) => g.items.length)
            .map((g) => (
              <div key={g.id}>
                {g.name && <strong>{g.name}: </strong>}
                {g.items.join(', ')}
              </div>
            ))}
        </div>
      );
    case 'certifications':
      return (
        <>
          {r.certifications
            .filter((c) => c.name)
            .map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8pt' }}>
                <span>
                  <strong>{c.name}</strong>
                  {c.issuer ? ` · ${c.issuer}` : ''}
                </span>
                <span style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>{formatMonth(c.date)}</span>
              </div>
            ))}
        </>
      );
    case 'languages':
      return <div>{r.languages.filter((l) => l.name).map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(' · ')}</div>;
  }
}

function Entry({ title, subtitle, right, bullets, gap }: { title: string; subtitle: string; right: ReactNode; bullets: string[]; gap: string }) {
  return (
    <div className="resume-entry" style={{ marginBottom: gap }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8pt', alignItems: 'baseline' }}>
        <strong style={{ color: '#111827' }}>{title}</strong>
        <span style={{ color: '#6b7280', whiteSpace: 'nowrap', fontSize: '0.92em' }}>{right}</span>
      </div>
      {subtitle && <div style={{ color: '#4b5563', fontStyle: 'italic' }}>{subtitle}</div>}
      {bullets.length > 0 && (
        <ul style={{ margin: '2pt 0 0', paddingLeft: '12pt', listStyle: 'disc' }}>
          {bullets.map((b, i) => (
            <li key={i} style={{ marginBottom: '1pt' }}>
              {b}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ContactLine({ items, style }: { items: { label: string; href?: string }[]; style?: CSSProperties }) {
  if (!items.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2pt 10pt', fontSize: '0.92em', ...style }}>
      {items.map((c) =>
        c.href ? (
          <a key={c.label} href={c.href} style={{ color: 'inherit', textDecoration: 'none' }}>
            {c.label}
          </a>
        ) : (
          <span key={c.label}>{c.label}</span>
        ),
      )}
    </div>
  );
}

// ---------------- two-column template ----------------

function Modern({ r }: { r: Resume }) {
  const accent = r.settings.accent;
  const sections = visibleSections(r);
  const side: SectionKey[] = ['skills', 'languages', 'certifications'];
  const mainKeys = sections.filter((k) => !side.includes(k));
  const sideKeys = sections.filter((k) => side.includes(k));
  const contact = contactParts(r);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '58mm 1fr', gap: '8mm' }}>
      <aside style={{ background: `${accent}12`, borderRadius: '3pt', padding: '8pt', alignSelf: 'start' }}>
        <h1 style={{ fontSize: '18pt', margin: 0, color: '#111827', lineHeight: 1.15 }}>{r.basics.name || 'Your Name'}</h1>
        {r.basics.title && <div style={{ color: accent, fontWeight: 600, marginTop: '3pt' }}>{r.basics.title}</div>}
        {contact.length > 0 && (
          <div style={{ marginTop: '8pt', display: 'grid', gap: '2pt', fontSize: '0.9em', wordBreak: 'break-word' }}>
            {contact.map((c) => (c.href ? <a key={c.label} href={c.href} style={{ color: '#374151', textDecoration: 'none' }}>{c.label}</a> : <span key={c.label}>{c.label}</span>))}
          </div>
        )}
        {sideKeys.map((k) => (
          <section key={k} className="resume-section" style={{ marginTop: '10pt' }}>
            <h2 style={{ fontSize: '9.5pt', textTransform: 'uppercase', letterSpacing: '1pt', color: accent, margin: '0 0 3pt' }}>{SECTION_LABELS[k]}</h2>
            {k === 'skills' ? (
              r.skills
                .filter((g) => g.items.length)
                .map((g) => (
                  <div key={g.id} style={{ marginBottom: '4pt' }}>
                    {g.name && <div style={{ fontWeight: 600 }}>{g.name}</div>}
                    <div>{g.items.join(', ')}</div>
                  </div>
                ))
            ) : k === 'languages' ? (
              r.languages.filter((l) => l.name).map((l) => <div key={l.id}>{l.name}{l.level ? ` — ${l.level}` : ''}</div>)
            ) : (
              r.certifications.filter((c) => c.name).map((c) => (
                <div key={c.id} style={{ marginBottom: '3pt' }}>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <div style={{ color: '#6b7280' }}>{[c.issuer, formatMonth(c.date)].filter(Boolean).join(' · ')}</div>
                </div>
              ))
            )}
          </section>
        ))}
      </aside>
      <main>
        {mainKeys.map((k) => (
          <Section key={k} title={SECTION_LABELS[k]} t="modern" accent={accent}>
            <SectionBody r={r} k={k} t="modern" />
          </Section>
        ))}
      </main>
    </div>
  );
}
