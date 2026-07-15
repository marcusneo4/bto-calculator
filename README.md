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

## Deploy (GitHub + Vercel)

1. Create a GitHub repository and push this project to `main`.
2. In [Vercel](https://vercel.com): **Add New Project** → import the GitHub repo → Deploy (framework: Next.js detected automatically).
3. After you buy a domain:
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
