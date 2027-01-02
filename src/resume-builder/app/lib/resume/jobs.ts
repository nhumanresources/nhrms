import { supabase } from '@/integrations/supabase/client';
import type { Job } from './matching';

/** Open roles posted by nHRMS (the jobs table). */
export async function fetchNhrmsJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((j) => ({
    id: j.id,
    source: 'nhrms' as const,
    title: j.title,
    company: 'nHRMS',
    location: j.location,
    remote: /remote/i.test(j.location),
    url: '',
    description: [j.description, ...(j.responsibilities ?? []), ...(j.qualifications ?? [])].filter(Boolean).join('\n'),
    salary: j.salary_range ?? '',
    postedAt: (j.created_at ?? '').slice(0, 10),
    tags: [],
    questions: (j as { screening_questions?: string[] }).screening_questions ?? [],
  }));
}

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
