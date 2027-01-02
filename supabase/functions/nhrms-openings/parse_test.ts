import { assert, assertEquals } from "jsr:@std/assert@1";
import { extractZohoJobs, findSalary, toOpenings } from "./parse.ts";

const page = `<html><input type="hidden" value="[{&#34;id&#34;:&#34;145058000014309866&#34;,&#34;Posting_Title&#34;:&#34;Lead Solution Architect \u2013 AI &amp; Platforms&#34;,&#34;City&#34;:&#34;Bangalore North&#34;,&#34;State&#34;:&#34;Karnataka&#34;,&#34;Remote_Job&#34;:false,&#34;Job_Description&#34;:&#34;Location: Bangalore Salary: \u20b925\u201330 lakh per annum Role Overview We need Python.&#34;,&#34;Date_Opened&#34;:&#34;2026-12-30&#34;,&#34;Work_Experience&#34;:&#34;5+ years&#34;,&#34;Industry&#34;:&#34;IT Services&#34;,&#34;Job_Type&#34;:&#34;Full time&#34;,&#34;Publish&#34;:true},{&#34;id&#34;:&#34;1&#34;,&#34;Posting_Title&#34;:&#34;Graphic Designer&#34;,&#34;City&#34;:null,&#34;State&#34;:null,&#34;Remote_Job&#34;:true,&#34;Job_Description&#34;:null,&#34;Date_Opened&#34;:&#34;2025-08-26&#34;,&#34;Publish&#34;:true},{&#34;id&#34;:&#34;2&#34;,&#34;Posting_Title&#34;:&#34;Hidden&#34;,&#34;Publish&#34;:false}]" id="jobs"><input id="meta" value="{}"></html>`;

Deno.test("reads openings from the careers page", () => {
  const jobs = toOpenings(extractZohoJobs(page));
  assertEquals(jobs.length, 2);
  const [a, b] = jobs;
  assertEquals(a.id, "zr-145058000014309866");
  assertEquals(a.title, "Lead Solution Architect – AI & Platforms");
  assertEquals(a.location, "Bangalore North, Karnataka");
  assertEquals(a.salary, "₹25–30 lakh per annum");
  assert(a.url.startsWith("https://jobs.nhrms.com/jobs/Careers/145058000014309866/Lead-Solution-Architect-AI-Platforms"));
  assert(a.description.startsWith("Experience: 5+ years · Type: Full time"));
  assertEquals(b.location, "Remote");
  assertEquals(b.remote, true);
});

Deno.test("salary extraction", () => {
  assertEquals(findSalary("CTC: 6 LPA. Must know Excel"), "6 LPA");
  assertEquals(findSalary("No pay mentioned"), "");
});

Deno.test("reads the real saved careers page when present", async () => {
  const path = Deno.env.get("CAREERS_HTML");
  if (!path) return;
  const jobs = toOpenings(extractZohoJobs(await Deno.readTextFile(path)));
  console.log(`${jobs.length} openings, newest ${jobs[0].postedAt}: ${jobs[0].title} | salary: ${jobs[0].salary}`);
  assert(jobs.length > 100);
  console.log("with salary:", jobs.filter((j) => j.salary).length, "sample:", jobs.filter((j) => j.salary).slice(0, 6).map((j) => j.salary));
  console.log("payload KB:", Math.round(JSON.stringify(jobs).length / 1024));
});
