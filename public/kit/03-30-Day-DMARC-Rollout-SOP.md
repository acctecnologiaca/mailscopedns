# Safe 30-Day DMARC Rollout SOP (`p=none` → `p=reject`)

Jumping straight to `p=reject` on an active business domain can block legitimate invoices, CRM emails, or support tickets that are not yet DKIM/SPF aligned. Follow this 4-stage rollout.

---

## Phase 1: Days 1–10 — Visibility Only (`p=none`)
**Goal:** Discover every tool sending email as your domain without affecting delivery.
- Publish:
  `v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com; adkim=r; aspf=r; pct=100`
- Check your `rua` reports (or connect a DMARC monitoring tool) to list all legitimate sending sources:
  - Primary workspace (Google Workspace / Microsoft 365)
  - Store / transactional (Shopify, Stripe, SendGrid, Postmark, Amazon SES)
  - Marketing / CRM (Klaviyo, Mailchimp, HubSpot, Brevo)
- **Exit Criteria:** Every legitimate sender passes DKIM alignment (`d=yourdomain.com`) or SPF alignment.

---

## Phase 2: Days 11–18 — Soft Quarantine (`p=quarantine; pct=25`)
**Goal:** Test enforcement on 25% of failing traffic.
- Update `_dmarc` to:
  `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=25`
- Monitor support tickets and internal teams for any missing automated emails.
- **Exit Criteria:** Zero legitimate emails quarantined for 7 days.

---

## Phase 3: Days 19–25 — Full Quarantine (`p=quarantine; pct=100`)
**Goal:** Send 100% of unauthenticated/spoofed mail to spam.
- Update `_dmarc` to:
  `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100`
- Re-run MailScope Audit at https://mailscopedns.com to confirm `DMARC: Pass`.

---

## Phase 4: Day 26–30 — Full Enforcement (`p=reject`)
**Goal:** Completely block spoofed emails from reaching inboxes or spam folders.
- Update `_dmarc` to:
  `v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc@yourdomain.com; pct=100`
- Keep `rua=mailto:...` active permanently so you are alerted if a team adds a new unauthenticated tool later.
