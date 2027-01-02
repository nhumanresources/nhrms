// Reads the job openings that the Zoho Recruit careers site (jobs.nhrms.com)
// embeds in its page, and turns them into the Resume Builder's job shape.
// Kept free of Deno APIs so it can be tested on its own.

export const CAREERS_URL = "https://jobs.nhrms.com/jobs/Careers";

export interface Opening {
  id: string;
  source: "nhrms";
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  description: string;
  salary: string;
  postedAt: string;
  experience: string;
  industry: string;
  tags: string[];
}

interface ZohoJob {
  id?: string | number;
  Posting_Title?: string | null;
  Job_Opening_Name?: string | null;
  City?: string | null;
  State?: string | null;
  Country?: string | null;
  Remote_Job?: boolean | null;
  Job_Description?: string | null;
  Job_Type?: string | null;
  Date_Opened?: string | null;
  Work_Experience?: string | null;
  Industry?: string | null;
  Publish?: boolean | null;
}

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** Pull the raw openings array out of the careers page HTML. */
export function extractZohoJobs(html: string): ZohoJob[] {
  const tag = html.match(/<input\b[^>]*\bid=["']jobs["'][^>]*>/i)?.[0];
  if (!tag) throw new Error("careers page has no jobs data");
  const value = tag.match(/\bvalue=(["'])([\s\S]*?)\1/)?.[2];
  if (value === undefined) throw new Error("jobs data has no value");
  const parsed = JSON.parse(decodeEntities(value));
  if (!Array.isArray(parsed)) throw new Error("jobs data is not a list");
  return parsed as ZohoJob[];
}

function clean(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

function slug(title: string): string {
  return title.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "job";
}

/** "Salary: ₹25–30 lakh per annum Role Overview…" -> "₹25–30 lakh per annum" */
export function findSalary(text: string): string {
  const m = text.match(
    /\b(?:salary|ctc|compensation|package|pay)\b[^:\n]{0,20}[:\-–]\s*((?:up to\s*)?(?:₹|rs\.?\s*|inr\s*|\$)?\s*\d[\d.,]*(?:\s*(?:-|–|to)\s*(?:₹|rs\.?\s*|inr\s*|\$)?\d[\d.,]*)?\s*(?:lakhs?(?:\s+per\s+annum)?|lpa|lacs?|k\b|per\s+month|per\s+annum|p\.?a\.?|pm\b|\/month)?(?:\s*\((?:fixed|ctc)\))?)/i,
  );
  return m ? m[1].replace(/\s+/g, " ").trim().slice(0, 50) : "";
}

export function toOpenings(raw: ZohoJob[]): Opening[] {
  const out: Opening[] = [];
  for (const j of raw) {
    if (j.Publish === false || j.id === undefined || j.id === null) continue;
    const id = String(j.id).replace(/\D/g, "");
    const title = clean(j.Posting_Title || j.Job_Opening_Name);
    if (!id || !title) continue;
    const remote = Boolean(j.Remote_Job);
    const place = [j.City, j.State].map(clean).filter((p) => p && p !== "None").join(", ");
    const body = clean(j.Job_Description);
    const experience = clean(j.Work_Experience);
    const industry = clean(j.Industry);
    // Industry stays out of the text: it names the client's sector, not a skill the role needs.
    const head = [experience && `Experience: ${experience}`, clean(j.Job_Type) && `Type: ${clean(j.Job_Type)}`]
      .filter(Boolean)
      .join(" · ");
    out.push({
      id: `zr-${id}`,
      source: "nhrms",
      title,
      company: "nHRMS",
      location: remote ? (place ? `${place} (remote)` : "Remote") : place,
      remote,
      url: `${CAREERS_URL}/${id}/${slug(title)}?source=CareerSite`,
      description: [head, body].filter(Boolean).join("\n\n").slice(0, 2000),
      salary: findSalary(body),
      postedAt: clean(j.Date_Opened).slice(0, 10),
      experience,
      industry,
      tags: [],
    });
  }
  out.sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  return out;
}
