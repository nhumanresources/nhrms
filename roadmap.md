# Roadmap

## 2027 revamp (Dec 31, 2026)
- [x] Homepage opens with the 2027 "People. Systems. Success." slide leading to the Free HR Compliance Audit; EPF briefing moved to slide 4.
- [x] Top menu reduced to five items: Career Edge folded into Learning & Careers; "Research" became "Resources" with a Free Resources section.
- [x] Sitemap expanded from 7 to 54 public pages (verified each opens).
- [x] Phone-menu links no longer turn faint when the menu is open.
- [x] Readability pass on 14 key pages (desktop + tablet): fixed the invisible heading on the Free HR Compliance Audit page, footer/dark-band text flipping dark-on-dark, and corrected text blinking back.
- [x] Light and clean redesign across every page (user choice, Dec 31): cream panels replace dark photo bands, black wording, yellow buttons, yellow marker on headline highlights, orange only on labels/active dot; slider dots and numbers no longer overlap or clip.
- [ ] Service detail pages (e.g. Talent Acquisition) still carry their own blue/green tints: bring them into the cream/yellow palette if the user wants.
- [ ] /careers shows the 404 page and /academy/apply-summer-2026 is a past (May 2026) intake: decide with user whether to redirect or retire.
- [ ] Case studies and industry pages: BLOCKED on real client results from user (see audit section below).
- [ ] Connect Google Search Console for nhrms.com and submit the sitemap after publishing (user action).

## Academy-aligned website revamp (Dec 28, 2026)
- [x] Apply the yellow, cream, charcoal and white palette to the main site and Connect, EPF advisory and Maharashtra wages pages.
- [x] Keep Scout Lite, content, forms and integrations unchanged.
- [x] Verify desktop and phone layouts, navigation, banner contrast and existing form interactions; no test leads sent.

## Scout Lite (Dec 5, 2026)
- [x] Add isolated /scout-lite page with existing site header/footer, page-specific metadata and mobile layout.
- [x] Add illustrative pipeline animation and local QR generation/copy/download; verify desktop, phone and reduced motion.
- [x] Preserve all existing pages and integrations; do not publish.

- [x] Build the branded EPF Wage Ceiling Advisory landing page and gated form.
- [x] Stage the durable lead table migration for review without applying it.
- [x] Stage the validated Bigin sync function for review without deploying it.
- [x] Add the final advisory PDF and stage both email attachment delivery and a 10-minute private download.
- [x] Apply the leads_epf_advisory migration and deploy the submit-epf-advisory-lead function.
- [x] Update form: Official Email Address field, research & collaboration consent checkbox, terms section.
- [x] Add Bigin Collaboration pipeline deal + assignee routing to the sync function.
- [ ] Save Zoho Self Client secrets (ZOHO_CLIENT_ID/SECRET/REFRESH_TOKEN/ACCOUNTS_DOMAIN/API_DOMAIN) — user provided values.
- [ ] Re-test form end to end with Bigin sync; verify contact, tags and pipeline deal land in Bigin.
- [ ] Zoho Campaigns half: user provided ZOHO_CAMPAIGNS_API_DOMAIN + list key ("EPF Advisory Leads", ID 377232000000127001) — save secrets, add Campaigns sync to edge function, redeploy, test.
- [ ] Save all 7 updated Zoho secrets via secure form (user must submit the form).
- [x] Fix Bigin sync: tags created first via /settings/tags, add_tags non-fatal for Contacts + Pipelines, missing-secrets pre-check with clear logging. Deployed and verified (contact sync OK).
- [x] Email delivery moved to Zoho Campaigns autoresponder (Resend removed).
- [x] Hardening: Campaigns listsubscribe (non-fatal), Resend removed, per-step status columns, admin "retry" action re-runs only failed steps, long-lived PDF at /files/dde613fcb92ccc2520fa40c3659da951/ (live; published Sep 28).
- [ ] Add ZOHO_CAMPAIGNS_API_DOMAIN + ZOHO_CAMPAIGNS_LIST_KEY secrets (user).
- [ ] Regenerate Zoho refresh token with Bigin pipelines + Campaigns contact scopes (user).
- [x] Saved ZOHO_CAMPAIGNS_API_DOMAIN + ZOHO_CAMPAIGNS_LIST_KEY; Campaigns listsubscribe now working for both leads.
- [x] One-time grant exchange: ZOHO_GRANT_CODE -> refresh token stored server-side (zoho_oauth_state), used in place of the old secret.
- [x] New grant code exchanged (full Bigin + Campaigns scope); Bigin org nHRMS; deals go to Sales Pipeline / Sales Pipeline Standard.

- [x] Banner scroll lines: make all gradient lines solid orange (user, Sep 28)

## Website audit (Sep 28, 2026)
- [x] P1: Reconcile statistics — canonical 1,000+ Leaders Placed Globally, 423 Clients Across 14 Countries, 16+ Years, 423+ Enterprise Engagements.
- [x] P1: Remove stale 2025 internship dates (June 2025 -> June 8, 2026; "Applications opening: Sept 2025" -> rolling 2026 intake).
- [x] P1: Navigation audit — all internal routes resolve; added footer "Free Tools & Resources" group linking compliance audit, readiness check, compliance calendar, EPF advisory, Maharashtra wages.
- [x] P1: Legal review — privacy/terms/cookies dated 28 Sep 2026, DPDP Act 2023 referenced, consent withdrawal route added.
- [x] P1: Removed unverifiable "Zero penalties" compliance claim.
- [x] P2: Academy integrated into lead gen — free compliance audit CTAs on /academy and /academy/resources.
- [x] P2: Readiness assessment now funnels into the Free HR Compliance Audit booking instead of a raw mailto.
- [ ] P2: Case studies need real, verifiable proof points (client size, sector, timeline, savings) and named testimonials — BLOCKED: awaiting real data from user.
- [ ] P2: Dedicated industry landing pages (manufacturing, logistics, retail, hospitality, healthcare) — not started, larger build.
- [ ] P3: Blog/research relaunch (2026 calendar), nurture journeys, quarterly governance — not started.
- [x] Admin page: latest Zoho scope check, missing permissions highlighted, affected sync steps, copy required scopes
- [ ] One-off EPF email campaign to "EPF Advisory Leads" list: email HTML hosted at /files/7f3a9c1e8b2d4f60a5c7e9d1b3f5a802/epf-employer-briefing-email.html; send_campaign action added to edge function (maintenance-key gated, dry-run default, confirm:true sends). BLOCKED: token needs ZohoCampaigns.campaigns.CREATE scope — user must regenerate grant code; also needs publish so Zoho can fetch content_url from nhrms.com.
