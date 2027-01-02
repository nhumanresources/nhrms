import {
  DEFAULT_ORDER,
  type Resume,
  type SectionKey,
  type ExperienceItem,
  type EducationItem,
  type ProjectItem,
  type SkillGroup,
  type CertificationItem,
  type LanguageItem,
  type TemplateId,
} from './types';

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const allSections = (): Record<SectionKey, boolean> => ({
  summary: true,
  experience: true,
  education: true,
  projects: true,
  skills: true,
  certifications: true,
  languages: true,
});

export function emptyResume(label = 'My resume'): Resume {
  return {
    id: uid(),
    label,
    updatedAt: new Date().toISOString(),
    basics: {
      name: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      website: '',
      linkedin: '',
      github: '',
      summary: '',
    },
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: [],
    languages: [],
    settings: {
      template: 'classic',
      accent: '#ea580c',
      sections: allSections(),
      order: [...DEFAULT_ORDER],
    },
  };
}

export const newExperience = (): ExperienceItem => ({
  id: uid(),
  company: '',
  role: '',
  location: '',
  start: '',
  end: '',
  current: false,
  bullets: [''],
});

export const newEducation = (): EducationItem => ({
  id: uid(),
  institution: '',
  degree: '',
  field: '',
  start: '',
  end: '',
  grade: '',
});

export const newProject = (): ProjectItem => ({
  id: uid(),
  name: '',
  link: '',
  description: '',
  bullets: [],
});

export const newSkillGroup = (name = ''): SkillGroup => ({ id: uid(), name, items: [] });

export const newCertification = (): CertificationItem => ({
  id: uid(),
  name: '',
  issuer: '',
  date: '',
  link: '',
});

export const newLanguage = (): LanguageItem => ({ id: uid(), name: '', level: '' });

/**
 * Bring any partial / older / imported object up to the current shape so the
 * UI never has to guard against missing fields.
 */
export function normalizeResume(input: unknown): Resume {
  const base = emptyResume();
  if (!input || typeof input !== 'object') return base;
  const r = input as Partial<Resume> & Record<string, unknown>;
  const arr = <T>(v: unknown, fill: () => T): T[] =>
    Array.isArray(v) ? v.map((x) => ({ ...fill(), ...(x as object) })) : [];
  const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
  const strArr = (v: unknown) =>
    Array.isArray(v) ? v.map(str).filter((s) => s.trim() !== '' || false) : [];

  const settings = (r.settings ?? {}) as Partial<Resume['settings']>;
  const templates: TemplateId[] = ['classic', 'modern', 'minimal', 'executive', 'compact'];
  const order = Array.isArray(settings.order)
    ? (settings.order.filter((k) => DEFAULT_ORDER.includes(k as SectionKey)) as SectionKey[])
    : [];
  for (const k of DEFAULT_ORDER) if (!order.includes(k)) order.push(k);

  return {
    id: typeof r.id === 'string' && r.id ? r.id : base.id,
    label: str(r.label) || base.label,
    updatedAt: str(r.updatedAt) || base.updatedAt,
    tailoredFor: r.tailoredFor,
    basics: Object.fromEntries(
      Object.keys(base.basics).map((k) => [k, str((r.basics as unknown as Record<string, unknown>)?.[k])]),
    ) as unknown as Resume['basics'],
    experience: arr(r.experience, newExperience).map((e) => ({
      ...e,
      id: e.id || uid(),
      current: Boolean(e.current),
      bullets: strArr(e.bullets),
    })),
    education: arr(r.education, newEducation).map((e) => ({ ...e, id: e.id || uid() })),
    projects: arr(r.projects, newProject).map((p) => ({
      ...p,
      id: p.id || uid(),
      bullets: strArr(p.bullets),
    })),
    skills: arr(r.skills, newSkillGroup).map((g) => ({
      ...g,
      id: g.id || uid(),
      items: strArr(g.items),
    })),
    certifications: arr(r.certifications, newCertification).map((c) => ({
      ...c,
      id: c.id || uid(),
    })),
    languages: arr(r.languages, newLanguage).map((l) => ({ ...l, id: l.id || uid() })),
    settings: {
      template: templates.includes(settings.template as TemplateId)
        ? (settings.template as TemplateId)
        : 'classic',
      accent: /^#[0-9a-f]{6}$/i.test(str(settings.accent)) ? str(settings.accent) : '#ea580c',
      sections: { ...allSections(), ...(settings.sections ?? {}) },
      order,
    },
  };
}

/** A complete example so first-time visitors see a real page, not an empty form. */
export function sampleResume(): Resume {
  const r = emptyResume('Sample resume');
  r.basics = {
    name: 'Ananya Sharma',
    title: 'HR Business Partner',
    email: 'ananya.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    website: '',
    linkedin: 'linkedin.com/in/ananya-sharma',
    github: '',
    summary:
      'HR Business Partner with 7 years across technology and manufacturing. Built hiring and performance systems for teams of 50 to 1,200 people, and led labour code readiness for two plants.',
  };
  r.experience = [
    {
      id: uid(),
      company: 'Northwind Technologies',
      role: 'Senior HR Business Partner',
      location: 'Bengaluru',
      start: '2021-04',
      end: '',
      current: true,
      bullets: [
        'Partnered with 4 engineering leaders covering 650 employees across 3 locations.',
        'Redesigned the performance review cycle, cutting completion time from 6 weeks to 3.',
        'Reduced regretted attrition from 18% to 11% in 12 months through stay interviews and career paths.',
      ],
    },
    {
      id: uid(),
      company: 'Meridian Auto Components',
      role: 'HR Generalist',
      location: 'Pune',
      start: '2018-01',
      end: '2021-03',
      current: false,
      bullets: [
        'Ran end-to-end recruitment for 120+ shop-floor and staff roles a year.',
        'Led PF, ESIC and Factories Act compliance for 2 plants with zero audit findings.',
      ],
    },
  ];
  r.education = [
    {
      id: uid(),
      institution: 'Symbiosis Institute of Business Management',
      degree: 'MBA',
      field: 'Human Resources',
      start: '2016-06',
      end: '2018-04',
      grade: '',
    },
  ];
  r.skills = [
    {
      id: uid(),
      name: 'HR',
      items: ['Talent Acquisition', 'Performance Management', 'Employee Relations', 'Labour Law Compliance'],
    },
    { id: uid(), name: 'Tools', items: ['Workday', 'Darwinbox', 'Excel', 'Power BI'] },
  ];
  r.certifications = [
    { id: uid(), name: 'SHRM Certified Professional', issuer: 'SHRM', date: '2022-08', link: '' },
  ];
  r.languages = [
    { id: uid(), name: 'English', level: 'Fluent' },
    { id: uid(), name: 'Hindi', level: 'Native' },
  ];
  return r;
}
