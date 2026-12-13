# MailScope (`mailscopedns.com`) — Email Deliverability, SPF/DKIM/DMARC & DNS Suite

A fast, zero-backend web application for diagnosing email deliverability, auditing recursive SPF lookups, checking DMARC/DKIM alignment, analyzing raw email headers privately in the browser, and verifying global DNS propagation.

## Features
- **Email Deliverability & Auth Audit (`/`, `/audit/:domain`)**: Live MX, SPF (recursive 10-lookup counter + lookup tree), DMARC, DKIM (common + custom selectors), MTA-STS, TLS-RPT, BIMI, and CAA audit with a 0–100 Health Score, provider-aware copy-paste DNS fixes, Markdown export, and Print/PDF export.
- **Interactive SPF & DMARC Builder (`/generator`)**: Point-and-click builder for 16+ email platforms with live RFC 7208 lookup budget tracking.
- **Private Email Header Analyzer (`/headers`)**: 100% client-side RFC 5322 header parser with SPF/DKIM/DMARC verdicts, `From` vs `Return-Path` alignment check, and hop-by-hop delivery delay trace.
- **Live Multi-Resolver DNS Checker (`/dns`)**: Compares Google DNS (`8.8.8.8`), Cloudflare (`1.1.1.1`), and Alibaba Public DNS in real time.
- **Free Agency Email Deliverability Fix Kit (`/kit`)**: 5 downloadable templates, checklists, SOPs, and warmup CSV bundled in `/kit/MailScope-Email-Deliverability-Fix-Kit.zip`.
- **Programmatic SEO Guides (`/guides/:slug`)**: Dedicated setup guides for Google Workspace, Microsoft 365, Shopify, GoDaddy, Cloudflare, and SPF 10-lookup fixes.

## Run Locally
```bash
npm install
npm run dev
```

## Run Tests & Production Build
```bash
npm run test
npm run build
```

## Customize Affiliate Links
Edit `src/config/monetization.ts` to replace the placeholder partner URLs (`PARTNERS`) with your approved B2B affiliate links.

## Free ($0) GitHub Pages Deployment for `mailscopedns.com`
1. Push this repository to GitHub (branch `main`).
2. In GitHub Repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` will automatically run tests, build `dist/`, and deploy on every push to `main`.
4. In your domain registrar (Porkbun / Namecheap) for `mailscopedns.com`, add these DNS records:
   - `A` `@` → `185.199.108.153`
   - `A` `@` → `185.199.109.153`
   - `A` `@` → `185.199.110.153`
   - `A` `@` → `185.199.111.153`
   - `CNAME` `www` → `<your-github-username>.github.io`
5. In GitHub **Settings → Pages → Custom domain**, enter `mailscopedns.com` and enable **Enforce HTTPS**.
