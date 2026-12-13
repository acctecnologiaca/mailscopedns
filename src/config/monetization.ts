/**
 * Centralized monetization & affiliate partner configuration for MailScope (mailscopedns.com).
 *
 * HOW TO ACTIVATE YOUR AFFILIATE LINKS:
 * 1. Sign up for 2-3 B2B affiliate programs that pay via US Bank ACH (e.g., Wells Fargo) or Crypto (USDT).
 *    Good options to check: EasyDMARC, PowerDMARC, Mailreach, Warmy, Instantly, Brevo, Namecheap/Cloudflare partners.
 * 2. Replace the placeholder `url` values below with your real tracking links.
 */

export interface PartnerRecommendation {
  id: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  /** Replace with your real affiliate link */
  url: string;
  category: 'dmarc' | 'warmup' | 'workspace' | 'dns';
}

export const FREE_FIX_KIT_ZIP_URL = '/kit/MailScope-Email-Deliverability-Fix-Kit.zip';

export const AFFILIATE_DISCLOSURE =
  'Disclosure: Some outbound links are partner links. We may earn a commission at no extra cost to you.';

export const PARTNERS: Record<string, PartnerRecommendation> = {
  dmarcMonitoring: {
    id: 'dmarc-monitoring',
    badge: 'Recommended Partner',
    title: 'Automate DMARC Report Monitoring & Alerts',
    description:
      'Raw DMARC XML reports are hard to read. Use a dedicated DMARC monitoring dashboard to spot unauthorized senders before enforcing p=reject.',
    ctaLabel: 'Explore DMARC Monitoring',
    // TODO: Replace with your EasyDMARC / PowerDMARC affiliate URL
    url: 'https://easydmarc.com/?ref=mailscopedns',
    category: 'dmarc',
  },
  deliverabilityWarmup: {
    id: 'email-warmup',
    badge: 'Recommended Partner',
    title: 'Warm Up New Domains & Protect Inbox Placement',
    description:
      'Sending cold outreach or transactional campaigns on a fresh domain? Automated inbox warmup builds sender reputation safely.',
    ctaLabel: 'See Warmup Tools',
    // TODO: Replace with your Mailreach / Warmy / Instantly affiliate URL
    url: 'https://www.mailreach.co/?via=mailscopedns',
    category: 'warmup',
  },
  googleWorkspace: {
    id: 'google-workspace',
    badge: 'Recommended Partner',
    title: 'Professional Business Email on Your Custom Domain',
    description:
      'Upgrade from free @gmail.com addresses to custom domain email with native DKIM, SPF, and enterprise spam protection.',
    ctaLabel: 'Get Google Workspace',
    // TODO: Replace with your Google Workspace referral link
    url: 'https://workspace.google.com/?ref=mailscopedns',
    category: 'workspace',
  },
  cloudflareDns: {
    id: 'cloudflare-dns',
    badge: 'Free & Fast DNS',
    title: 'Switch to Fast Anycast DNS with Built-In Email Routing',
    description:
      'Tired of slow DNS propagation or clunky registrar panels? Cloudflare DNS propagates in seconds and offers free email forwarding.',
    ctaLabel: 'Try Cloudflare DNS',
    url: 'https://www.cloudflare.com/dns/',
    category: 'dns',
  },
};
