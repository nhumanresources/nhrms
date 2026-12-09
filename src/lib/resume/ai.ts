import { supabase } from '@/integrations/supabase/client';
import type { Resume } from './types';
import { emptyResume, normalizeResume, uid } from './factory';
import { parseResumeText } from './parse';
import { tailorLocally, type TailorTarget } from './tailor';

export type AiOutcome = 'ai' | 'local';

interface FnError {
  error?: string;
  code?: string;
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('resume-ai', { body });
  if (error) {
    let detail: FnError = {};
    try {
      // FunctionsHttpError carries the response
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') detail = await ctx.json();
    } catch {
      /* ignore */
    }
    const e = new Error(detail.error || error.message) as Error & { code?: string };
    e.code = detail.code;
    throw e;
  }
  return data as T;
}

/**
 * Text -> Resume. Uses the AI reader for signed-in users when it is set up,
 * and falls back to the on-device reader otherwise (or if AI fails).
 */
export async function parseResume(text: string, signedIn: boolean): Promise<{ resume: Resume; via: AiOutcome; note?: string }> {
  if (signedIn) {
    try {
      const { resume } = await invoke<{ resume: unknown }>({ action: 'parse', text });
      const r = normalizeResume({ ...(resume as object), id: uid(), label: 'Imported resume' });
      return { resume: r, via: 'ai' };
    } catch (e) {
      const note = (e as { code?: string }).code === 'not_configured' ? undefined : (e as Error).message;
      return { resume: parseResumeText(text), via: 'local', note };
    }
  }
  return { resume: parseResumeText(text), via: 'local' };
}

interface TailorResult {
  summary: string;
  experience: { index: number; bullets: string[] }[];
  skills_first: string[];
  notes: string[];
}

/**
 * Make a tailored copy. The AI may rephrase lines; anything it returns that
 * would add or remove bullet points, or name skills that are not on the
 * resume, is ignored, so the copy never claims something new.
 */
export async function tailorResume(
  source: Resume,
  jobDescription: string,
  target: TailorTarget,
  signedIn: boolean,
): Promise<{ resume: Resume; via: AiOutcome; notes: string[] }> {
  const local = tailorLocally(source, jobDescription, target);
  if (!signedIn) return { resume: local, via: 'local', notes: [] };
  try {
    const { result } = await invoke<{ result: TailorResult }>({
      action: 'tailor',
      resume: source,
      jobDescription,
      jobTitle: target.jobTitle,
    });
    const r = local;
    if (result.summary?.trim()) r.basics.summary = result.summary.trim();
    for (const change of result.experience ?? []) {
      const orig = source.experience[change.index];
      const target = r.experience.find((e) => e.id === orig?.id);
      const origCount = orig?.bullets.filter((b) => b.trim()).length ?? -1;
      if (target && change.bullets?.length === origCount) target.bullets = change.bullets;
    }
    const all = new Map(r.skills.flatMap((g) => g.items.map((s) => [s.toLowerCase(), s] as const)));
    const first = (result.skills_first ?? []).map((s) => all.get(s.toLowerCase())).filter(Boolean) as string[];
    if (first.length) {
      for (const g of r.skills) {
        g.items = [...first.filter((s) => g.items.includes(s)), ...g.items.filter((s) => !first.includes(s))];
      }
    }
    return { resume: r, via: 'ai', notes: (result.notes ?? []).slice(0, 5) };
  } catch {
    return { resume: local, via: 'local', notes: [] };
  }
}

export { emptyResume };
