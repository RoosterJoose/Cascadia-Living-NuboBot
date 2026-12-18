# Cascadia Living

A cinematic, modern real estate website for **Cascadia Living** — high-end waterfront and legacy acreage properties in Snohomish and Skagit Counties, Washington. Built with **Astro** (static output) and vanilla JS/CSS with minimal dependencies.

> Pre-launch preview. Listings, contact details, forms, and valuation results are illustrative placeholders. Cascadia Living is not yet a licensed brokerage or agent. Do not publish publicly until licensure and final contact/brokerage details are in place.

## Getting started

```bash
npm install
npm run dev      # local development
npm run build    # production build to dist/
npm run preview  # preview production build
```

Requires Node 22+.

## What's included

- **Home** — cinematic hero, persistent Guided Finder, parallax scroll-storytelling chapters, featured collection, journal, neighborhoods, closing CTA.
- **Properties** — natural-language search, filters (county, setting, price, bedrooms), sorting, empty state, save-to-shortlist with persistent drawer.
- **Property details** — dynamic pages for six sample listings, gallery, facts, amenities, illustrative layout, neighborhood context, mortgage calculator, virtual-tour hook, private showing form.
- **Neighborhoods** — interactive stylized map of Snohomish & Skagit communities with clickable pins and detail panel.
- **Sell** — 3-step legacy property valuation/consultation flow.
- **Journal** — three editorial sample articles with detail pages.
- **About / Contact** — honest pre-launch story and a contact form that carries Guided Finder preferences and saved shortlist into the request.
- **Polish** — mobile menu, scroll progress, page transitions, reveal/parallax motion, reduced-motion support, SEO metadata + schema, sitemap, robots, custom 404.

## Project structure

```
src/
  components/     Header, Footer, PropertyCard
  data/           site.js, listings.js, areas.js, journal.js
  layouts/        Base.astro
  pages/          index, properties, areas, sell, about, insights, contact, 404
  styles/         global.css
public/
  images/         local imagery
  scripts/site.js shared behavior (navigation, reveal, parallax, shortlist)
  logo.webp        Cascadia Living logo
  favicon.svg     site icon
  robots.txt / sitemap.xml
```

## Image assets

To keep the repository text-friendly, the WebP imagery lives in `assets-chunks/` as base64 chunks. `scripts/prepare-assets.mjs` runs automatically before `dev` and `build` to restore `public/images/*.webp` and `public/logo.webp`. You normally don't need to touch the chunks.

## Placeholders to replace before launch

Edit `src/data/site.js`:
- `email` — currently `hello@cascadialiving.com`
- `phone` / `phoneHref` — currently `(360) 555-0148`
- `licenseNote` / `disclaimer` — update after licensure and brokerage details are final

Other placeholder areas:
- **Listings** (`src/data/listings.js`) are sample properties labeled "Sample preview listing". Replace with real MLS/IDX data later. No MLS IDs are faked.
- **Forms** (contact, showing, valuation) validate and store locally (`localStorage`) with confirmation states only — no emails are sent. Connect a backend/form handler or CRM before launch.
- **Tour buttons** are placeholder hooks for a 3D/virtual tour integration.
- **Imagery** is local placeholder photography in `public/images/`.
- **Map** is a stylized regional illustration, not a live GIS map.

## Deployment notes

- Static build: `npm run build` → output directory `dist`
- Ready for Cloudflare Pages (build command `npm run build`, output `dist`, Node 22).
- Keep pre-launch deployments private (Cloudflare Access/password) until ready to launch.
