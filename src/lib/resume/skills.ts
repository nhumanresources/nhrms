// A cross-profession skills vocabulary. Used to find skills in job
// descriptions and resumes without an AI call. It does not need to be
// exhaustive: skills the user lists on their own resume are always matched too.

const VOCAB = `
// HR and people
talent acquisition|recruitment|recruiting|sourcing|headhunting|executive search|campus hiring|onboarding|employee onboarding
performance management|okrs|kpis|compensation|compensation and benefits|total rewards|payroll|benefits administration
employee relations|employee engagement|employee experience|hr business partner|hrbp|hr operations|hr analytics|people analytics
learning and development|training|leadership development|succession planning|workforce planning|organisation design|organization design
change management|labour law|labor law|labour codes|statutory compliance|pf|esic|gratuity|posh|industrial relations|grievance handling
hris|hrms|workday|successfactors|sap hr|darwinbox|keka|zoho people|greenhouse|lever|bamboohr|oracle hcm
diversity and inclusion|dei|culture|retention|attrition|exit interviews|job evaluation|competency mapping|psychometric assessment
// business and operations
project management|program management|stakeholder management|vendor management|procurement|supply chain|logistics|inventory management
operations|process improvement|lean|six sigma|kaizen|business analysis|requirements gathering|strategy|go-to-market|market research
sales|business development|account management|key account management|lead generation|crm|salesforce|hubspot|zoho crm|negotiation
customer success|customer service|customer support|client relationship|presales|bid management|partnerships
marketing|digital marketing|seo|sem|content marketing|social media|email marketing|performance marketing|google ads|brand management|copywriting
// finance
accounting|financial analysis|financial modelling|financial modeling|budgeting|forecasting|fp&a|audit|internal audit|taxation|gst|tds
accounts payable|accounts receivable|reconciliation|tally|quickbooks|ifrs|ind as|gaap|treasury|risk management|compliance|corporate finance
// data and tech
excel|advanced excel|power bi|tableau|looker|sql|python|r|statistics|data analysis|data analytics|data visualisation|data visualization
machine learning|deep learning|nlp|ai|generative ai|data science|data engineering|etl|spark|hadoop|airflow|dbt|snowflake|bigquery
javascript|typescript|react|angular|vue|node.js|next.js|html|css|tailwind|java|spring|kotlin|swift|c#|.net|c++|go|golang|rust|php|ruby|rails|django|flask
aws|azure|gcp|docker|kubernetes|terraform|ci/cd|devops|linux|git|graphql|rest apis|microservices|postgresql|mysql|mongodb|redis
figma|ux|ui design|user research|prototyping|design systems|product management|roadmapping|agile|scrum|jira|confluence
cybersecurity|network security|itil|servicenow|sap|erp|oracle
// healthcare, education and others
patient care|nursing|triage|ehr|clinical research|pharmacovigilance|medical coding|icu|critical care|pediatrics|phlebotomy
teaching|curriculum design|lesson planning|classroom management|edtech|instructional design|e-learning|lms
autocad|solidworks|quality control|quality assurance|iso 9001|manufacturing|production planning|maintenance|safety|ehs
public speaking|communication|leadership|team management|people management|mentoring|coaching|problem solving|presentation skills
`;

const ALIASES: Record<string, string> = {
  recruiting: 'recruitment',
  'organization design': 'organisation design',
  'labor law': 'labour law',
  'data visualization': 'data visualisation',
  'financial modeling': 'financial modelling',
  golang: 'go',
  hrbp: 'hr business partner',
  'employee onboarding': 'onboarding',
  'customer support': 'customer service',
};

export const SKILL_TERMS: string[] = Array.from(
  new Set(
    VOCAB.split('\n')
      .filter((l) => l.trim() && !l.trim().startsWith('//'))
      .flatMap((l) => l.split('|'))
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  ),
);

export const canonicalSkill = (s: string) => {
  const k = s.trim().toLowerCase();
  return ALIASES[k] ?? k;
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Short terms are only counted when written in their usual case ("R", "Go",
// "AI"), so "go to market" or "a pr agency" do not read as skills.
const CASE_SENSITIVE: Record<string, string> = { r: 'R', go: 'Go', ai: 'AI', ux: 'UX', pf: 'PF', ui: 'UI' };

/**
 * Find vocabulary skills in free text (a job description, a resume).
 * Returns canonical lower-case terms, longest first.
 */
export function extractKeywords(
  text: string,
  extraTerms: string[] = [],
  opts: { keepContained?: boolean } = {},
): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found = new Set<string>();
  const extra = extraTerms.map((t) => t.toLowerCase().trim()).filter(Boolean);
  const terms = Array.from(new Set([...SKILL_TERMS, ...extra]));
  for (const term of terms) {
    const exact = CASE_SENSITIVE[term];
    if (exact) {
      const strict = new RegExp(`(^|[^A-Za-z0-9+#])${escapeRe(exact)}(?=$|[^A-Za-z0-9+#])`);
      if (strict.test(text) && !(term === 'go' && /\bGo[- ]to[- ]market/i.test(text) && !/\bGo\b(?![- ]to)/.test(text))) {
        found.add(canonicalSkill(term));
      }
      continue;
    }
    const re = new RegExp(`(^|[^a-z0-9+#])${escapeRe(term)}(?=$|[^a-z0-9+#])`, 'i');
    if (re.test(lower)) found.add(canonicalSkill(term));
  }
  // drop terms contained in a longer found term ("excel" inside "advanced excel")
  const list = Array.from(found);
  if (opts.keepContained) return list.sort((a, b) => b.length - a.length);
  return list
    .filter((t) => !list.some((o) => o !== t && o.includes(t) && o.length > t.length && o.split(' ').includes(t)))
    .sort((a, b) => b.length - a.length);
}

/** Title-case a skill for display: "power bi" -> "Power BI" */
export function displaySkill(s: string): string {
  const upper = new Set(['sql', 'seo', 'sem', 'crm', 'hris', 'hrms', 'pf', 'esic', 'posh', 'gst', 'tds', 'ifrs', 'gaap', 'aws', 'gcp', 'ui', 'ux', 'ai', 'nlp', 'etl', 'erp', 'sap', 'ehr', 'icu', 'lms', 'ehs', 'kpis', 'okrs', 'dei', 'hr', 'bi', 'css', 'html', 'php', 'api', 'apis', 'itil', 'iso', 'dbt', 'fp&a', 'hrbp']);
  return s
    .split(' ')
    .map((w) => (upper.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
    .replace('Node.js', 'Node.js')
    .replace('Javascript', 'JavaScript')
    .replace('Typescript', 'TypeScript')
    .replace('Postgresql', 'PostgreSQL')
    .replace('Mysql', 'MySQL')
    .replace('Mongodb', 'MongoDB')
    .replace('Graphql', 'GraphQL')
    .replace('Github', 'GitHub');
}
