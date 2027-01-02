import type { Resume } from './types';
import { canonicalSkill, extractKeywords, SKILL_TERMS } from './skills';
import { resumeText } from './check';

export type JobSource = 'nhrms' | 'remotive' | 'arbeitnow';

export interface Job {
  id: string;
  source: JobSource;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  /** Plain text */
  description: string;
  salary: string;
  postedAt: string;
  tags: string[];
  /** nHRMS jobs only: questions the hiring team asks every applicant */
  questions?: string[];
  /** Zoho Recruit openings: required experience, e.g. "5+ years" */
  experience?: string;
}

export interface JobMatch {
  job: Job;
  score: number;
  matched: string[];
  gaps: string[];
  reasons: string[];
}

const STOP = new Set(['and', 'of', 'the', 'a', 'an', 'for', 'to', 'in', 'at', 'with', 'senior', 'junior', 'sr', 'jr', 'lead', 'i', 'ii', 'iii', 'remote', 'm/f/d', 'w/m/d', '-', '–']);

const titleTokens = (s: string) =>
  s
    .toLowerCase()
    .replace(/[()/,|]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w));

/** Skills the person has: listed skills plus vocabulary terms found anywhere on the resume. */
export function profileSkills(r: Resume): string[] {
  const listed = r.skills.flatMap((g) => g.items).map(canonicalSkill);
  const found = extractKeywords(resumeText(r), listed);
  return Array.from(new Set([...listed, ...found]));
}

export function matchJob(r: Resume, job: Job, skills = profileSkills(r)): JobMatch {
  const jobText = `${job.title}\n${job.tags.join(', ')}\n${job.description}`;
  // Feed tags are free-form ("full-time", "hr"); only known skills count.
  const known = new Set([...SKILL_TERMS.map(canonicalSkill), ...skills]);
  const tagSkills = job.tags.map(canonicalSkill).filter((t) => known.has(t));
  const jobSkills = Array.from(new Set([...extractKeywords(jobText, skills), ...tagSkills]));
  const have = new Set(skills);
  const matched = jobSkills.filter((s) => have.has(s));
  const gaps = jobSkills.filter((s) => !have.has(s));

  const wanted = titleTokens(job.title);
  const mine = new Set(
    [r.basics.title, ...r.experience.map((e) => e.role)].flatMap(titleTokens),
  );
  const titleHit = wanted.length ? wanted.filter((w) => mine.has(w)).length / wanted.length : 0;

  const skillScore = jobSkills.length ? matched.length / jobSkills.length : 0;
  // A job that names few skills we recognise should not rank high from one or
  // two overlaps (e.g. an engineering role that mentions "manufacturing" once).
  const confidence = Math.min(1, jobSkills.length / 5);
  const raw = jobSkills.length
    ? 0.65 * skillScore * (0.25 + 0.75 * confidence) + 0.35 * titleHit
    : 0.8 * titleHit;
  const score = Math.max(0, Math.min(100, Math.round(raw * 100)));

  const reasons: string[] = [];
  if (matched.length) reasons.push(`You show ${matched.length} of the ${jobSkills.length} skills this role mentions.`);
  if (titleHit >= 0.5) reasons.push(`Your titles are close to “${job.title}”.`);
  else if (titleHit > 0) reasons.push(`Your titles partly overlap with “${job.title}”.`);
  if (gaps.length) reasons.push(`Not on your resume yet: ${gaps.slice(0, 5).join(', ')}${gaps.length > 5 ? '…' : ''}.`);
  if (!jobSkills.length && !titleHit) reasons.push('This listing names few skills, so the match is uncertain.');

  return { job, score, matched, gaps, reasons };
}

export function rankJobs(r: Resume, jobs: Job[]): JobMatch[] {
  const skills = profileSkills(r);
  return jobs
    .map((j) => matchJob(r, j, skills))
    .sort((a, b) => b.score - a.score || (b.job.postedAt || '').localeCompare(a.job.postedAt || ''));
}

/** Gaps across the top matches, most wanted first: "what to learn next". */
export function topGaps(matches: JobMatch[], limit = 12): { skill: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of matches) for (const g of m.gaps) counts.set(g, (counts.get(g) ?? 0) + 1);
  return Array.from(counts.entries())
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill))
    .slice(0, limit);
}

/** HTML job descriptions from feeds -> readable plain text. */
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}
