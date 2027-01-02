// Core data model for the nHRMS Resume Builder.
// One profile feeds every surface: the printed resume, the checker,
// job matching, tailoring and "apply through nHRMS".

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'languages';

export interface Basics {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  summary: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM, empty when current */
  end: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  start: string;
  end: string;
  grade: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  link: string;
  description: string;
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  link: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export type TemplateId = 'classic' | 'modern' | 'minimal' | 'executive' | 'compact';

export interface ResumeSettings {
  template: TemplateId;
  accent: string;
  sections: Record<SectionKey, boolean>;
  order: SectionKey[];
}

export interface Resume {
  id: string;
  /** Name of this resume in the user's list, e.g. "Main" or "Tailored – HR Manager" */
  label: string;
  updatedAt: string;
  /** When this resume was tailored from another one */
  tailoredFor?: { jobTitle: string; company: string; sourceId: string };
  basics: Basics;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
  settings: ResumeSettings;
}

export const SECTION_LABELS: Record<SectionKey, string> = {
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  projects: 'Projects',
  skills: 'Skills',
  certifications: 'Certifications',
  languages: 'Languages',
};

export const DEFAULT_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'projects',
  'skills',
  'education',
  'certifications',
  'languages',
];
