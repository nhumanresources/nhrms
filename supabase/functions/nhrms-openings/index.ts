// Live nHRMS openings for the Resume Builder, read from the public Zoho Recruit
// careers site (jobs.nhrms.com). No Zoho login is needed: the careers page
// already publishes these openings. Results are cached for 15 minutes.

import { CAREERS_URL, extractZohoJobs, toOpenings, type Opening } from "./parse.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const TTL_MS = 15 * 60 * 1000;
let cache: { at: number; jobs: Opening[] } | null = null;

async function load(): Promise<Opening[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.jobs;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(CAREERS_URL, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; nHRMS-ResumeBuilder/1.0)", Accept: "text/html" },
    });
    if (!res.ok) throw new Error(`careers site answered ${res.status}`);
    const jobs = toOpenings(extractZohoJobs(await res.text()));
    cache = { at: Date.now(), jobs };
    return jobs;
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const jobs = await load();
    return new Response(JSON.stringify({ jobs, source: "jobs.nhrms.com", count: jobs.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=900" },
    });
  } catch (e) {
    console.error("nhrms-openings failed", e);
    // Serve the last good copy if there is one.
    if (cache) {
      return new Response(JSON.stringify({ jobs: cache.jobs, source: "jobs.nhrms.com", stale: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ jobs: [], error: "The nHRMS careers site could not be read just now." }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
