import type { Resume, SectionKey } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2021-04" -> "Apr 2021", "2021" -> "2021", "" -> "" */
export function formatMonth(value: string): string {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})/.exec(value);
  if (m) {
    const idx = Number(m[2]) - 1;
    return idx >= 0 && idx < 12 ? `${MONTHS[idx]} ${m[1]}` : m[1];
  }
  return value;
}

export function formatRange(start: string, end: string, current = false): string {
  const s = formatMonth(start);
  const e = current ? 'Present' : formatMonth(end);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/** Strip protocol for display: https://www.linkedin.com/in/x -> linkedin.com/in/x */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');
}

export function hrefFor(url: string): string {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Sections that are switched on and actually have content, in display order. */
export function visibleSections(r: Resume): SectionKey[] {
  return r.settings.order.filter((k) => r.settings.sections[k] && hasContent(r, k));
}

export function hasContent(r: Resume, k: SectionKey): boolean {
  switch (k) {
    case 'summary':
      return r.basics.summary.trim() !== '';
    case 'experience':
      return r.experience.some((e) => e.company || e.role);
    case 'education':
      return r.education.some((e) => e.institution || e.degree);
    case 'projects':
      return r.projects.some((p) => p.name);
    case 'skills':
      return r.skills.some((g) => g.items.length > 0);
    case 'certifications':
      return r.certifications.some((c) => c.name);
    case 'languages':
      return r.languages.some((l) => l.name);
  }
}

export function contactParts(r: Resume): { label: string; href?: string }[] {
  const b = r.basics;
  const out: { label: string; href?: string }[] = [];
  if (b.email) out.push({ label: b.email, href: `mailto:${b.email}` });
  if (b.phone) out.push({ label: b.phone, href: `tel:${b.phone.replace(/[^\d+]/g, '')}` });
  if (b.location) out.push({ label: b.location });
  for (const u of [b.linkedin, b.github, b.website]) {
    if (u) out.push({ label: displayUrl(u), href: hrefFor(u) });
  }
  return out;
}

export const nonEmpty = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);
