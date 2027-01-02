// Live job pool for Resume Builder matching.
// Pulls recent public listings from Remotive and Arbeitnow (both free, no key)
// and returns them in one shape. Matching happens in the browser so a
// person's resume never leaves their device for this step.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

interface Job {
  id: string;
  source: "remotive" | "arbeitnow";
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  description: string;
  salary: string;
  postedAt: string;
  tags: string[];
}

function htmlToText(html: string): string {
  return (html || "")
    .replace(/<\s*(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim()
    .slice(0, 6000);
}

async function fetchJson(url: string, ms = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function remotive(search: string): Promise<Job[]> {
  const q = search ? `&search=${encodeURIComponent(search)}` : "";
  // deno-lint-ignore no-explicit-any
  const data = (await fetchJson(`https://remotive.com/api/remote-jobs?limit=150${q}`)) as any;
  // deno-lint-ignore no-explicit-any
  return (data.jobs ?? []).map((j: any) => ({
    id: `remotive-${j.id}`,
    source: "remotive",
    title: j.title ?? "",
    company: j.company_name ?? "",
    location: j.candidate_required_location || "Remote",
    remote: true,
    url: j.url ?? "",
    description: htmlToText(j.description ?? ""),
    salary: j.salary ?? "",
    postedAt: (j.publication_date ?? "").slice(0, 10),
    tags: Array.isArray(j.tags) ? j.tags.slice(0, 15) : [],
  }));
}

async function arbeitnow(): Promise<Job[]> {
  // deno-lint-ignore no-explicit-any
  const data = (await fetchJson("https://www.arbeitnow.com/api/job-board-api")) as any;
  // deno-lint-ignore no-explicit-any
  return (data.data ?? []).map((j: any) => ({
    id: `arbeitnow-${j.slug}`,
    source: "arbeitnow",
    title: j.title ?? "",
    company: j.company_name ?? "",
    location: j.location || (j.remote ? "Remote" : ""),
    remote: Boolean(j.remote),
    url: j.url ?? "",
    description: htmlToText(j.description ?? ""),
    salary: "",
    postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString().slice(0, 10) : "",
    tags: Array.isArray(j.tags) ? j.tags.slice(0, 15) : [],
  }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  let search = "";
  try {
    if (req.method === "POST") search = String((await req.json())?.search ?? "").slice(0, 80);
    else search = new URL(req.url).searchParams.get("search")?.slice(0, 80) ?? "";
  } catch { /* no body */ }

  const results = await Promise.allSettled([remotive(search), arbeitnow()]);
  const jobs: Job[] = [];
  const errors: string[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") jobs.push(...r.value);
    else errors.push(String(r.reason));
  }
  if (errors.length) console.warn("resume-jobs source errors", errors);

  return new Response(JSON.stringify({ jobs, sources: { failed: errors.length } }), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=1800",
    },
  });
});
