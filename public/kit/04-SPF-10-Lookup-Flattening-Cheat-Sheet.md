# SPF 10-Lookup Flattening & Cleanup Cheat Sheet (RFC 7208)

Every SPF evaluation allows a **maximum of 10 DNS-querying mechanisms** (`include`, `a`, `mx`, `ptr`, `exists`, `redirect`) — **including nested lookups** inside each `include:`. Exceeding 10 causes an instant `PermError` and fails SPF.

---

## 1. Lookup Cost Quick Reference

| Mechanism | DNS Lookup Cost | Notes |
| :--- | :--- | :--- |
| `ip4:` / `ip6:` | **0 lookups** | Static IP ranges never count toward the 10-lookup limit. |
| `all` (`~all`, `-all`) | **0 lookups** | Always place at the very end of the record. |
| `a` / `mx` | **1 lookup each** (+ nested) | Remove if all mail is sent via cloud providers (Google/M365/SendGrid). |
| `ptr` | **1 lookup** (DEPRECATED) | Slow and discouraged by RFC 7208. Delete immediately. |
| `include:domain` | **1 + all nested lookups** | Google Workspace = ~4 lookups; M365 = ~2; Salesforce = ~3. |

---

## 2. 4 Ways to Fix "SPF Too Many DNS Lookups"

1. **Audit Hidden Nested Lookups:** Run your domain at https://mailscopedns.com and expand **"Inspect Recursive SPF Lookup Tree"** to see which `include:` is eating your budget.
2. **Delete Decommissioned Tools:** Remove old marketing or helpdesk includes you stopped using months ago.
3. **Subdomain Delegation (Best Long-Term Fix):**  
   Keep your root domain (`@`) lean for corporate email (`Google Workspace` + `1 transactional sender`). Move bulk marketing and cold outreach to subdomains:
   - `news.yourdomain.com` → `v=spf1 include:servers.mcsv.net ~all`
   - `alerts.yourdomain.com` → `v=spf1 include:sendgrid.net ~all`
4. **Replace Static Single-Server `a`/`mx` with `ip4:`:** If you send from one known VPS IP (e.g., `198.51.100.25`), replace `a mx` (2 lookups) with `ip4:198.51.100.25` (0 lookups).

---

## 3. Common Mistakes to Avoid
- **Duplicate `v=spf1` records:** Having two TXT records starting with `v=spf1` triggers `PermError` immediately.
- **Using `+all`:** Allows anyone on the internet to spoof your domain. Always use `~all` (SoftFail) or `-all` (HardFail).
- **Trailing `include:` after `all`:** Anything placed after `~all` or `-all` is ignored.
