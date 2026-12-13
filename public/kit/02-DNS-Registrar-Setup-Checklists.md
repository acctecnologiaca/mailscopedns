# DNS Registrar Setup Checklists (Cloudflare, GoDaddy, Namecheap, Route 53)

Always back up your existing DNS records before editing. Never create two `v=spf1` TXT records on the same host — merge all authorized senders into one record.

---

## 1. Cloudflare DNS
- [ ] Log in to **Cloudflare Dashboard** → select your domain → **DNS → Records**.
- [ ] **Root SPF (`TXT`):** Click **Add record** → Type: `TXT`, Name: `@`, Content: your `v=spf1 ...` string, TTL: `Auto`.
- [ ] **DMARC (`TXT`):** Type: `TXT`, Name: `_dmarc`, Content: `v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com; pct=100`.
- [ ] **CRITICAL (Grey Cloud Rule):** Any `CNAME` or `A` record used for email/DKIM (e.g. `selector1._domainkey`, `mail.yourdomain.com`, Shopify/Klaviyo CNAMEs) **MUST** have Proxy Status set to **DNS Only (grey cloud)**. Orange-clouding breaks DKIM/MX resolution.
- [ ] Verify propagation within 30 seconds at https://mailscopedns.com/dns.

---

## 2. GoDaddy DNS
- [ ] Log in to **GoDaddy** → **My Products** → **DNS** → **Manage Zones**.
- [ ] **CRITICAL (Host Auto-Append):** GoDaddy automatically appends `.yourdomain.com` to the **Name** field.
  - Use `@` for root SPF (never type `yourdomain.com`).
  - Use `_dmarc` for DMARC (never type `_dmarc.yourdomain.com`, or it becomes `_dmarc.yourdomain.com.yourdomain.com`).
  - Use `google._domainkey` for DKIM (without your domain suffix).
- [ ] Check if an old `v=spf1` record already exists (`TXT` on `@`). **Edit** it instead of adding a second one.
- [ ] Wait 15–60 minutes for propagation and verify on MailScope.

---

## 3. Namecheap Advanced DNS
- [ ] Log in to **Namecheap** → **Domain List** → **Manage** → **Advanced DNS**.
- [ ] Confirm Nameservers are set to **Namecheap BasicDNS** (otherwise edit DNS at your external DNS host like Cloudflare).
- [ ] **SPF (`TXT Record`):** Host: `@`, Value: `v=spf1 ...`, TTL: `Automatic`.
- [ ] **DMARC (`TXT Record`):** Host: `_dmarc`, Value: `v=DMARC1; ...`, TTL: `Automatic`.
- [ ] **DKIM (`TXT` or `CNAME`):** Paste only the prefix before your domain (e.g., `default._domainkey` or `s1._domainkey`).

---

## 4. AWS Route 53
- [ ] Open **AWS Console** → **Route 53** → **Hosted zones** → select your domain.
- [ ] **CRITICAL (Full Hostnames & Quotes):**
  - Leave **Record name** blank for root (`@`), or enter `_dmarc` (Route 53 appends `.yourdomain.com` automatically in the UI).
  - Wrap TXT values in double quotes (`"v=spf1 include:_spf.google.com ~all"`).
  - If a DKIM key exceeds 255 characters, split it into quoted chunks on the same line: `"part1" "part2"`.
