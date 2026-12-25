# Cascadia Living

A cinematic, editorial real estate website for **Cascadia Living** — high-end waterfront and legacy large-acreage properties in **Snohomish County and Skagit County, Washington**.

Built with **Astro 5** (static output) and vanilla JavaScript/CSS. No React, no Next.js, no runtime framework.

> **Status: pre-launch private preview.**
> Listings, contact details, forms, pricing, and valuation results are illustrative placeholders. Cascadia Living is **not yet a licensed brokerage or real estate agent**; licensure is pending. Do not publish publicly until licensure and final contact/brokerage/legal details are in place.

---

## 1. Live environments & infrastructure

| Item | Value |
| --- | --- |
| GitHub repo | `https://github.com/RoosterJoose/Cascadia-Living-NuboBot` (currently public; can be made private later) |
| Default branch | `main` |
| Private preview URL | `https://cascadia-living-nubobot.johnson-bryce.workers.dev/` |
| Hosting | Cloudflare **Worker with static assets**, name `cascadia-living-nubobot` |
| Deploy method | Cloudflare **Workers Builds** connected to GitHub `main` — push to `main` builds and stages a version for review |
| Build command | `npm run build` |
| Deploy command | `npx wrangler versions upload` |
| Output directory | `dist/` |
| Privacy layer | Cloudflare **Access** app on the Worker hostname; email allowlist contains only the owner — check the Cloudflare Zero Trust dashboard for the current allowlist (not stored in this public repo) |
| Existing site warning | Do **NOT** touch existing Cloudflare Workers `cascadia-living-private-preview`, `cascadia-living-private-studio`, or the Access app for `cascadia-living-private-preview`. This project is intentionally a separate worker and separate Access app. |

### Access verification

- Unauthenticated request to the preview URL returns **HTTP 302 → Cloudflare Access login** (`Sign in · Cloudflare Access`).
- The owner's browser may stay signed in via a Cloudflare Access cookie and open the site directly — this is expected; check with an incognito window to confirm the login gate.
- Access app name: `Cascadia Living Astro private preview`; policy allows the owner's email only.

### Cloudflare rebuild notes

- `wrangler.jsonc` defines the Worker name, compatibility date, and `assets.directory = "./dist"` with `not_found_handling: "404-page"`.
- If Workers Builds needs to be reconnected: Cloudflare dashboard → **Workers & Pages** → **+ Create application** → **Import a repository / Connect GitHub** → select this repo → project name **`cascadia-living-nubobot`** → build `npm run build` → deploy `npx wrangler versions upload` → **Protect with Cloudflare Access ON** → Preview builds OFF.
- If Access is ever missing after a deploy, recreate an Access app for `cascadia-living-nubobot.johnson-bryce.workers.dev` with a single allow policy for the owner's email. (The UI toggle did not automatically create the policy on first deploy; the app was added explicitly.)
- No custom domain is connected yet. Custom domain + removing Access happen only at public launch.
- Cloudflare Pages was attempted earlier but rejected because the Pages GitHub integration was not installed; **the site runs on a Worker, not Pages**.

---

## 2. Quick start

Requires **Node 22+**.

```bash
git clone https://github.com/RoosterJoose/Cascadia-Living-NuboBot.git
cd Cascadia-Living-NuboBot
npm ci
npm run dev        # local dev server
npm run build      # production build → dist/ (also restores image assets first)
npm run preview    # preview built site
npm test           # Worker tests run automatically before the build
```

`predev` and `prebuild` automatically run `scripts/prepare-assets.mjs` to decode the image chunks in `assets-chunks/` into `public/images/*.webp` and `public/logo.webp` (those generated files are gitignored). No manual step is needed.

---

## 3. What is built

### Pages (17 static pages)

- `/` — Home: cinematic scene-cycling hero, persistent Guided Finder, pinned 3-chapter scroll film, scroll-lit manifesto, featured preview collection, Private Collection glass panel, neighborhood teasers, journal teaser, closing CTA.
- `/properties/` — natural-language search, filters (county, setting, price, bedrooms), sorting, empty state, save-to-shortlist.
- `/properties/[slug]/` — six dynamic sample listing pages: cinematic framed hero + gallery thumbnails, key facts strip, story, features, amenities, illustrative floorplan SVG, neighborhood context, mortgage calculator, Private Showing form, virtual-tour placeholder, related properties.
- `/areas/` — interactive stylized SVG regional map with clickable pins and live detail panel; all eight communities also listed below.
- `/sell/` — 3-step legacy property valuation/consultation flow with progress meter, validation, summary and confirmation.
- `/insights/` and `/insights/[slug]/` — journal index and three full editorial articles.
- `/about/` — brand story, principles, founder placeholder note, pre-launch disclosure.
- `/contact/` — contact form that carries Guided Finder preferences + saved shortlist into the message and context panel.
- `/404` — styled not-found page.

### Signature / 2027-style features

- **Cinematic home hero** — three crossfading full-bleed scenes with slow zoom; gold frame corners; chapter labels; persistent Guided Finder.
- **Pinned scroll film** — 340vh scroll section with sticky full-screen stage, three scenes/slides (*By Water*, *By Land*, *Where You Belong*), background scale, clickable chapter HUD, progress line, counter.
- **Manifesto scroll text** — statement fills in word-by-word on scroll (JS wraps words into `.word` spans with `.lit`).
- **Private Collection** — exclusivity/off-market panel over parallax interior imagery.
- **Page-wide cinema chrome** — film grain overlay, custom gold ring cursor (fine pointers), curtain page transitions between internal links, scroll progress bar, drifting page-hero backgrounds, framed page heroes + vertical scroll cue.
- **Guided Finder** — Waterfront / Legacy acreage / Both + budget slider; updates curated match; saves prefs to `localStorage`; contact page reads them.
- **Shortlist** — save hearts on cards/detail pages, persistent drawer, carried into contact message.
- **Properties** — natural-language search (token matching, stopwords stripped), filters, sort, empty state.
- **Property detail** — working gallery, mortgage estimate calculator, showing form success state, tour placeholder toast.
- **Areas** — clickable pins (`data-area`) update detail panel and link to filtered properties.
- **Journal** — editorial article pages with sticky sidebar CTA.
- **Sell valuation** — 3-step form with validation, progress indicator, success state, local summary.
- **Accessibility & performance** — skip link, semantic landmarks, focus-visible outlines, reduced-motion support (pinned cinema becomes stacked static slides, manifesto words all lit, cursor disabled, no animations), optimized WebP images, static output, no JS framework.
- **SEO** — unique titles/descriptions, canonical, Open Graph/Twitter, `RealEstateAgent` JSON-LD in `Base.astro`, sitemap, robots, favicon, 404.

---

## 4. Project structure

```
.
├─ public/
│  ├─ favicon.svg
│  ├─ logo.webp             (generated from chunks; gitignored)
│  ├─ images/*.webp         (generated from chunks; gitignored)
│  ├─ robots.txt
│  ├─ sitemap.xml
│  └─ scripts/site.js       shared global behavior
├─ assets-chunks/           base64 chunks of all WebP images + logo (committed)
├─ scripts/
│  └─ prepare-assets.mjs    decodes assets-chunks → public/
├─ src/
│  ├─ components/
│  │  ├─ Header.astro       fixed nav, mobile menu
│  │  ├─ Footer.astro       footer brand/links/contact/legal
│  │  └─ PropertyCard.astro reusable listing card + save button + data-* filter attributes
│  ├─ data/
│  │  ├─ site.js            brand/contact/legal placeholders
│  │  ├─ listings.js        6 sample properties + settingFilters
│  │  ├─ areas.js           8 communities with map pin coordinates
│  │  └─ journal.js         3 articles with block content
│  ├─ layouts/Base.astro    head/SEO/fonts, page curtain, cursor, header/footer, shortlist drawer, toast, site-listings JSON
│  ├─ pages/                index, about, areas, contact, sell, 404, properties/*, insights/*
│  └─ styles/global.css     design tokens, shared components, page-hero, footer, forms, drawers, chrome
├─ astro.config.mjs         site URL, static output
├─ wrangler.jsonc           Cloudflare Worker static-assets config
├─ package.json             scripts + astro 5.7.3 + wrangler ^4
├─ tsconfig.json
└─ README.md
```

Local-only files not committed: `test.mjs`, `test-cinema.mjs`, `node_modules/`, `dist/`, `.astro/` (intentionally ignored; installs resolve `astro` from the pinned version in `package.json`).

---

## 5. Architecture & key implementation notes

### Data model

- **`src/data/site.js`** — brand name, email, phone, counties, legal/disclaimer strings. **Update placeholders here.**
- **`src/data/listings.js`** — array of objects:
  `slug, title, location, areaSlug, county, setting, settingTags, price, priceLabel, beds, baths, acres, sqft, year, image, gallery[], tagline, story[], features[], amenities[], keywords, featured`.
  `setting` must match one of the filter options (`Waterfront`, `Legacy acreage`, `Waterfront acreage`). Property detail pages are generated from `slug` via `getStaticPaths`.
- **`src/data/areas.js`** — `slug, name, county, kind, x, y, image, short, description, bestFor[]`. `x`/`y` are approximate percentages on the stylized map panel (not geographic coordinates). `areaSlug` in listings links to areas.
- **`src/data/journal.js`** — `slug, title, category, date, readTime, image, excerpt, blocks[]` where block types are `p`, `h2`, `quote`.

### Shared behavior — `public/scripts/site.js`

Exposes `window.CL`:
- `listings` (from embedded `#site-listings` JSON)
- `getPrefs()` / `setPrefs(patch)` → `localStorage.cl_prefs` (`{ mode, budget }`)
- `getShortlist()` / `isSaved(slug)` / `toggleSave(slug)` → `localStorage.cl_shortlist` (array of slugs)
- `toast(msg)`
- `syncShortlistUI()` — updates `.save-btn[data-slug]`, count badge, drawer contents

Other runtime features:
- header scrolled state, mobile nav, scroll progress
- IntersectionObserver reveal for `.reveal` (delays `.reveal-d1/d2/d3`)
- generic `[data-parallax]` scroll offset → CSS `--parallax-y`
- page curtain transition: intercepts internal `<a href>` clicks (ignores hash, external, mailto/tel, modifier keys, `_blank`), adds `.leaving` to `#pageCurtain`, navigates after 380ms
- custom cursor on `(hover: hover) and (pointer: fine)` when reduced-motion is off
- shortlist drawer (`#shortlistBtn`, `#shortlistDrawer`, `#drawerBackdrop`, `#drawerClose`, `#drawerList`)

LocalStorage keys (client-side only):
- `cl_prefs` — guided finder
- `cl_shortlist` — saved property slugs
- New form submissions are never written to local storage. Existing historical entries remain on their original device.

### Home page specifics — `src/pages/index.astro`

Scoped CSS + one inline script:
- Hero scenes: `.hero-scene` (3 layers) with `.active`; JS rotates every 6.2s when not reduced-motion; first scene `hero-water`, then `hero-house`, `hero-forest`.
- Guided Finder — same persistence logic; match modes map to listing images/titles.
- Pinned cinema — `#story.cinema` (height 340vh; 320vh mobile). Sticky `.cinema-stage`; scenes `.cinema-scene` (3), slides `.cinema-slide` (3), HUD buttons `.hud-item[data-cinema-go]`, progress `[data-cinema-progress]`, counter `[data-cinema-count]`. JS maps scroll progress through section to index 0–2, toggles `.active`, scales active scene `1.085 → 1.035`, click HUD scrolls to chapter.
- Manifesto — `[data-manifesto]` is traversed at runtime, text nodes wrapped in `<span class="word">`; scroll progress sets `.lit` sequentially. `em` text is preserved.
- Private Collection & closing backgrounds use `data-parallax`.
- Reduced-motion CSS turns cinema into stacked visible slides, hides HUD, forces all manifesto words lit.

### Design system

`src/styles/global.css` root tokens:
- `--night:#051518`, `--deep:#0a2428`, `--deep2:#082024`, `--panel:rgba(10,32,35,.62)`
- `--gold:#d7b87a`, `--gold-soft:#edd7a8`, `--mist:#ece5d6`, `--muted:rgba(236,229,214,.66)`, `--teal:#6cb3ad`
- Fonts (Google Fonts in `Base.astro`): **Cormorant Garamond** (display serif) + **Manrope** (sans)
- Direction: **"Pacific Dusk"** — cinematic dark Northwest luxury; glass panels, gold/teal accents, grain overlay, framed heroes.
- Global classes: `.wrap`, `.eyebrow`, `.btn` variants (`.btn-gold`, `.btn-outline`, `.btn-ghost`, `.btn-sm`), `.link-arrow`, `.page-hero`, `.page-hero-bg`, `.section`, `.section-deep`, `.section-night2`, `.prop-grid`, `.prop-card`, `.form-card`, `.field`, `.chips/.chip`, `.reveal`, `.footer-*`, `.shortlist-*`, `.toast`, `.page-curtain`, `.cursor-*`.
- Important fix kept in place: `.footer-brand img { width:210px; height:auto }` — always set `height:auto` with CSS width when using `width`/`height` attributes on images (header `.brand img` similarly has `height:auto`), otherwise logos squash to attribute height.

---

## 6. Image assets (chunk pipeline)

Because the site was pushed through a connector with per-call payload limits, images are stored in `assets-chunks/` as base64 text chunks (~50,000 chars each):

```
assets-chunks/
  logo.webp.001, .002
  images/hero-forest.webp.001 … .005
  images/hero-house.webp.001 … .005
  images/hero-water.webp.001 … .004
  images/interior-1.webp.001 … .003
  images/listing-1.webp.001 … .003
  images/listing-2.webp.001 … .005
  images/listing-3.webp.001 … .003
  images/listing-4.webp.001 … .005
```

`scripts/prepare-assets.mjs` groups chunks by filename prefix, sorts, concatenates base64, decodes, and writes `public/<name>` (e.g. `public/images/hero-forest.webp`, `public/logo.webp`). It runs on `predev` and `prebuild`.

**To replace/add an image** (if keeping the chunk approach):
1. Optimize to WebP (current images are 1400px wide, quality ~74; logo 900px wide transparent WebP).
2. Generate base64 and split into chunks of ≤ 50,000 chars; write to `assets-chunks/images/<filename>.webp.001`, `.002`, …
3. Remove old chunk files for that image; keep same public path (or update `image`/`gallery` fields).
4. `npm run build` restores and copies to `dist/`; push changed chunks + source references to GitHub.
Alternatively, once you have normal git access with no connector limits, you can commit `public/images/*.webp` directly and simplify/remove the chunk pipeline (remember to adjust `.gitignore`, `scripts/prepare-assets.mjs`, and `prebuild/predev` if you do).

Current imagery is placeholder stock (modern homes/lakes/mountains) — **not** actual Snohomish/Skagit photography. Replacing it with real Pacific Northwest waterfront/acreage brand photography is the biggest visual upgrade still available.

---

## 7. What is placeholder and must be replaced before launch

Edit `src/data/site.js` unless noted:
- **Email:** `hello@cascadialiving.com` (placeholder) — contact/footer/JSON-LD.
- **Phone:** `(360) 555-0148` + `tel:+13605550148` (placeholder).
- **Legal/licensure:** `licenseNote`, `disclaimer`, footer; About founder note; pre-launch badges throughout. Replace once licensed and once brokerage name/address/license number are known.
- **Founder name/bio:** About page uses placeholder narrative ("I'm completing Washington real estate licensure…"); add real name, bio, headshot when ready.
- **Listings:** six sample listings clearly labeled `Sample preview listing`; no MLS IDs, no real offers. Swap to real MLS/IDX feed or import data once licensed; preserve `setting` filter values and required fields.
- **Forms:** Access-only intake now uses POST /api/inquiry. Use synthetic details only. Verify Turnstile, rate limits, current notices and public-site authentication design before any public launch. This endpoint deliberately requires the private Access session.
- **Virtual tour:** "Virtual tour · coming soon" button is a placeholder toast hook on property details.
- **Map:** stylized SVG illustration, not a live GIS/map API. If a real map is wanted, use Mapbox/Google Maps/Leaflet with an API key; keep the existing areas data as content.
- **Journal articles:** sample editorial copy/dates (Feb/Jan/Dec 2027); replace/add real articles via `src/data/journal.js`.
- **Social links / privacy / terms / accessibility / DMCA / Equal Housing:** not yet present; add legal pages before public launch (Washington real estate advertising rules, brokerage disclosure, privacy policy, terms).
- **Analytics:** none installed; add privacy-friendly analytics (e.g., Cloudflare Web Analytics) before launch, not in preview if not wanted.

---

## 8. Deployment & verification checklist

Production uses a private combined release. This public checkout supplies the website and base intake code. Merge website updates into the private release checkout, run the locked build and tests, and verify the combined Worker and asset bindings before separate promotion. Promoting a public-only build removes the owner reports. Preserve Cloudflare Access throughout.


```bash
npm ci
npm run build        # expect: 17 page(s) built
npm run preview      # local static preview
```

After pushing to `main`, Cloudflare Workers Builds auto-runs `npm run build` and `npx wrangler versions upload`. Verify:
1. Cloudflare dashboard → Worker `cascadia-living-nubobot` shows a new staged version. Verify the production version is still the approved private release.
2. `curl -I https://cascadia-living-nubobot.johnson-bryce.workers.dev/` returns **302** to Cloudflare Access login (from an unauthenticated client).
3. Signed-in owner can load home, navigate to Properties, filter/search/save, open property detail (calculator + showing form), Areas pins, Sell steps, Insights articles, Contact context carryover.
4. Hard-refresh if old cached HTML appears (`cache-control: max-age=0, must-revalidate`).
5. Check mobile at 390px and reduced-motion setting; verify no console errors.

Manual QA already performed (at time of handoff): guided finder persistence, property search/filter/sort, shortlist drawer, mortgage calculator, gallery, area pin switching, sell valuation submit, contact context carryover, mobile menu, cinematic scroll scene switching 01→03, manifesto lit words, curtain transition to `/properties/`, console error free.

---

## 9. Recommended roadmap (next work)

1. **Visual/content elevation**
   - Replace stock imagery with real Cascadia Living / Pacific Northwest photography (waterfront, Skagit farmland, Camano, legacy acreage).
   - Add real founder portrait/bio, real brand copy review, real contact details.
   - Optional signature additions: PNW-specific hero footage/scroll sequences, refined page-hero variations, property detail cinematic scroll metrics, accessible before/after lightboxes.
2. **Lead pipeline (highest functional priority)**
   - Real form delivery + CRM + email notifications + Turnstile spam protection + branded confirmation emails. Private D1 intake is implemented. Prove CRM readback with authorized test data before enabling any public delivery.
3. **MLS/IDX & listing automation (only after licensure/MLS approval)**
   - Replace `src/data/listings.js` sample data with feed sync/build step; honor MLS display rules/attribution; remove "Sample preview listing" tags; add real listing detail data/media; saved searches/alerts.
4. **Legal/compliance & launch readiness**
   - Brokerage/license disclosures, privacy policy, terms, accessibility statement, Equal Housing; remove pre-launch disclaimers; update `site.js` and footer.
   - Consider making GitHub repo private (check Cloudflare Workers Builds connection still works) and scan repo for secrets.
5. **Launch**
   - Connect custom domain to the Worker (`cascadia-living.com` or chosen domain) + DNS; update `astro.config.mjs` `site` and `public/sitemap.xml`/robots; add Cloudflare Web Analytics/Search Console; remove Cloudflare Access protection only when ready; verify production redirects/404/OG images; submit sitemap.
6. **Ongoing**
   - Keep `main` always deployable; use branches/PRs for experiments if multiple people/agents work; tests can be scripted with `puppeteer-core` (not committed; install with `npm i --no-save puppeteer-core` or add as devDependency if creating committed tests).

---

## 10. Handoff for a new agent / developer

1. Read this README and `AGENTS.md` first.
2. Clone repo, `npm ci`, `npm run build`, `npm run dev`.
3. Confirm Cloudflare Worker `cascadia-living-nubobot` and its Access app exist; **do not modify any other Cascadia workers/Access apps**.
4. Make focused edits in `src/` (and `assets-chunks/` if imagery changes); never commit `public/images/`, `public/logo.webp`, `node_modules/`, `dist/`, or local test scripts.
5. Build locally and screenshot/verify changes before pushing.
6. Push to `main` → verify the staged build and current production version → verify HTTP 302 for unauthenticated request and preview renders.
7. Update this README when you add/change infrastructure, placeholders, or features.

**Ownership/access:** site belongs to the Cascadia Living owner. GitHub repo, Cloudflare account, domain registrar, and Siteglade account are held by the owner. Do not store credentials or personal allowlist info in this public repo.

## Private intake operations

Astro emits static pages. The NuboBot Worker handles /api/inquiry before asset lookup. It validates the Cloudflare Access JWT, origin, exact form version, permission, field limits and sample listing identity. Access must remain enabled on the whole site. Do not bind a public hostname. Preview URLs are disabled. D1 binding INTAKE uses worker/schema.sql. Use synthetic data only. Never print submission bodies or keys.

The default is preview storage only. A receipt shows persistence, not delivery or an appointment. Even with the dedicated CRM_API_KEY encrypted secret set, dispatch requires CRM_DELIVERY_ENABLED set to true as a separate Worker secret. No other site's secrets are used. Verify approved CRM routing, sender and licensing before enabling. Only new entries become pending. Old preview data is never promoted. The scheduled worker handles one pending item per minute. Contact ambiguity, scope drift and uncertain writes stop processing. Review pending, stuck processing and review states by reference. Check the CRM note, receipt, event run and task before any manual recovery. Accepted means the API accepted the event, not that an email arrived. No customer marketing, booking or deal creation is requested.

Use Node 22.13+ for node --test worker/intake.test.mjs. Static Astro preview alone lacks the Worker. Use Wrangler with an authenticated private environment for a real receipt. To disable delivery, unset the delivery switch and reconcile outstanding items. For rollback, restore the previous Worker deployment, keep Access enabled and retain the private ledger for reconciliation.
