import type { Resume } from './types';
import { uid } from './factory';
import { canonicalSkill, extractKeywords } from './skills';
import { containsTerm } from './check';

export interface TailorTarget {
  jobTitle: string;
  company: string;
}

/**
 * Tailoring without AI: it never writes new words. It reorders skills and
 * bullet points so what the job asks for comes first, and hides nothing.
 * The AI version (see ai.ts) may also rephrase lines; both create a copy.
 */
export function tailorLocally(source: Resume, jobDescription: string, target: TailorTarget): Resume {
  const r: Resume = JSON.parse(JSON.stringify(source));
  r.id = uid();
  r.label = `Tailored – ${target.jobTitle}${target.company ? ` at ${target.company}` : ''}`;
  r.tailoredFor = { ...target, sourceId: source.id };
  r.updatedAt = new Date().toISOString();

  const listed = r.skills.flatMap((g) => g.items);
  const wanted = extractKeywords(jobDescription, listed, { keepContained: true });
  const jdLower = jobDescription.toLowerCase();
  const relevance = (text: string) => {
    const t = text.toLowerCase();
    return wanted.reduce((n, k) => n + (containsTerm(t, k) ? 1 : 0), 0);
  };

  for (const g of r.skills) {
    g.items = stableSortBy(g.items, (s) => (containsTerm(jdLower, canonicalSkill(s)) || containsTerm(jdLower, s.toLowerCase()) ? 0 : 1));
  }
  r.skills = stableSortBy(r.skills, (g) => -g.items.filter((s) => containsTerm(jdLower, s.toLowerCase())).length);

  for (const e of r.experience) e.bullets = stableSortBy(e.bullets, (b) => -relevance(b));
  for (const p of r.projects) p.bullets = stableSortBy(p.bullets, (b) => -relevance(b));

  return r;
}

function stableSortBy<T>(xs: T[], key: (x: T) => number): T[] {
  return xs
    .map((x, i) => ({ x, i, k: key(x) }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((o) => o.x);
}
