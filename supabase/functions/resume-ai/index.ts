// Resume Builder AI: turns resume text into a structured profile ("parse")
// and rephrases a resume toward a job description ("tailor").
//
// Requires the ANTHROPIC_API_KEY secret:
//   supabase secrets set ANTHROPIC_API_KEY=...
// Only signed-in users can call it, so anonymous traffic cannot spend credits.

import Anthropic from "npm:@anthropic-ai/sdk@1";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODEL = "claude-opus-5-5";
const MAX_INPUT_CHARS = 40_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// ---------- schemas (structured outputs) ----------

const str = { type: "string" };
const strArr = { type: "array", items: str };
const obj = (properties: Record<string, unknown>): Record<string, unknown> => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

const PARSE_SCHEMA = obj({
  basics: obj({
    name: str, title: str, email: str, phone: str, location: str,
    website: str, linkedin: str, github: str, summary: str,
  }),
  experience: {
    type: "array",
    items: obj({
      company: str, role: str, location: str,
      start: str, end: str, current: { type: "boolean" }, bullets: strArr,
    }),
  },
  education: {
    type: "array",
    items: obj({ institution: str, degree: str, field: str, start: str, end: str, grade: str }),
  },
  projects: { type: "array", items: obj({ name: str, link: str, description: str, bullets: strArr }) },
  skills: { type: "array", items: obj({ name: str, items: strArr }) },
  certifications: { type: "array", items: obj({ name: str, issuer: str, date: str, link: str }) },
  languages: { type: "array", items: obj({ name: str, level: str }) },
});

const TAILOR_SCHEMA = obj({
  summary: str,
  experience: {
    type: "array",
    items: obj({ index: { type: "integer" }, bullets: strArr }),
  },
  skills_first: strArr,
  notes: strArr,
});

const PARSE_SYSTEM = `You convert resume text into structured data.
Rules:
- Copy facts exactly as written. Never invent, infer or embellish anything.
- If a field is not in the text, return an empty string (or an empty list).
- Dates must be "YYYY-MM". If only a year is given use "YYYY-01". If the role is ongoing, set current=true and end="".
- Keep each bullet point as one string, without the bullet character.
- Group skills the way the resume groups them; if it does not, use one group with an empty name.`;

const TAILOR_SYSTEM = `You help a candidate adapt their own resume to a specific job.
Rules:
- Only rephrase and reorder what is already in the resume. Never add a skill, employer, number, tool or achievement that is not in the resume.
- Use the job's wording where the resume already describes the same thing.
- For each experience entry you change, return its index and ALL its bullets (same count as the original, reordered so the most relevant come first).
- skills_first lists skills from the resume (exact spelling) that the job asks for, most important first.
- notes: up to 5 short, plain suggestions about gaps the candidate could honestly fill (e.g. "The job asks for SQL; add it if you use it."). Do not write them as resume lines.
- Keep the summary under 70 words.`;

async function callClaude(system: string, user: string, schema: Record<string, unknown>): Promise<unknown> {
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content: user }],
  });

  if (response.stop_reason === "refusal") throw new Error("The request was declined.");
  if (response.stop_reason === "max_tokens") throw new Error("The resume was too long to process.");
  let text = "";
  for (const block of response.content) {
    if (block.type === "text") text += block.text;
  }
  return JSON.parse(text);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  if (!Deno.env.get("ANTHROPIC_API_KEY")) {
    return json({ error: "AI is not configured", code: "not_configured" }, 503);
  }

  // Signed-in users only.
  const auth = req.headers.get("Authorization") ?? "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "Sign in to use AI features", code: "auth_required" }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  try {
    if (body.action === "parse") {
      const text = String(body.text ?? "").slice(0, MAX_INPUT_CHARS);
      if (text.trim().length < 40) return json({ error: "Not enough text to read" }, 400);
      const resume = await callClaude(PARSE_SYSTEM, `<resume>\n${text}\n</resume>`, PARSE_SCHEMA);
      return json({ resume });
    }

    if (body.action === "tailor") {
      const resume = body.resume as Record<string, unknown> | undefined;
      const jd = String(body.jobDescription ?? "").slice(0, MAX_INPUT_CHARS);
      if (!resume || jd.trim().length < 40) return json({ error: "Resume and job description are required" }, 400);
      const compact = {
        summary: (resume.basics as Record<string, unknown>)?.summary ?? "",
        experience: ((resume.experience as Record<string, unknown>[]) ?? []).map((e, index) => ({
          index, role: e.role, company: e.company, bullets: e.bullets,
        })),
        skills: ((resume.skills as Record<string, unknown>[]) ?? []).flatMap((g) => g.items as string[]),
      };
      const user = `<job title="${String(body.jobTitle ?? "").replace(/"/g, "'")}">\n${jd}\n</job>\n\n<resume>\n${JSON.stringify(compact)}\n</resume>`;
      const result = await callClaude(TAILOR_SYSTEM, user, TAILOR_SCHEMA);
      return json({ result });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: "AI is busy, try again in a minute" }, 429);
    if (err instanceof Anthropic.AuthenticationError) return json({ error: "AI key is invalid", code: "not_configured" }, 503);
    if (err instanceof Anthropic.APIError) return json({ error: `AI error (${err.status})` }, 502);
    console.error("resume-ai error", err);
    return json({ error: err instanceof Error ? err.message : "Unexpected error" }, 500);
  }
});
