# BTO Calculator

Singapore Build-To-Order (BTO) financial calculator for couples: Enhanced CPF Housing Grant (EHG) estimate, multi-stage downpayment timeline, ancillary fees, and Mortgage Servicing Ratio (MSR) check.

**Temp brand:** BTO Calculator — replace with your domain name in `app/layout.tsx` metadata and the page header once DNS is live.

## Stack

- Next.js (App Router) + TypeScript
- Pure calculation engine in `lib/calculations/`
- Client-side only (no accounts, no data sent to a server)

## Local development

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
```

## Live deployment

- **Production URL:** https://bto-calculator.vercel.app
- **Vercel project:** `marcus-projects-f0a23898/bto-calculator`

## Deploy (GitHub + Vercel)

Vercel production is already live via CLI. To also connect GitHub for auto-deploys on push:

1. Authenticate GitHub CLI: `gh auth login`
2. Create and push the repo:

```bash
gh repo create bto-calculator --public --source=. --remote=origin --push
```

3. In Vercel → Project → **Settings → Git** → connect the GitHub repository (enables preview/production deploys on every push).

4. After you buy a domain:
   - Vercel project → **Settings → Domains** → add your domain.
   - Point DNS as Vercel instructs (usually A/CNAME records at your registrar).
   - Update the site title/header from “BTO Calculator” to your domain brand.

## Custom domain checklist

- [ ] Purchase domain at your registrar
- [ ] Add domain in Vercel Domains
- [ ] Update DNS records
- [ ] Change `metadata.title` in `app/layout.tsx`
- [ ] Change the `h1` brand text in `app/page.tsx`

## Disclaimer

Estimates only. Not an official HDB/CPF tool. Rules referenced from publicly published sources including the [Endowus BTO finance guide](https://endowus.com/insights/planning-finances-hdb-bto) (as of Sep 2024).
