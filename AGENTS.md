# AGENTS.md — Cascadia Living

Quick onboarding for any AI agent or developer picking up this repo. Read `README.md` completely first — it is the source of truth for infrastructure, content model, placeholders, and launch checklist.

## Non-negotiables

- **Framework:** Astro only, static output. Never convert to Next.js.
- **Status:** pre-launch private preview. Do not make the site public, do not remove Cloudflare Access, and do not connect a public custom domain unless the owner explicitly asks.
- **Licensure:** founder is not yet a licensed Washington real estate agent. Do not add claims of licensure, brokerage affiliation, MLS participation, fake MLS IDs, fake testimonials, awards, or sales stats. Keep pre-launch/sample disclaimers honest.
- **Cloudflare — DO NOT TOUCH:**
  - existing Workers `cascadia-living-private-preview`, `cascadia-living-private-studio`
  - existing Access app(s) for those workers
  - This project is the separate Worker **`cascadia-living-nubobot`** and its own Access app `Cascadia Living Astro private preview`.
- **Repo is public:** no secrets, tokens, personal allowlist emails, API keys, or `.env` files in commits.
- **Efficiency:** batch edits, avoid retry loops, implement in coherent file writes, and verify once with `npm run build` plus targeted browser checks.

## Infrastructure snapshot

- Repo: `https://github.com/RoosterJoose/Cascadia-Living-NuboBot` (branch `main`)
- Private preview: `https://cascadia-living-nubobot.johnson-bryce.workers.dev/` behind Cloudflare Access (owner email only; see Cloudflare dashboard)
- Deploy: Cloudflare Workers Builds stages a version on push to `main`; build `npm run build`, stage `npx wrangler versions upload`. Production requires the private combined release; static assets from `dist/` via `wrangler.jsonc`
- Cloudflare Pages is not used; the earlier Pages Git integration failed and the site runs on the Worker.

## Local workflow

```bash
npm ci
npm run build      # restores images from assets-chunks via prebuild, builds 17 pages
npm run dev
```

- Node 22+.
- `public/images/*.webp` and `public/logo.webp` are generated from `assets-chunks/` by `scripts/prepare-assets.mjs` and are gitignored. Edit `assets-chunks/` (base64 chunks ≤50k chars each) rather than committing generated binaries, unless you deliberately simplify the pipeline.
- `package-lock.json` is tracked for reproducible builds; `astro` is pinned in `package.json`, `wrangler` is a devDependency.
- Local scratch test scripts (`test*.mjs`) are not part of the repo; install `puppeteer-core` with `--no-save` if you need browser checks.

## Where things live

- `src/data/site.js` — contact/legal placeholders (email, phone, license/disclaimer).
- `src/data/listings.js` — 6 sample properties (fields + `setting` must stay one of `Waterfront`, `Legacy acreage`, `Waterfront acreage`).
- `src/data/areas.js` — 8 communities + map pin `x/y` percentages.
- `src/data/journal.js` — 3 journal articles (`p`, `h2`, `quote` blocks).
- `src/layouts/Base.astro` — SEO/JSON-LD/fonts, page curtain, cursor, header/footer, shortlist drawer, toast.
- `public/scripts/site.js` — `window.CL` (prefs `cl_prefs`, shortlist `cl_shortlist`, toast, sync), nav, reveal, parallax, curtain transitions, cursor. Forms use the private Worker and D1. Keep delivery off until separately authorized.
- `src/pages/index.astro` — hero scenes, Guided Finder, pinned 3-chapter cinema scroll (`#story`), word-lit manifesto, Private Collection. Scoped CSS + inline JS.
- `src/styles/global.css` — design tokens, shared components, framed `.page-hero`, footer (keep `height:auto` on footer logo).
- `src/pages/properties/[slug].astro` — gallery, calculator, showing form, layout preview.

## Current state / what's next

Built and verified: all 17 pages, cinematic scroll home, framed cinematic page heroes on all sections, page transitions/cursor/grain, filters/search/shortlist, property detail + calculator, areas map, valuation steps, contact carryover, mobile + reduced motion. Cloudflare Access 302 verified. Review staged versions before a separate private release.

Top priorities:
1. Replace stock imagery with real Pacific Northwest/Cascadia photography (biggest visual gain).
2. Replace placeholders: email/phone, founder bio, license/brokerage details.
3. Validate the private intake path and prepare public delivery for contact/showing/valuation forms (backend/CRM/email + Turnstile; keep secrets in Cloudflare).
4. MLS/IDX only after licensure/MLS approval; replace sample listings.
5. Add legal pages, custom domain, analytics, then remove Access only at launch.

## Before finishing any task

- `npm run build` succeeds (17 pages).
- No console/page errors in touched flows; verify UX at desktop + 390px mobile; keep reduced-motion working.
- Do not claim a deploy succeeded until Cloudflare shows a new deployment for `cascadia-living-nubobot`; confirm unauthenticated request still gets Cloudflare Access 302.
- Update `README.md` if you change architecture, infrastructure, placeholders, or features.
