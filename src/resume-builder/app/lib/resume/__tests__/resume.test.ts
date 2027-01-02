import { describe, expect, it } from 'vitest';
import { checkResume, containsTerm } from '../check';
import { emptyResume, normalizeResume, sampleResume } from '../factory';
import { extractKeywords } from '../skills';
import { matchJob, rankJobs, topGaps, htmlToText, type Job } from '../matching';
import { parseResumeText, toYearMonth } from '../parse';
import { formatRange, visibleSections } from '../format';
import { toLatex, toPlainText } from '../export';
import { tailorLocally } from '../tailor';

const NOW = new Date('2026-12-01T00:00:00Z');

const job = (over: Partial<Job> = {}): Job => ({
  id: 'j1',
  source: 'nhrms',
  title: 'HR Business Partner',
  company: 'Acme',
  location: 'Bengaluru',
  remote: false,
  url: '',
  description: '',
  salary: '',
  postedAt: '2026-11-20',
  tags: [],
  ...over,
});

describe('format', () => {
  it('formats ranges', () => {
    expect(formatRange('2021-04', '', true)).toBe('Apr 2021 – Present');
    expect(formatRange('2018-01', '2021-03')).toBe('Jan 2018 – Mar 2021');
    expect(formatRange('', '')).toBe('');
  });
  it('hides empty and switched-off sections', () => {
    const r = sampleResume();
    expect(visibleSections(r)).toContain('experience');
    expect(visibleSections(r)).not.toContain('projects'); // sample has none
    r.settings.sections.experience = false;
    expect(visibleSections(r)).not.toContain('experience');
  });
});

describe('normalizeResume', () => {
  it('fills missing fields and drops junk', () => {
    const r = normalizeResume({ basics: { name: 'A' }, experience: [{ company: 'X', bullets: ['a', '', 'b'] }], settings: { template: 'nope', accent: 'red' } });
    expect(r.basics.name).toBe('A');
    expect(r.basics.email).toBe('');
    expect(r.experience[0].bullets).toEqual(['a', 'b']);
    expect(r.experience[0].id).toBeTruthy();
    expect(r.settings.template).toBe('classic');
    expect(r.settings.accent).toBe('#ea580c');
    expect(r.settings.order).toHaveLength(7);
  });
  it('survives garbage input', () => {
    expect(normalizeResume(null).basics.name).toBe('');
    expect(normalizeResume('x').experience).toEqual([]);
  });
});

describe('checkResume', () => {
  it('gives the sample a good score', () => {
    const res = checkResume(sampleResume(), '', NOW);
    expect(res.score).toBeGreaterThan(75);
    expect(res.issues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('flags an empty resume', () => {
    const res = checkResume(emptyResume(), '', NOW);
    expect(res.score).toBeLessThan(50);
    const ids = res.issues.map((i) => i.id);
    expect(ids).toContain('name-missing');
    expect(ids).toContain('email-missing');
    expect(ids).toContain('no-history');
    expect(res.fastestWin?.severity).toBe('error');
  });

  it('catches a phone number with a missing digit and a bad email', () => {
    const r = sampleResume();
    r.basics.phone = '98765 4321'; // 9 digits
    r.basics.email = 'ananya.example.com';
    const ids = checkResume(r, '', NOW).issues.map((i) => i.id);
    expect(ids).toContain('phone-invalid');
    expect(ids).toContain('email-invalid');
  });

  it('catches links in the wrong field', () => {
    const r = sampleResume();
    r.basics.linkedin = 'github.com/ananya';
    r.basics.website = 'ananya@example.com';
    const ids = checkResume(r, '', NOW).issues.map((i) => i.id);
    expect(ids).toContain('linkedin-wrong');
    expect(ids).toContain('website-email');
  });

  it('catches reversed, future and overlapping dates', () => {
    const r = sampleResume();
    r.experience[1].start = '2021-06';
    r.experience[1].end = '2020-01'; // ends before it starts
    const res = checkResume(r, '', NOW);
    expect(res.issues.some((i) => i.id.endsWith('-reversed'))).toBe(true);

    const r2 = sampleResume();
    r2.experience[0].start = '2027-05';
    expect(checkResume(r2, '', NOW).issues.some((i) => i.id.endsWith('-future'))).toBe(true);

    const r3 = sampleResume();
    r3.experience[1].end = '2022-06'; // overlaps current role starting 2021-04
    expect(checkResume(r3, '', NOW).issues.some((i) => i.id.startsWith('overlap'))).toBe(true);
  });

  it('rewards numbers in bullet points', () => {
    const weak = sampleResume();
    weak.experience.forEach((e) => (e.bullets = ['Responsible for hiring', 'Worked on payroll']));
    const strong = sampleResume();
    expect(checkResume(strong, '', NOW).dimensions.find((d) => d.key === 'impact')!.score).toBeGreaterThan(
      checkResume(weak, '', NOW).dimensions.find((d) => d.key === 'impact')!.score,
    );
    expect(checkResume(weak, '', NOW).issues.map((i) => i.id)).toContain('impact-weak-verbs');
  });

  it('adds a job-match dimension when a job description is given', () => {
    const res = checkResume(sampleResume(), 'We need Talent Acquisition, Workday and SQL skills.', NOW);
    const kw = res.dimensions.find((d) => d.key === 'keywords');
    expect(kw).toBeTruthy();
    expect(kw!.score).toBeGreaterThan(0);
    expect(kw!.score).toBeLessThan(100);
    expect(res.issues.find((i) => i.id === 'keywords-missing')?.message).toMatch(/sql/i);
  });
});

describe('skills', () => {
  it('finds skills across professions', () => {
    const k = extractKeywords('Looking for a nurse with triage and EHR experience, plus Excel.');
    expect(k).toEqual(expect.arrayContaining(['triage', 'ehr', 'excel']));
  });
  it('handles tricky terms', () => {
    const k = extractKeywords('Stack: Node.js, C++, C#, Power BI and Go. Strong go-to-market sense.');
    expect(k).toEqual(expect.arrayContaining(['node.js', 'c++', 'c#', 'power bi', 'go', 'go-to-market']));
  });
  it('does not read "go to market" alone as the Go language', () => {
    expect(extractKeywords('Own our go to market plan')).not.toContain('go');
  });
  it('prefers the longer term', () => {
    const k = extractKeywords('Advanced Excel required');
    expect(k).toContain('advanced excel');
    expect(k).not.toContain('excel');
  });
  it('containsTerm is whole-word', () => {
    expect(containsTerm('java developer', 'java')).toBe(true);
    expect(containsTerm('javascript developer', 'java')).toBe(false);
  });
});

describe('matching', () => {
  it('ranks a relevant job above an unrelated one and explains why', () => {
    const r = sampleResume();
    const hr = job({ id: 'hr', description: 'HRBP role. Performance management, employee relations, Workday, talent acquisition and Power BI.' });
    const dev = job({ id: 'dev', title: 'Senior Backend Engineer', description: 'Go, Kubernetes, PostgreSQL, gRPC, AWS.' });
    const ranked = rankJobs(r, [dev, hr]);
    expect(ranked[0].job.id).toBe('hr');
    expect(ranked[0].score).toBeGreaterThan(60);
    expect(ranked[1].score).toBeLessThan(25);
    expect(ranked[0].matched).toEqual(expect.arrayContaining(['performance management', 'workday']));
    expect(ranked[0].reasons.length).toBeGreaterThan(0);
    expect(ranked[1].gaps).toEqual(expect.arrayContaining(['kubernetes', 'aws']));
  });

  it('collects gaps across matches', () => {
    const r = sampleResume();
    const ms = [
      matchJob(r, job({ description: 'SQL and Tableau' })),
      matchJob(r, job({ id: '2', description: 'SQL and Python' })),
    ];
    expect(topGaps(ms)[0]).toEqual({ skill: 'sql', count: 2 });
  });

  it('turns feed HTML into text', () => {
    expect(htmlToText('<p>Hello&nbsp;<b>world</b></p><ul><li>One</li><li>Two</li></ul>')).toBe('Hello world\n• One\n• Two');
  });
});

const SAMPLE_TEXT = `RAHUL VERMA
Talent Acquisition Lead
Mumbai, Maharashtra | rahul.verma@example.com | +91 99887 76655 | linkedin.com/in/rahulverma

Summary
Recruiter with 6 years of experience hiring for fintech and SaaS companies across India.

Experience
Talent Acquisition Lead | FinPay Technologies
Jan 2022 – Present
• Built a 5-person recruiting team and hired 140 engineers in 18 months.
• Cut time-to-hire from 52 to 31 days.

Recruiter, CloudNine SaaS
06/2019 - 12/2021
- Ran campus hiring at 12 colleges.
- Managed Greenhouse ATS and reporting.

Education
MBA in Human Resources, Narsee Monjee Institute of Management Studies
2017 - 2019

Skills
Recruiting: Sourcing, Campus Hiring, Employer Branding
Tools: Greenhouse, LinkedIn Recruiter, Excel

Certifications
LinkedIn Certified Professional Recruiter – LinkedIn, Mar 2021

Languages
English (Fluent), Hindi (Native), Marathi`;

describe('parseResumeText', () => {
  const r = parseResumeText(SAMPLE_TEXT);
  it('reads contact details', () => {
    expect(r.basics.name).toBe('Rahul Verma');
    expect(r.basics.title).toBe('Talent Acquisition Lead');
    expect(r.basics.email).toBe('rahul.verma@example.com');
    expect(r.basics.phone.replace(/\D/g, '')).toBe('919988776655');
    expect(r.basics.linkedin).toBe('linkedin.com/in/rahulverma');
    expect(r.basics.location).toBe('Mumbai, Maharashtra');
    expect(r.basics.summary).toMatch(/^Recruiter with 6 years/);
  });
  it('reads experience with dates and bullets', () => {
    expect(r.experience).toHaveLength(2);
    const [a, b] = r.experience;
    expect(a.role).toBe('Talent Acquisition Lead');
    expect(a.company).toBe('FinPay Technologies');
    expect(a.start).toBe('2022-01');
    expect(a.current).toBe(true);
    expect(a.bullets).toHaveLength(2);
    expect(b.role).toBe('Recruiter');
    expect(b.company).toBe('CloudNine SaaS');
    expect(b.start).toBe('2019-06');
    expect(b.end).toBe('2021-12');
    expect(b.bullets).toEqual(['Ran campus hiring at 12 colleges.', 'Managed Greenhouse ATS and reporting.']);
  });
  it('reads education, skills, certifications and languages', () => {
    expect(r.education[0].degree).toMatch(/MBA/);
    expect(r.education[0].institution).toMatch(/Narsee Monjee/);
    expect(r.education[0].end).toBe('2019-01');
    expect(r.skills.map((g) => g.name)).toEqual(['Recruiting', 'Tools']);
    expect(r.skills[1].items).toContain('LinkedIn Recruiter');
    expect(r.certifications[0].name).toBe('LinkedIn Certified Professional Recruiter');
    expect(r.certifications[0].issuer).toBe('LinkedIn');
    expect(r.certifications[0].date).toBe('2021-03');
    expect(r.languages.map((l) => l.name)).toEqual(['English', 'Hindi', 'Marathi']);
    expect(r.languages[0].level).toBe('Fluent');
  });
  it('produces a resume the checker likes', () => {
    expect(checkResume(r, '', NOW).issues.filter((i) => i.severity === 'error')).toEqual([]);
  });
  it('converts date tokens', () => {
    expect(toYearMonth('Sept 2020')).toBe('2020-09');
    expect(toYearMonth('3/2019')).toBe('2019-03');
    expect(toYearMonth('garbage')).toBe('');
  });
  it('never throws on odd input', () => {
    expect(() => parseResumeText('')).not.toThrow();
    expect(() => parseResumeText('just one line')).not.toThrow();
    expect(() => parseResumeText('Experience\n• orphan bullet\nEducation')).not.toThrow();
  });
});

describe('exports', () => {
  it('plain text contains every section', () => {
    const t = toPlainText(sampleResume());
    expect(t).toMatch(/ANANYA SHARMA/);
    expect(t).toMatch(/EXPERIENCE/);
    expect(t).toMatch(/Apr 2021 – Present/);
  });
  it('LaTeX escapes special characters', () => {
    const r = sampleResume();
    r.experience[0].bullets = ['Grew revenue 40% & cut costs by $2M_now #1'];
    const tex = toLatex(r);
    expect(tex).toContain('40\\% \\& cut costs by \\$2M\\_now \\#1');
    expect(tex).toContain('\\begin{document}');
    expect(tex).toContain('\\end{document}');
  });
});

describe('tailorLocally', () => {
  it('moves the job-relevant skills and bullets first without inventing anything', () => {
    const r = sampleResume();
    const jd = 'We want Power BI dashboards and strong labour law compliance for our plants.';
    const t = tailorLocally(r, jd, { jobTitle: 'HR Manager', company: 'Acme' });
    expect(t.id).not.toBe(r.id);
    expect(t.tailoredFor?.company).toBe('Acme');
    // Tools group: Power BI first
    expect(t.skills[1].items[0]).toBe('Power BI');
    // compliance bullet moves up in the Meridian role
    expect(t.experience[1].bullets[0]).toMatch(/compliance/i);
    // nothing added or removed
    const flat = (x: typeof r) => x.experience.flatMap((e) => e.bullets).sort();
    expect(flat(t)).toEqual(flat(r));
  });
});
