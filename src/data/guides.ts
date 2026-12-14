export interface GuideRecordTemplate {
  label: string;
  type: 'TXT' | 'CNAME' | 'MX';
  host: string;
  value: string;
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface SeoGuide {
  slug: string;
  title: string;
  metaDescription: string;
  badge: string;
  readTime: string;
  intro: string;
  defaultAuditDomain: string;
  steps: Array<{ heading: string; body: string }>;
  records: GuideRecordTemplate[];
  faqs: GuideFaq[];
}

export const SEO_GUIDES: SeoGuide[] = [
  {
    slug: 'google-workspace-dmarc-spf-setup',
    title: 'Google Workspace SPF, DKIM & DMARC Setup Guide (2026)',
    metaDescription:
      'Step-by-step guide to configuring SPF, 2048-bit DKIM, and DMARC for Google Workspace so your business emails stop landing in Gmail spam.',
    badge: 'Google Workspace',
    readTime: '4 min read',
    intro:
      'Google and Yahoo require all domains sending bulk or business email to publish valid SPF, DKIM, and DMARC records. Here is the exact DNS setup for Google Workspace.',
    defaultAuditDomain: 'google.com',
    steps: [
      {
        heading: '1. Publish the Google Workspace SPF Record',
        body: 'Add a single TXT record on your root domain (@) authorizing Google mail servers. If you already have an SPF record for Mailchimp or Shopify, merge them into one record instead of creating a second TXT record.',
      },
      {
        heading: '2. Generate & Activate 2048-bit DKIM in Google Admin',
        body: 'Open admin.google.com → Apps → Google Workspace → Gmail → Authenticate email. Generate a 2048-bit key (selector "google"), add the TXT record at google._domainkey, wait 10 minutes, and click "Start authentication".',
      },
      {
        heading: '3. Add a DMARC Record at _dmarc',
        body: 'Start with p=none for 2 weeks to monitor aggregate reports, then upgrade to p=quarantine or p=reject to block spoofing and improve inbox placement.',
      },
    ],
    records: [
      {
        label: 'Google Workspace SPF',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com ~all',
      },
      {
        label: 'Starter DMARC Policy',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'How many DNS lookups does include:_spf.google.com use?',
        answer:
          'Google Workspace SPF typically consumes 3 to 4 recursive DNS lookups out of your 10-lookup budget.',
      },
      {
        question: 'Why does Gmail still say DKIM is not active after adding the TXT record?',
        answer:
          'You must return to the Google Admin Console and click "Start authentication" after DNS propagation finishes.',
      },
    ],
  },
  {
    slug: 'microsoft-365-email-authentication',
    title: 'Microsoft 365 (Exchange Online) SPF, DKIM & DMARC Fix Guide',
    metaDescription:
      'Fix Microsoft 365 email deliverability issues. Exact SPF include, dual CNAME DKIM selectors (selector1 & selector2), and DMARC setup.',
    badge: 'Microsoft 365',
    readTime: '4 min read',
    intro:
      'Microsoft 365 uses two rotating CNAME records for DKIM (selector1 and selector2) and requires strict SPF + DMARC alignment to pass modern spam filters.',
    defaultAuditDomain: 'microsoft.com',
    steps: [
      {
        heading: '1. Configure Microsoft 365 SPF',
        body: 'Ensure your root TXT record includes spf.protection.outlook.com. Never publish two separate v=spf1 records on the same domain.',
      },
      {
        heading: '2. Publish Selector1 & Selector2 CNAMEs',
        body: 'In the Microsoft 365 Defender portal (Email authentication → DKIM), copy the two CNAME targets for selector1._domainkey and selector2._domainkey, add them to your DNS, and toggle DKIM signing to Enabled.',
      },
      {
        heading: '3. Enforce DMARC',
        body: 'Publish your _dmarc TXT record with an aggregate reporting mailbox so you can verify all third-party tools pass alignment.',
      },
    ],
    records: [
      {
        label: 'Microsoft 365 SPF',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:spf.protection.outlook.com ~all',
      },
      {
        label: 'Microsoft 365 DMARC',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'Does Microsoft 365 use TXT or CNAME for DKIM?',
        answer:
          'Microsoft 365 uses two CNAME records (selector1._domainkey and selector2._domainkey) so Microsoft can rotate keys automatically.',
      },
    ],
  },
  {
    slug: 'shopify-email-deliverability-fix',
    title: 'Shopify Email Authentication Fix: Stop Order Emails Going to Spam',
    metaDescription:
      'Fix Shopify order confirmations and marketing emails landing in spam. Authenticate your custom domain with Shopify DKIM CNAMEs, SPF, and DMARC.',
    badge: 'E-commerce',
    readTime: '3 min read',
    intro:
      'Since Gmail and Yahoo tightened sender rules, unauthenticated Shopify stores see order confirmations and abandoned-cart emails flagged as spam. Authenticate your domain in 5 minutes.',
    defaultAuditDomain: 'shopify.com',
    steps: [
      {
        heading: '1. Authenticate Domain in Shopify Settings',
        body: 'Go to Shopify Admin → Settings → Notifications → Sender email → Authenticate your domain. Shopify will give you 4 CNAME records to paste into your DNS.',
      },
      {
        heading: '2. Include Shopify in Your Root SPF Record',
        body: 'Add include:shops.shopify.com to your existing v=spf1 record alongside your business email provider (such as Google Workspace or Zoho).',
      },
      {
        heading: '3. Verify DMARC Policy',
        body: 'Ensure a _dmarc TXT record exists on your domain. Without DMARC, Gmail may reject or quarantine automated store notifications.',
      },
    ],
    records: [
      {
        label: 'Shopify + Google Workspace Combined SPF',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com include:shops.shopify.com ~all',
      },
      {
        label: 'Store DMARC Record',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'Can I use a @gmail.com sender email on Shopify?',
        answer:
          'No. Sending store notifications from @gmail.com fails DMARC alignment. Always use a custom domain address like support@yourstore.com.',
      },
    ],
  },
  {
    slug: 'fix-spf-too-many-dns-lookups',
    title: 'How to Fix "SPF Too Many DNS Lookups" (10-Lookup PermError)',
    metaDescription:
      'Learn why SPF fails when exceeding 10 DNS lookups (RFC 7208) and how to fix PermError using subdomain delegation, IP flattening, and cleanup.',
    badge: 'SPF Deep Dive',
    readTime: '5 min read',
    intro:
      'RFC 7208 limits every SPF evaluation to a maximum of 10 DNS-querying mechanisms (include, a, mx, ptr, exists, redirect). Exceeding 10 causes an instant PermError and breaks deliverability.',
    defaultAuditDomain: 'hubspot.com',
    steps: [
      {
        heading: '1. Audit Nested Includes with MailScope',
        body: 'A single include: like HubSpot or Salesforce can secretly trigger 2 to 4 nested lookups. Run our Email Audit to view the exact recursive lookup tree.',
      },
      {
        heading: '2. Remove Legacy & Redundant Mechanisms',
        body: 'Delete tools you no longer use, remove unnecessary "a" and "mx" tokens if you send via cloud providers, and never use the deprecated "ptr" mechanism.',
      },
      {
        heading: '3. Isolate Marketing Tools on Subdomains',
        body: 'Instead of cramming Klaviyo, Mailchimp, and SendGrid onto your root domain, send marketing from mail.yourdomain.com with its own clean SPF record.',
      },
    ],
    records: [
      {
        label: 'Lean Root SPF Example',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com include:sendgrid.net ~all',
      },
    ],
    faqs: [
      {
        question: 'Do ip4 and ip6 mechanisms count toward the 10-lookup limit?',
        answer: 'No. Static ip4: and ip6: mechanisms cost 0 DNS lookups.',
      },
    ],
  },
  {
    slug: 'godaddy-dmarc-spf-record-guide',
    title: 'How to Add SPF & DMARC Records in GoDaddy DNS',
    metaDescription:
      'Exact GoDaddy DNS host formatting guide for SPF (@) and DMARC (_dmarc) TXT records so you never accidentally create _dmarc.yourdomain.com.yourdomain.com.',
    badge: 'GoDaddy DNS',
    readTime: '3 min read',
    intro:
      'GoDaddy automatically appends your domain name to the Host/Name field. Typing the full domain into the Host box is the #1 reason GoDaddy DMARC records fail to validate.',
    defaultAuditDomain: 'godaddy.com',
    steps: [
      {
        heading: '1. Open GoDaddy DNS Management',
        body: 'Log in to GoDaddy → My Products → DNS → Manage Zones and select your domain.',
      },
      {
        heading: '2. Use "@" for Root SPF (Not Your Domain Name)',
        body: 'Select Type: TXT, Name: @, Value: your v=spf1 string, TTL: 1 Hour. If a v=spf1 record already exists, edit it instead of adding a duplicate.',
      },
      {
        heading: '3. Use "_dmarc" for DMARC (Not "_dmarc.yourdomain.com")',
        body: 'Select Type: TXT, Name: _dmarc, Value: your v=DMARC1 string. GoDaddy automatically appends your domain.',
      },
    ],
    records: [
      {
        label: 'GoDaddy Host: @',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com ~all',
      },
      {
        label: 'GoDaddy Host: _dmarc',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'How long does GoDaddy DNS take to update?',
        answer: 'Usually 15 to 60 minutes. Use our Live DNS Checker to verify propagation across Google and Cloudflare resolvers.',
      },
    ],
  },
  {
    slug: 'cloudflare-email-dns-setup',
    title: 'Cloudflare DNS Email Setup: SPF, DKIM, DMARC & Proxy Rules',
    metaDescription:
      'Configure SPF, DKIM, and DMARC in Cloudflare DNS without breaking mail delivery. Learn which records must stay DNS-only (grey cloud).',
    badge: 'Cloudflare DNS',
    readTime: '3 min read',
    intro:
      'Cloudflare is one of the fastest DNS hosts available, but enabling the orange proxy cloud on mail-related CNAMEs or A records can silently break email delivery.',
    defaultAuditDomain: 'cloudflare.com',
    steps: [
      {
        heading: '1. Keep Mail Hostnames Grey-Clouded (DNS Only)',
        body: 'Any CNAME used for DKIM (like selector1._domainkey or Shopify CNAMEs) or A record like mail.yourdomain.com MUST be set to DNS Only (grey cloud), never Proxied.',
      },
      {
        heading: '2. Add SPF & DMARC TXT Records',
        body: 'TXT records in Cloudflare are always DNS-only. Paste your v=spf1 record at @ and your v=DMARC1 record at _dmarc.',
      },
      {
        heading: '3. Verify Instantly',
        body: 'Cloudflare DNS updates propagate globally in under 30 seconds. Run a MailScope audit immediately to confirm.',
      },
    ],
    records: [
      {
        label: 'Cloudflare Root SPF',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com ~all',
      },
      {
        label: 'Cloudflare DMARC',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=reject; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'Should DKIM CNAME records be proxied in Cloudflare?',
        answer: 'Never. DKIM CNAMEs must always be set to DNS Only (grey cloud) so mail servers can resolve the public key.',
      },
    ],
  },
  {
    slug: 'proton-mail-custom-domain-spf-dkim-dmarc',
    title: 'Proton Mail Custom Domain Setup: MX, SPF, DKIM & DMARC Guide (2026)',
    metaDescription:
      'Step-by-step DNS setup guide for Proton Mail custom domains. Exact MX records, SPF include (_spf.protonmail.ch), 3 rotating DKIM CNAMEs, and DMARC policy.',
    badge: 'Proton Mail',
    readTime: '4 min read',
    intro:
      'Proton Mail brings end-to-end encrypted email to your own custom domain. To ensure reliable inbox placement and pass Gmail/Yahoo sender requirements, you must configure Proton’s MX, SPF, three rotating DKIM CNAMEs, and DMARC records.',
    defaultAuditDomain: 'proton.me',
    steps: [
      {
        heading: '1. Verify Domain Ownership & Publish Proton MX Records',
        body: 'In Proton Mail Settings → Domain names → Add domain, copy the protonmail-verification TXT record onto @. Then add both Proton Mail Exchange servers: priority 10 pointing to mail.protonmail.ch and priority 20 pointing to mailsec.protonmail.ch.',
      },
      {
        heading: '2. Publish the Proton Mail SPF Record',
        body: 'Add a single TXT record on @ containing include:_spf.protonmail.ch. If you also send transactional or newsletter emails from another tool (e.g., Shopify or Postmark), merge them into the same v=spf1 record.',
      },
      {
        heading: '3. Add All 3 Rotating DKIM CNAME Records',
        body: 'Proton Mail uses three rotating DKIM CNAMEs (protonmail._domainkey, protonmail2._domainkey, and protonmail3._domainkey). If you use Cloudflare DNS, make sure all three CNAME records are set to DNS Only (grey cloud), never Proxied.',
      },
      {
        heading: '4. Enable DMARC at _dmarc',
        body: 'Start with p=none or p=quarantine and include a rua=mailto: address to monitor aggregate reports before moving to full p=reject enforcement.',
      },
    ],
    records: [
      {
        label: 'Proton Mail Primary MX (Priority 10)',
        type: 'MX',
        host: '@',
        value: '10 mail.protonmail.ch',
      },
      {
        label: 'Proton Mail Backup MX (Priority 20)',
        type: 'MX',
        host: '@',
        value: '20 mailsec.protonmail.ch',
      },
      {
        label: 'Proton Mail SPF',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.protonmail.ch ~all',
      },
      {
        label: 'Proton Mail DMARC',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'Why does Proton Mail ask for 3 DKIM CNAME records instead of 1?',
        answer:
          'Proton automatically rotates DKIM keys across protonmail, protonmail2, and protonmail3 for stronger cryptographic security without manual DNS edits.',
      },
      {
        question: 'How many SPF DNS lookups does include:_spf.protonmail.ch use?',
        answer:
          'Proton Mail SPF is very lightweight and uses only 1 DNS lookup out of your 10-lookup RFC 7208 budget.',
      },
    ],
  },
  {
    slug: 'fix-gmail-550-5-7-26-error',
    title: 'How to Fix Gmail Error 550-5.7.26 (Unauthenticated Email Blocked)',
    metaDescription:
      'Fix Gmail bounce error 550-5.7.26 "This mail has been blocked because the sender is unauthenticated". Step-by-step SPF, DKIM, and DMARC fix guide.',
    badge: 'Gmail Error',
    readTime: '4 min read',
    intro:
      'Gmail rejects or bounces messages with error 550-5.7.26 when your sending domain lacks valid SPF or DKIM authentication—or fails DMARC alignment under Google’s sender requirements.',
    defaultAuditDomain: 'gmail.com',
    steps: [
      {
        heading: '1. Audit Your Domain in MailScopeDNS',
        body: 'Run your sending domain at mailscopedns.com to see immediately whether SPF, DKIM, or DMARC is missing, invalid, or exceeding the 10-DNS-lookup limit.',
      },
      {
        heading: '2. Fix Your SPF Record (Single Record, <= 10 Lookups)',
        body: 'Ensure you have only one TXT record starting with v=spf1 on @, that it includes your actual mail sender (e.g., _spf.google.com or sendgrid.net), and that total recursive DNS lookups stay at 10 or fewer.',
      },
      {
        heading: '3. Enable 2048-bit DKIM Signing',
        body: 'Generate a DKIM key inside your email provider’s admin panel, publish the TXT or CNAME record under _domainkey, and click Activate/Start Authentication.',
      },
      {
        heading: '4. Publish a Valid _dmarc Record',
        body: 'Gmail requires a DMARC record at _dmarc.yourdomain.com (at minimum p=none; rua=mailto:...) for bulk and automated senders.',
      },
    ],
    records: [
      {
        label: 'Google Workspace SPF Example',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com ~all',
      },
      {
        label: 'Required DMARC Baseline',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
    ],
    faqs: [
      {
        question: 'Why did Gmail return 550-5.7.26 if I already have an SPF record?',
        answer:
          'Common causes include having two separate v=spf1 records (PermError), exceeding 10 DNS lookups, or sending from a third-party app (like Shopify or a CRM) that is missing from your SPF and DKIM.',
      },
      {
        question: 'Does passing SPF alone fix 550-5.7.26?',
        answer:
          'For bulk senders (5,000+ emails/day), Google requires BOTH SPF and DKIM plus a DMARC record with alignment. Even for smaller senders, having both SPF and DKIM active prevents bounces.',
      },
    ],
  },
  {
    slug: 'klaviyo-spf-dkim-dmarc-setup',
    title: 'Klaviyo Dedicated Sending Domain: SPF, DKIM & DMARC Setup Guide (2026)',
    metaDescription:
      'Set up a Klaviyo branded sending domain with proper DKIM CNAMEs, SPF alignment, and DMARC so your e-commerce campaigns stay out of Gmail and Yahoo spam.',
    badge: 'Klaviyo',
    readTime: '4 min read',
    intro:
      'Sending Klaviyo campaigns from a shared domain hurts inbox placement and fails DMARC alignment. Configuring a dedicated sending subdomain (such as send.yourdomain.com) gives you full DKIM and SPF alignment.',
    defaultAuditDomain: 'klaviyo.com',
    steps: [
      {
        heading: '1. Create a Branded Sending Subdomain in Klaviyo',
        body: 'In Klaviyo Settings → Domains and Hosting → Add sending domain, enter your root domain and a dedicated subdomain like send.yourdomain.com (separate from your main corporate email).',
      },
      {
        heading: '2. Publish Klaviyo’s 4 DNS Records (Keep Cloudflare Grey-Clouded)',
        body: 'Add the 3 CNAME records and 1 TXT verification record provided by Klaviyo into your DNS host. If you use Cloudflare, set all CNAME records to DNS Only (grey cloud).',
      },
      {
        heading: '3. Verify Root Domain DMARC Policy',
        body: 'Klaviyo’s dedicated sending domain aligns Return-Path and DKIM with your root domain. Ensure your root _dmarc record is published with a valid rua reporting address.',
      },
      {
        heading: '4. Warm Up Your New Sending Subdomain',
        body: 'Start by sending your first campaigns to your most engaged 30-day openers and clickers before scaling to your full subscriber list.',
      },
    ],
    records: [
      {
        label: 'Root Domain DMARC for E-commerce',
        type: 'TXT',
        host: '_dmarc',
        value: 'v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com; pct=100',
      },
      {
        label: 'Optional Root SPF with Klaviyo',
        type: 'TXT',
        host: '@',
        value: 'v=spf1 include:_spf.google.com include:klaviyo.com ~all',
      },
    ],
    faqs: [
      {
        question: 'Do I still need include:klaviyo.com in my root SPF if I use a branded sending domain?',
        answer:
          'When you use Klaviyo’s dedicated sending subdomain, Klaviyo manages SPF on that subdomain via CNAME/NS delegation—saving root SPF lookups.',
      },
      {
        question: 'Why does Klaviyo DNS verification fail on Cloudflare?',
        answer:
          'Almost always because one of the CNAME records was left Proxied (orange cloud). Switch all Klaviyo CNAMEs to DNS Only (grey cloud).',
      },
    ],
  },
];
