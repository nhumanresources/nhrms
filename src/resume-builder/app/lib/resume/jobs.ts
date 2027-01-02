import { supabase } from '@/integrations/supabase/client';
import type { Job } from './matching';

/**
 * Open roles from the nHRMS careers site (Zoho Recruit, jobs.nhrms.com), read by
 * the nhrms-openings function. Each one links to its Zoho Recruit apply page.
 */
export async function fetchNhrmsJobs(): Promise<Job[]> {
  const { data, error } = await supabase.functions.invoke('nhrms-openings', { method: 'GET' });
  if (error) throw error;
  return ((data as { jobs?: Job[] })?.jobs ?? []).filter((j) => j.title && j.url);
}

/** True for openings that are applied to on jobs.nhrms.com rather than here. */
export const appliesOnCareersSite = (j: Job) => j.source === 'nhrms' && Boolean(j.url);

/** Public listings (Remotive, Arbeitnow) through the resume-jobs function. */
export async function fetchFeedJobs(search = ''): Promise<Job[]> {
  const { data, error } = await supabase.functions.invoke('resume-jobs', { body: { search } });
  if (error) throw error;
  return ((data as { jobs?: Job[] })?.jobs ?? []).filter((j) => j.title);
}

export async function fetchJobById(id: string): Promise<Job | null> {
  const { data, error } = await supabase.from('jobs').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    source: 'nhrms',
    title: data.title,
    company: 'nHRMS',
    location: data.location,
    remote: /remote/i.test(data.location),
    url: '',
    description: data.description,
    salary: data.salary_range ?? '',
    postedAt: (data.created_at ?? '').slice(0, 10),
    tags: [],
    questions: (data as { screening_questions?: string[] }).screening_questions ?? [],
  };
}
