# Client Email Deliverability Audit Report

**Client Domain:** `example.com`  
**Audit Date:** `YYYY-MM-DD`  
**Prepared By:** `[Your Agency / Consultant Name]`  
**Live Audit Tool:** https://mailscopedns.com

---

## 1. Executive Summary

| Metric | Current Status | Target Status |
| :--- | :--- | :--- |
| **MailScope Health Score** | `__/100 (Grade _)` | `90+/100 (Grade A/A+)` |
| **Detected Mail Provider** | `[Google Workspace / M365 / Other]` | Verified |
| **DNS Host** | `[Cloudflare / GoDaddy / Namecheap]` | Verified |
| **MX Routing** | `[Pass / Fail]` | Pass |
| **SPF Record & Lookups** | `[X / 10 lookups]` | Pass (`<= 8/10 lookups`) |
| **DMARC Policy** | `[Missing / p=none / p=quarantine]` | `p=quarantine` or `p=reject` |
| **DKIM Signing** | `[Active / Not Detected]` | Active (2048-bit key) |

### Key Findings
1. **Primary Issue:** `[e.g., Missing DMARC record causes Gmail/Yahoo bulk-sender rejections.]`
2. **Secondary Issue:** `[e.g., SPF record uses 11 DNS lookups (PermError).]`
3. **Opportunity:** `[e.g., Enable TLS-RPT and upgrade DMARC to p=quarantine after 14 days.]`

---

## 2. Exact DNS Changes Required

| Record Type | Host / Name | Value | TTL | Action |
| :--- | :--- | :--- | :--- | :--- |
| `TXT` | `@` | `v=spf1 include:_spf.google.com ~all` | `3600` | Update existing SPF |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@example.com; pct=100` | `3600` | Add new record |
| `TXT` | `google._domainkey` | `v=DKIM1; k=rsa; p=...` | `3600` | Add & activate in Admin |

---

## 3. Rollout & Verification Checklist
- [ ] Back up existing DNS zone file before making changes.
- [ ] Apply SPF / DKIM / DMARC updates (never publish two `v=spf1` records).
- [ ] Verify propagation on https://mailscopedns.com/dns.
- [ ] Re-run MailScope Audit and confirm score >= 85/100.
- [ ] Schedule Day-14 review to move DMARC from `p=none` to `p=quarantine`.
