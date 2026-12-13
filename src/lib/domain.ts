/**
 * Sanitizes a user-supplied domain, URL, or email address into a clean lowercase hostname.
 * Returns null if the input is not a valid public-looking hostname.
 */
export function sanitizeDomain(input: string, stripWww = false): string | null {
  if (!input || typeof input !== 'string') return null;

  let value = input.trim().toLowerCase();
  if (!value) return null;

  // Handle email addresses (e.g., alex@example.com -> example.com)
  if (value.includes('@') && !value.includes('://')) {
    const parts = value.split('@');
    value = parts[parts.length - 1] ?? '';
  }

  // Strip protocol if present
  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');

  // Strip path, query, or hash
  value = value.split('/')[0]?.split('?')[0]?.split('#')[0] ?? '';

  // Strip port if present
  value = value.split(':')[0] ?? '';

  // Strip trailing dot
  value = value.replace(/\.+$/, '');

  if (stripWww && value.startsWith('www.')) {
    value = value.slice(4);
  }

  if (!value || value.length > 253) return null;

  // Must contain at least one dot and valid hostname labels
  const labels = value.split('.');
  if (labels.length < 2) return null;

  const tld = labels[labels.length - 1];
  if (!tld || tld.length < 2 || !/^[a-z0-9-]+$/.test(tld) || /^\d+$/.test(tld)) {
    return null;
  }

  const labelRegex = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  for (const label of labels) {
    if (!labelRegex.test(label)) {
      return null;
    }
  }

  return value;
}

/**
 * Extracts the root/registrable domain heuristic (e.g., mail.company.com -> company.com).
 * Handles common two-part public suffixes like .co.uk, .com.au, .com.ve, etc.
 */
export function getRootDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.');
  if (parts.length <= 2) return hostname;

  const secondLevel = parts[parts.length - 2];
  const commonSecondLevel = new Set(['co', 'com', 'org', 'net', 'edu', 'gov', 'ac', 'mil']);
  if (parts.length >= 3 && parts[parts.length - 1].length === 2 && commonSecondLevel.has(secondLevel)) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}
