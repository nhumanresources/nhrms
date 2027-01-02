import type { Resume, SectionKey } from './types';
import { SECTION_LABELS } from './types';
import { contactParts, formatMonth, formatRange, nonEmpty, visibleSections } from './format';

const slug = (s: string) =>
  (s || 'resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'resume';

export const fileBase = (r: Resume) => `${slug(r.basics.name)}-resume`;

export function download(filename: string, data: Blob | string, type = 'text/plain') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------- plain text ----------------

export function toPlainText(r: Resume): string {
  const out: string[] = [];
  const b = r.basics;
  if (b.name) out.push(b.name.toUpperCase());
  if (b.title) out.push(b.title);
  const contact = contactParts(r).map((c) => c.label);
  if (contact.length) out.push(contact.join(' | '));

  for (const k of visibleSections(r)) {
    out.push('', SECTION_LABELS[k].toUpperCase());
    out.push(...sectionLines(r, k, (s) => s));
  }
  return out.join('\n').trim() + '\n';
}

function sectionLines(r: Resume, k: SectionKey, esc: (s: string) => string): string[] {
  const out: string[] = [];
  switch (k) {
    case 'summary':
      out.push(esc(r.basics.summary));
      break;
    case 'experience':
      for (const e of r.experience.filter((x) => x.company || x.role)) {
        out.push(esc([e.role, e.company].filter(Boolean).join(', ') + (e.location ? ` (${e.location})` : '')) + ` — ${formatRange(e.start, e.end, e.current)}`);
        for (const bl of nonEmpty(e.bullets)) out.push(`• ${esc(bl)}`);
      }
      break;
    case 'education':
      for (const e of r.education.filter((x) => x.institution || x.degree)) {
        const deg = [e.degree, e.field].filter(Boolean).join(', ');
        out.push(esc([deg, e.institution].filter(Boolean).join(' — ')) + (e.end || e.start ? ` (${formatRange(e.start, e.end)})` : '') + (e.grade ? ` · ${esc(e.grade)}` : ''));
      }
      break;
    case 'projects':
      for (const p of r.projects.filter((x) => x.name)) {
        out.push(esc(p.name) + (p.link ? ` — ${p.link}` : ''));
        if (p.description) out.push(esc(p.description));
        for (const bl of nonEmpty(p.bullets)) out.push(`• ${esc(bl)}`);
      }
      break;
    case 'skills':
      for (const g of r.skills.filter((x) => x.items.length)) {
        out.push((g.name ? `${esc(g.name)}: ` : '') + esc(g.items.join(', ')));
      }
      break;
    case 'certifications':
      for (const c of r.certifications.filter((x) => x.name)) {
        out.push(esc([c.name, c.issuer, formatMonth(c.date)].filter(Boolean).join(' — ')));
      }
      break;
    case 'languages':
      out.push(esc(r.languages.filter((l) => l.name).map((l) => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ')));
      break;
  }
  return out;
}

// ---------------- JSON ----------------

export function toJson(r: Resume): string {
  return JSON.stringify({ format: 'nhrms-resume', version: 1, resume: r }, null, 2);
}

// ---------------- LaTeX ----------------

export function texEscape(s: string): string {
  return s
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/–/g, '--')
    .replace(/—/g, '---');
}

export function toLatex(r: Resume): string {
  const e = texEscape;
  const b = r.basics;
  const contact = contactParts(r)
    .map((c) => (c.href && !c.href.startsWith('tel:') ? `\\href{${c.href.replace(/([%#])/g, '\\$1')}}{${e(c.label)}}` : e(c.label)))
    .join(' \\quad ');
  const body: string[] = [];
  for (const k of visibleSections(r)) {
    body.push(`\\section*{${SECTION_LABELS[k]}}`);
    switch (k) {
      case 'summary':
        body.push(e(b.summary));
        break;
      case 'experience':
        for (const x of r.experience.filter((y) => y.company || y.role)) {
          body.push(`\\textbf{${e(x.role)}}${x.company ? `, ${e(x.company)}` : ''}${x.location ? ` \\textit{(${e(x.location)})}` : ''} \\hfill ${e(formatRange(x.start, x.end, x.current))}`);
          const bl = nonEmpty(x.bullets);
          if (bl.length) body.push('\\begin{itemize}', ...bl.map((t) => `  \\item ${e(t)}`), '\\end{itemize}');
          else body.push('');
        }
        break;
      default:
        body.push(...sectionLines(r, k, e).map((l) => (l.startsWith('• ') ? `\\textbullet\\ ${l.slice(2)}\\\\` : `${l}\\\\`)));
    }
    body.push('');
  }
  return `\\documentclass[10pt]{article}
\\usepackage[a4paper,margin=1.8cm]{geometry}
\\usepackage[hidelinks]{hyperref}
\\usepackage{enumitem}
\\setlist[itemize]{leftmargin=1.2em,itemsep=1pt,topsep=2pt}
\\usepackage{titlesec}
\\titleformat{\\section}{\\large\\bfseries}{}{0em}{}[\\titlerule]
\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\begin{document}
{\\LARGE\\bfseries ${e(b.name)}}\\\\[2pt]
${b.title ? `{\\large ${e(b.title)}}\\\\[4pt]` : ''}
${contact}

${body.join('\n')}
\\end{document}
`;
}

// ---------------- Word (.docx) ----------------

export async function toDocx(r: Resume): Promise<Blob> {
  const d = await import('docx');
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, BorderStyle, AlignmentType, TabStopType } = d;
  const b = r.basics;
  const children: InstanceType<typeof Paragraph>[] = [];
  const RIGHT = 9600;

  children.push(new Paragraph({ children: [new TextRun({ text: b.name || 'Your name', bold: true, size: 36 })] }));
  if (b.title) children.push(new Paragraph({ children: [new TextRun({ text: b.title, size: 24, color: '444444' })] }));
  const contact = contactParts(r).map((c) => c.label).join('  |  ');
  if (contact) children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: contact, size: 18, color: '555555' })] }));

  const heading = (t: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BBBBBB', space: 2 } },
      children: [new TextRun({ text: t.toUpperCase(), bold: true, size: 22, color: r.settings.accent.replace('#', '') })],
    });
  const line = (left: string, right = '', bold = true) =>
    new Paragraph({
      tabStops: [{ type: TabStopType.RIGHT, position: RIGHT }],
      spacing: { before: 100 },
      children: [new TextRun({ text: left, bold, size: 21 }), ...(right ? [new TextRun({ text: `\t${right}`, size: 19, color: '555555' })] : [])],
    });
  const bullet = (t: string) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: t, size: 20 })] });
  const text = (t: string) => new Paragraph({ children: [new TextRun({ text: t, size: 20 })] });

  for (const k of visibleSections(r)) {
    children.push(heading(SECTION_LABELS[k]));
    if (k === 'experience') {
      for (const x of r.experience.filter((y) => y.company || y.role)) {
        children.push(line([x.role, x.company].filter(Boolean).join(', ') + (x.location ? ` · ${x.location}` : ''), formatRange(x.start, x.end, x.current)));
        for (const t of nonEmpty(x.bullets)) children.push(bullet(t));
      }
    } else if (k === 'projects') {
      for (const p of r.projects.filter((y) => y.name)) {
        children.push(line(p.name, p.link));
        if (p.description) children.push(text(p.description));
        for (const t of nonEmpty(p.bullets)) children.push(bullet(t));
      }
    } else if (k === 'education') {
      for (const x of r.education.filter((y) => y.institution || y.degree)) {
        children.push(line([x.degree, x.field].filter(Boolean).join(', ') || x.institution, formatRange(x.start, x.end)));
        const sub = [x.degree ? x.institution : '', x.grade].filter(Boolean).join(' · ');
        if (sub) children.push(text(sub));
      }
    } else {
      for (const l of sectionLines(r, k, (s) => s)) children.push(text(l));
    }
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri' } } } },
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children }],
  });
  void AlignmentType;
  return Packer.toBlob(doc);
}
