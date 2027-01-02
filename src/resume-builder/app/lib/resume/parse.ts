// Heuristic resume parser: plain text in, structured Resume out.
// Used when the AI parser is not configured or not reachable, and as a
// fallback if the AI call fails. Anything it is unsure of is left blank.

import type { Resume, SectionKey } from './types';
import {
  emptyResume,
  newCertification,
  newEducation,
  newExperience,
  newLanguage,
  newProject,
  newSkillGroup,
} from './factory';

type Bucket = SectionKey | 'header' | 'ignore';

const HEADINGS: [Bucket, RegExp][] = [
  ['summary', /^(professional\s+)?(summary|profile|objective|about( me)?|career objective|professional profile)$/i],
  ['experience', /^((work|professional|employment)\s+)?(experience|history)$|^employment$|^work$|^career history$/i],
  ['education', /^(education|academic(s| background| qualifications)?|qualifications)$/i],
  ['projects', /^(personal |key |academic )?projects$/i],
  ['skills', /^((key|technical|core)\s+)?(skills|competencies|expertise|skills & tools|tools)$|^skills and tools$/i],
  ['certifications', /^(certifications?|licen[cs]es( & certifications)?|courses|certificates?)$/i],
  ['languages', /^languages?( known)?$/i],
  ['ignore', /^(references|hobbies|interests|declaration|personal details)$/i],
];

const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', sept: '09', oct: '10', nov: '11', dec: '12',
};

const DATE_TOKEN = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}[/.-]\d{4}|\d{4})`;
const RANGE_RE = new RegExp(
  String.raw`(${DATE_TOKEN})\s*(?:-|–|—|to|until)\s*(${DATE_TOKEN}|present|current|now|till date|today)`,
  'i',
);

export function toYearMonth(token: string): string {
  const t = token.trim().toLowerCase();
  let m = /^([a-z]+)\.?\s+(\d{4})$/.exec(t);
  if (m && MONTHS[m[1].slice(0, 3)]) return `${m[2]}-${MONTHS[m[1].slice(0, 3)]}`;
  m = /^(\d{1,2})[/.-](\d{4})$/.exec(t);
  if (m) return `${m[2]}-${m[1].padStart(2, '0')}`;
  m = /^(\d{4})$/.exec(t);
  if (m) return `${m[1]}-01`;
  return '';
}

const BULLET_RE = /^\s*(?:[•●▪◦‣∙·\-–*]|\d+[.)])\s+/;

function headingFor(line: string): Bucket | null {
  const clean = line.replace(/[:\s]+$/, '').trim();
  if (!clean || clean.length > 40) return null;
  for (const [bucket, re] of HEADINGS) if (re.test(clean)) return bucket;
  return null;
}

export function parseResumeText(text: string): Resume {
  const r = emptyResume('Imported resume');
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+$/g, ''))
    .filter((l, i, a) => !(l.trim() === '' && a[i - 1]?.trim() === ''));

  // ---------- contact details from anywhere ----------
  const all = lines.join('\n');
  const email = /[\w.+-]+@[\w-]+(\.[\w-]+)+/.exec(all);
  if (email) r.basics.email = email[0];
  const phone = /(\+?\d[\d\s().-]{8,16}\d)/.exec(all.replace(RANGE_RE, ''));
  if (phone && phone[1].replace(/\D/g, '').length >= 10) r.basics.phone = phone[1].trim();
  const linkedin = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/[^\s|,]+/i.exec(all);
  if (linkedin) r.basics.linkedin = linkedin[0];
  const github = /(?:https?:\/\/)?github\.com\/[^\s|,]+/i.exec(all);
  if (github) r.basics.github = github[0];

  // ---------- split into sections ----------
  const buckets: Record<Bucket, string[]> = {
    header: [], summary: [], experience: [], education: [], projects: [],
    skills: [], certifications: [], languages: [], ignore: [],
  };
  let current: Bucket = 'header';
  for (const line of lines) {
    const h = headingFor(line);
    if (h) {
      current = h;
      continue;
    }
    buckets[current].push(line);
  }

  // ---------- header: name, title, location ----------
  const contactish = (l: string) =>
    /@|linkedin|github|https?:|www\.|\+?\d[\d\s-]{7,}/i.test(l);
  const headerLines = buckets.header.map((l) => l.trim()).filter(Boolean);
  const nameLine = headerLines.find((l) => !contactish(l) && l.split(/\s+/).length <= 5 && /^[A-Za-z][A-Za-z .'-]+$/.test(l));
  if (nameLine) r.basics.name = titleCaseName(nameLine);
  const rest = headerLines.filter((l) => l !== nameLine);
  const titleLine = rest.find((l) => !contactish(l) && l.length <= 60 && !l.includes(','));
  if (titleLine) r.basics.title = titleLine;
  for (const l of headerLines) {
    for (const part of l.split(/\s*[|•·]\s*/)) {
      if (!contactish(part) && /^[A-Z][a-zA-Z .]+,\s*[A-Z][a-zA-Z .]+$/.test(part.trim()) && part.length < 40) {
        r.basics.location = part.trim();
      }
    }
  }
  // Long header text with no summary heading is usually the summary.
  const longHeader = rest.filter((l) => l !== titleLine && !contactish(l) && l.split(/\s+/).length > 12);
  r.basics.summary = joinParagraph(buckets.summary.length ? buckets.summary : longHeader);

  // ---------- experience ----------
  r.experience = parseDatedBlocks(buckets.experience).map((b) => {
    const e = newExperience();
    const [a, c] = splitRoleCompany(b.heading);
    e.role = a;
    e.company = c;
    e.location = b.location;
    e.start = b.start;
    e.end = b.end;
    e.current = b.current;
    e.bullets = b.bullets;
    return e;
  });

  // ---------- education ----------
  r.education = parseDatedBlocks(buckets.education).map((b) => {
    const e = newEducation();
    const text = [b.heading, ...b.bullets].join(' | ');
    const degree = /(b\.?\s?tech|m\.?\s?tech|b\.?e\.?|m\.?e\.?|b\.?sc|m\.?sc|b\.?com|m\.?com|b\.?a\.?|m\.?a\.?|bba|mba|pgdm|pgd[a-z]*|ph\.?d|bachelor[^|,]*|master[^|,]*|diploma[^|,]*|b\.?des|m\.?des|llb|llm|mbbs|b\.?pharm|m\.?pharm|class (x|xii|10|12)[^|,]*)/i.exec(text);
    if (degree) e.degree = degree[0].trim();
    const inst = [b.heading, ...b.bullets].find((l) => /(university|institute|college|school|iit|iim|nit|academy)/i.test(l));
    e.institution = (inst ?? b.heading).replace(degree?.[0] ?? '', '').replace(/^[\s,|–-]+|[\s,|–-]+$/g, '');
    const field = /\b(?:in|of)\s+([A-Z][A-Za-z &]+)/.exec(e.degree);
    if (field) e.field = field[1].trim();
    const grade = /(cgpa|gpa|percentage|grade)[:\s]*([\d.]+%?(\s*\/\s*\d+)?)|(\d{2}(\.\d+)?%)/i.exec(text);
    if (grade) e.grade = grade[0].trim();
    e.start = b.start;
    e.end = b.end;
    return e;
  }).filter((e) => e.institution || e.degree);

  // ---------- skills ----------
  const skillLines = buckets.skills.map((l) => l.replace(BULLET_RE, '').trim()).filter(Boolean);
  for (const l of skillLines) {
    const m = /^([A-Za-z &/]{2,30}):\s*(.+)$/.exec(l);
    const g = newSkillGroup(m ? m[1].trim() : '');
    g.items = splitList(m ? m[2] : l);
    if (g.items.length) r.skills.push(g);
  }
  // merge unnamed groups into one
  const unnamed = r.skills.filter((g) => !g.name);
  if (unnamed.length > 1) {
    const merged = newSkillGroup('');
    merged.items = Array.from(new Set(unnamed.flatMap((g) => g.items)));
    r.skills = [...r.skills.filter((g) => g.name), merged];
  }

  // ---------- projects ----------
  r.projects = groupByLeadLine(buckets.projects).map(({ head, body }) => {
    const p = newProject();
    const link = /(https?:\/\/\S+|github\.com\/\S+)/i.exec(head + ' ' + body.join(' '));
    p.name = head.replace(link?.[0] ?? '', '').replace(/[|–-]\s*$/, '').trim();
    if (link) p.link = link[0];
    p.bullets = body.map((l) => l.replace(BULLET_RE, '').trim()).filter(Boolean);
    return p;
  });

  // ---------- certifications ----------
  r.certifications = buckets.certifications
    .map((l) => l.replace(BULLET_RE, '').trim())
    .filter(Boolean)
    .map((l) => {
      const c = newCertification();
      const date = new RegExp(DATE_TOKEN, 'i').exec(l);
      if (date) c.date = toYearMonth(date[0]);
      const parts = l.replace(date?.[0] ?? '', '').split(/\s+[-–|,]\s+|\s*\|\s*/).map((s) => s.trim().replace(/^[,;–-]+|[,;–-]+$/g, '').trim()).filter(Boolean);
      c.name = parts[0] ?? l;
      c.issuer = parts[1] ?? '';
      return c;
    });

  // ---------- languages ----------
  r.languages = splitList(buckets.languages.join(', ')).map((l) => {
    const x = newLanguage();
    const m = /^([^(\-–:]+)[(\-–:]\s*([^)]+)\)?$/.exec(l);
    x.name = (m ? m[1] : l).trim();
    x.level = m ? m[2].trim() : '';
    return x;
  });

  return r;
}

// ---------------- helpers ----------------

interface DatedBlock {
  heading: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string[];
}

/**
 * Experience and education are usually written as a header line (role,
 * company, dates) followed by bullets. A new block starts at a line that
 * holds a date range, or at a non-bullet line after bullets.
 */
function parseDatedBlocks(lines: string[]): DatedBlock[] {
  const blocks: DatedBlock[] = [];
  let cur: DatedBlock | null = null;
  let pendingHeads: string[] = [];
  const start = (heading: string) => {
    cur = { heading, location: '', start: '', end: '', current: false, bullets: [] };
    blocks.push(cur);
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const isBullet = BULLET_RE.test(raw);
    const range = RANGE_RE.exec(line);

    if (range) {
      const rest = line.replace(range[0], '').replace(/[|,–—-]\s*$/, '').replace(/^\s*[|,–—-]/, '').trim();
      const heads = [...pendingHeads, rest].filter(Boolean);
      // If the previous block has no bullets yet and no dates, this date belongs to it.
      const prev = cur as DatedBlock | null;
      if (prev && !prev.start && prev.bullets.length === 0 && pendingHeads.length === 0) {
        if (rest) prev.heading = [prev.heading, rest].join(' | ');
      } else {
        start(heads.join(' | '));
      }
      const target = blocks[blocks.length - 1];
      target.start = toYearMonth(range[1]);
      const endTok = range[2].toLowerCase();
      target.current = /present|current|now|till|today/.test(endTok);
      target.end = target.current ? '' : toYearMonth(range[2]);
      pendingHeads = [];
      continue;
    }

    if (isBullet) {
      if (!cur) start(pendingHeads.join(' | '));
      if (pendingHeads.length && cur && cur.bullets.length === 0 && !cur.heading) {
        cur.heading = pendingHeads.join(' | ');
      }
      pendingHeads = [];
      (cur as DatedBlock).bullets.push(line.replace(BULLET_RE, '').trim());
      continue;
    }

    // plain line
    if (cur && cur.bullets.length > 0 && line.split(/\s+/).length > 10) {
      // wrapped continuation of the previous bullet
      cur.bullets[cur.bullets.length - 1] += ` ${line}`;
    } else if (cur && cur.bullets.length === 0 && cur.start && pendingHeads.length === 0) {
      // a second header line under the dated one (company or location)
      if (/^[A-Z][a-zA-Z .]+,\s*[A-Z][a-zA-Z .]+$/.test(line) && line.length < 40) cur.location = line;
      else cur.heading = [cur.heading, line].filter(Boolean).join(' | ');
    } else {
      pendingHeads.push(line);
    }
  }
  if (pendingHeads.length) start(pendingHeads.join(' | '));
  return blocks.filter((b) => b.heading || b.bullets.length);
}

function splitRoleCompany(heading: string): [string, string] {
  const parts = heading.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return [parts[0], parts[1]];
  const at = /^(.+?)\s+(?:at|@)\s+(.+)$/i.exec(heading);
  if (at) return [at[1].trim(), at[2].trim()];
  const dash = heading.split(/\s+[–—-]\s+|,\s+/);
  if (dash.length >= 2) return [dash[0].trim(), dash.slice(1).join(', ').trim()];
  return [heading.trim(), ''];
}

function groupByLeadLine(lines: string[]): { head: string; body: string[] }[] {
  const out: { head: string; body: string[] }[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (!BULLET_RE.test(raw) || out.length === 0) {
      if (BULLET_RE.test(raw) && out.length === 0) out.push({ head: line.replace(BULLET_RE, ''), body: [] });
      else out.push({ head: line, body: [] });
    } else {
      out[out.length - 1].body.push(line);
    }
  }
  return out;
}

function splitList(s: string): string[] {
  return s
    .split(/\s*[,;•·|]\s*|\s{3,}/)
    .map((x) => x.replace(BULLET_RE, '').replace(/\.$/, '').trim())
    .filter((x) => x && x.length < 50);
}

function joinParagraph(lines: string[]): string {
  return lines
    .map((l) => l.replace(BULLET_RE, '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function titleCaseName(s: string): string {
  if (s !== s.toUpperCase()) return s.trim();
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
