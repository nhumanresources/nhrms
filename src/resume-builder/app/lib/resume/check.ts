import type { Resume, SectionKey } from './types';
import { formatMonth, nonEmpty } from './format';
import { extractKeywords } from './skills';

export type Severity = 'error' | 'warning' | 'tip';

export interface Issue {
  id: string;
  severity: Severity;
  section: SectionKey | 'basics';
  message: string;
  fix: string;
}

export interface Dimension {
  key: 'completeness' | 'impact' | 'clarity' | 'consistency' | 'contact' | 'keywords';
  label: string;
  score: number;
  note: string;
}

export interface CheckResult {
  score: number;
  dimensions: Dimension[];
  issues: Issue[];
  /** The single change that would raise the score the most */
  fastestWin: Issue | null;
  stats: { bullets: number; quantified: number; words: number };
}

const ACTION_VERBS = new Set(
  `achieved accelerated added administered advised analysed analyzed architected assessed automated
  built championed coached collaborated completed conducted consolidated coordinated created cut
  decreased defined delivered deployed designed developed directed drove eliminated enabled
  engineered established evaluated executed expanded facilitated founded generated grew guided
  handled headed hired identified implemented improved increased influenced initiated introduced
  launched led maintained managed mentored migrated modernised modernized negotiated onboarded
  operated optimised optimized organised organized oversaw owned partnered piloted planned prepared
  presented produced programmed promoted proposed published raised ran rebuilt recruited redesigned
  reduced refactored resolved restructured revamped saved scaled secured shipped simplified sold
  spearheaded standardised standardized streamlined strengthened supervised supported taught
  trained transformed tripled doubled won wrote`.split(/\s+/),
);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function monthIndex(ym: string): number | null {
  if (!YM_RE.test(ym)) return null;
  const [y, m] = ym.split('-').map(Number);
  return y * 12 + (m - 1);
}

function currentMonthIndex(now: Date): number {
  return now.getFullYear() * 12 + now.getMonth();
}

/**
 * Deterministic resume check. No AI, no network: the same resume always gets
 * the same result, so people can watch their score move as they fix things.
 */
export function checkResume(r: Resume, jobDescription = '', now = new Date()): CheckResult {
  const issues: Issue[] = [];
  const add = (i: Issue) => issues.push(i);
  const b = r.basics;

  // ---------- contact hygiene ----------
  let contact = 100;
  if (!b.email) {
    contact -= 35;
    add({ id: 'email-missing', severity: 'error', section: 'basics', message: 'No email address.', fix: 'Add the email you check every day.' });
  } else if (!EMAIL_RE.test(b.email.trim())) {
    contact -= 35;
    add({ id: 'email-invalid', severity: 'error', section: 'basics', message: `“${b.email}” does not look like an email address.`, fix: 'Check for a missing @ or a typo in the domain.' });
  }
  const digits = b.phone.replace(/\D/g, '');
  if (!b.phone) {
    contact -= 20;
    add({ id: 'phone-missing', severity: 'warning', section: 'basics', message: 'No phone number.', fix: 'Add a phone number with country code, e.g. +91 98765 43210.' });
  } else if (digits.length < 10 || digits.length > 13) {
    contact -= 25;
    add({ id: 'phone-invalid', severity: 'error', section: 'basics', message: `The phone number has ${digits.length} digits.`, fix: 'A mobile number should have 10 digits, plus the country code.' });
  }
  if (b.linkedin && !/linkedin\.com/i.test(b.linkedin)) {
    contact -= 15;
    add({ id: 'linkedin-wrong', severity: 'warning', section: 'basics', message: 'The LinkedIn field does not contain a linkedin.com link.', fix: 'Paste your profile link, e.g. linkedin.com/in/your-name, or move this link to Website.' });
  }
  if (b.github && !/github\.com|gitlab\.com/i.test(b.github)) {
    contact -= 10;
    add({ id: 'github-wrong', severity: 'warning', section: 'basics', message: 'The GitHub field does not contain a github.com link.', fix: 'Use github.com/your-username, or move this link to Website.' });
  }
  if (b.website && EMAIL_RE.test(b.website.trim())) {
    contact -= 10;
    add({ id: 'website-email', severity: 'warning', section: 'basics', message: 'The Website field contains an email address.', fix: 'Move it to Email and keep Website for a link.' });
  }

  // ---------- completeness ----------
  let completeness = 100;
  if (!b.name.trim()) {
    completeness -= 30;
    add({ id: 'name-missing', severity: 'error', section: 'basics', message: 'Your name is missing.', fix: 'Add your full name at the top.' });
  }
  if (!b.title.trim()) {
    completeness -= 10;
    add({ id: 'title-missing', severity: 'tip', section: 'basics', message: 'No headline under your name.', fix: 'Add the role you do or want, e.g. “HR Business Partner”.' });
  }
  if (!b.summary.trim()) {
    completeness -= 15;
    add({ id: 'summary-missing', severity: 'warning', section: 'summary', message: 'No summary.', fix: 'Write 2–3 sentences: your role, years of experience, and one result you are proud of.' });
  }
  const jobs = r.experience.filter((e) => e.company || e.role);
  const schools = r.education.filter((e) => e.institution || e.degree);
  if (jobs.length === 0 && schools.length === 0) {
    completeness -= 30;
    add({ id: 'no-history', severity: 'error', section: 'experience', message: 'No work or education yet.', fix: 'Add at least one job, internship or degree.' });
  } else if (jobs.length === 0) {
    completeness -= 10;
    add({ id: 'no-experience', severity: 'tip', section: 'experience', message: 'No work experience listed.', fix: 'Add internships, projects, volunteering or part-time work.' });
  }
  const skillCount = r.skills.reduce((n, g) => n + g.items.length, 0);
  if (skillCount === 0) {
    completeness -= 15;
    add({ id: 'skills-missing', severity: 'warning', section: 'skills', message: 'No skills listed.', fix: 'Add 6–15 skills that appear in the jobs you want.' });
  } else if (skillCount < 5) {
    completeness -= 5;
    add({ id: 'skills-few', severity: 'tip', section: 'skills', message: `Only ${skillCount} skills listed.`, fix: 'Add the tools and methods you use every week.' });
  }
  for (const e of jobs) {
    if (nonEmpty(e.bullets).length === 0) {
      completeness -= 8;
      add({ id: `exp-nobullets-${e.id}`, severity: 'warning', section: 'experience', message: `${e.role || 'A role'} at ${e.company || 'a company'} has no bullet points.`, fix: 'Add 2–4 lines on what you did and what changed because of it.' });
    }
  }

  // ---------- impact + clarity (bullets) ----------
  const allBullets = [
    ...jobs.flatMap((e) => nonEmpty(e.bullets)),
    ...r.projects.flatMap((p) => nonEmpty(p.bullets)),
  ];
  const quantified = allBullets.filter((x) => /\d/.test(x)).length;
  const actionLed = allBullets.filter((x) => ACTION_VERBS.has(x.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, ''))).length;
  let impact = 0;
  if (allBullets.length > 0) {
    impact = 0.6 * (quantified / allBullets.length) * 100 + 0.4 * (actionLed / allBullets.length) * 100;
    impact = Math.min(100, impact + 15);
    if (quantified / allBullets.length < 0.4) {
      add({ id: 'impact-numbers', severity: 'warning', section: 'experience', message: `Only ${quantified} of ${allBullets.length} bullet points include a number.`, fix: 'Add a measurable result: people, money, time saved, percentages or volume.' });
    }
    const weak = allBullets.filter((x) => /^(responsible for|worked on|helped|assisted|involved in|duties included)/i.test(x));
    if (weak.length) {
      add({ id: 'impact-weak-verbs', severity: 'tip', section: 'experience', message: `${weak.length} bullet point${weak.length > 1 ? 's start' : ' starts'} with a weak phrase like “Responsible for”.`, fix: 'Start with what you did: Led, Built, Reduced, Hired, Launched.' });
    }
  }

  let clarity = 100;
  const long = allBullets.filter((x) => words(x) > 35);
  const short = allBullets.filter((x) => words(x) < 4);
  if (long.length) {
    clarity -= Math.min(30, long.length * 8);
    add({ id: 'clarity-long', severity: 'tip', section: 'experience', message: `${long.length} bullet point${long.length > 1 ? 's are' : ' is'} longer than 35 words.`, fix: 'Split long lines or cut to the action and the result.' });
  }
  if (short.length) {
    clarity -= Math.min(20, short.length * 5);
    add({ id: 'clarity-short', severity: 'tip', section: 'experience', message: `${short.length} bullet point${short.length > 1 ? 's are' : ' is'} very short.`, fix: 'Say what you did and what it achieved.' });
  }
  const firstPerson = [...allBullets, b.summary].filter((x) => /\b(I|me|my)\b/.test(x)).length;
  if (firstPerson) {
    clarity -= 10;
    add({ id: 'clarity-first-person', severity: 'tip', section: 'summary', message: 'The resume uses “I” or “my”.', fix: 'Resumes usually drop the pronoun: “Led a team of 8” rather than “I led a team of 8”.' });
  }
  const sumWords = words(b.summary);
  if (sumWords > 90) {
    clarity -= 10;
    add({ id: 'summary-long', severity: 'tip', section: 'summary', message: `The summary is ${sumWords} words.`, fix: 'Keep it under 80 words; recruiters skim it in seconds.' });
  }
  const dupes = allBullets.filter((x, i) => allBullets.findIndex((y) => y.toLowerCase() === x.toLowerCase()) !== i);
  if (dupes.length) {
    clarity -= 10;
    add({ id: 'clarity-duplicates', severity: 'warning', section: 'experience', message: 'The same bullet point appears more than once.', fix: 'Remove the repeat or make each one specific to its role.' });
  }

  // ---------- consistency (dates) ----------
  let consistency = 100;
  const nowIdx = currentMonthIndex(now);
  const ranges: { label: string; s: number; e: number }[] = [];
  const checkDates = (
    id: string,
    section: SectionKey,
    label: string,
    start: string,
    end: string,
    current: boolean,
  ) => {
    const s = monthIndex(start);
    const e = current ? nowIdx : monthIndex(end);
    if (!start) {
      consistency -= 8;
      add({ id: `${id}-nostart`, severity: 'warning', section, message: `${label} has no start date.`, fix: 'Add the month and year you started.' });
    } else if (s === null) {
      consistency -= 8;
      add({ id: `${id}-badstart`, severity: 'warning', section, message: `${label} has a start date “${start}” that is not a month.`, fix: 'Pick a month and year.' });
    }
    if (!current && !end && section === 'experience') {
      consistency -= 5;
      add({ id: `${id}-noend`, severity: 'tip', section, message: `${label} has no end date.`, fix: 'Add an end date, or mark it as your current role.' });
    }
    if (s !== null && s > nowIdx) {
      consistency -= 10;
      add({ id: `${id}-future`, severity: 'error', section, message: `${label} starts in the future (${formatMonth(start)}).`, fix: 'Check the year.' });
    }
    if (s !== null && e !== null && e < s) {
      consistency -= 15;
      add({ id: `${id}-reversed`, severity: 'error', section, message: `${label} ends (${formatMonth(end)}) before it starts (${formatMonth(start)}).`, fix: 'Swap the dates or fix the year.' });
    }
    if (section === 'experience' && s !== null && e !== null && e >= s) ranges.push({ label, s, e });
  };
  for (const e of jobs) checkDates(`exp-${e.id}`, 'experience', `${e.role || 'Role'} at ${e.company || 'company'}`, e.start, e.end, e.current);
  for (const e of schools) checkDates(`edu-${e.id}`, 'education', e.degree || e.institution, e.start, e.end, false);

  const currents = jobs.filter((e) => e.current);
  if (currents.length > 1) {
    add({ id: 'multiple-current', severity: 'tip', section: 'experience', message: `${currents.length} roles are marked as current.`, fix: 'If you hold several roles at once, that is fine; otherwise add an end date to the older one.' });
  }
  ranges.sort((a, z) => a.s - z.s);
  for (let i = 1; i < ranges.length; i++) {
    const prev = ranges[i - 1];
    const cur = ranges[i];
    if (cur.s < prev.e - 1 && !(currents.length > 1)) {
      consistency -= 5;
      add({ id: `overlap-${i}`, severity: 'tip', section: 'experience', message: `“${prev.label}” and “${cur.label}” overlap by more than a month.`, fix: 'Check the dates. If both are true, that is fine.' });
    }
    const gapMonths = cur.s - prev.e;
    if (gapMonths > 6) {
      add({ id: `gap-${i}`, severity: 'tip', section: 'experience', message: `There is a ${gapMonths}-month gap before “${cur.label}”.`, fix: 'Gaps are normal. A short line (study, caregiving, a break) answers the question before it is asked.' });
    }
  }

  // ---------- keyword alignment (only with a job) ----------
  const dimensions: Dimension[] = [
    { key: 'completeness', label: 'Completeness', score: clamp(completeness), note: 'All the sections a recruiter expects' },
    { key: 'impact', label: 'Impact', score: clamp(impact), note: 'Results with numbers, lines that start with action' },
    { key: 'clarity', label: 'Clarity', score: clamp(clarity), note: 'Short, specific lines with no repeats' },
    { key: 'consistency', label: 'Dates', score: clamp(consistency), note: 'Dates that are complete and add up' },
    { key: 'contact', label: 'Contact details', score: clamp(contact), note: 'Email, phone and links that work' },
  ];

  if (jobDescription.trim()) {
    const want = extractKeywords(jobDescription);
    const have = resumeText(r).toLowerCase();
    const missing = want.filter((k) => !containsTerm(have, k));
    const kw = want.length ? ((want.length - missing.length) / want.length) * 100 : 100;
    dimensions.push({ key: 'keywords', label: 'Job match', score: clamp(kw), note: 'Skills from the job that your resume shows' });
    if (missing.length) {
      add({ id: 'keywords-missing', severity: 'warning', section: 'skills', message: `The job mentions ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? '…' : ''}, which your resume does not.`, fix: 'Add the ones you genuinely have to your skills or bullet points.' });
    }
  }

  if (allBullets.length === 0) {
    // no bullets at all: impact has no signal; don't let it read as a pass
    dimensions.find((d) => d.key === 'impact')!.score = 0;
  }

  const score = clamp(dimensions.reduce((n, d) => n + d.score, 0) / dimensions.length);
  const rank: Record<Severity, number> = { error: 0, warning: 1, tip: 2 };
  issues.sort((a, z) => rank[a.severity] - rank[z.severity]);

  return {
    score,
    dimensions,
    issues,
    fastestWin: issues[0] ?? null,
    stats: { bullets: allBullets.length, quantified, words: words(resumeText(r)) },
  };
}

/** All human-readable text on the resume, used for keyword checks. */
export function resumeText(r: Resume): string {
  const b = r.basics;
  return [
    b.title,
    b.summary,
    ...r.experience.flatMap((e) => [e.role, e.company, ...e.bullets]),
    ...r.projects.flatMap((p) => [p.name, p.description, ...p.bullets]),
    ...r.skills.flatMap((g) => [g.name, ...g.items]),
    ...r.education.flatMap((e) => [e.degree, e.field, e.institution]),
    ...r.certifications.flatMap((c) => [c.name, c.issuer]),
  ]
    .filter(Boolean)
    .join('\n');
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whole-term match that also works for terms like "c++", "node.js", "power bi". */
export function containsTerm(haystackLower: string, term: string): boolean {
  const t = term.toLowerCase().trim();
  if (!t) return false;
  const re = new RegExp(`(^|[^a-z0-9+#])${escapeRe(t)}(?=$|[^a-z0-9+#])`, 'i');
  return re.test(haystackLower);
}
