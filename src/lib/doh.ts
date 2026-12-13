export type DnsRecordType =
  | 'A'
  | 'AAAA'
  | 'MX'
  | 'TXT'
  | 'CNAME'
  | 'NS'
  | 'CAA'
  | 'SOA'
  | 'PTR';

export interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

export interface DohQueryResult {
  resolverId: ResolverId;
  resolverName: string;
  status: number; // RFC 1035 RCODE (0 = NOERROR, 3 = NXDOMAIN, etc.)
  answers: DohAnswer[];
  latencyMs: number;
  error?: string;
}

export type ResolverId = 'google' | 'cloudflare' | 'alibaba';

export interface ResolverConfig {
  id: ResolverId;
  name: string;
  location: string;
  buildUrl: (name: string, type: DnsRecordType) => string;
  headers?: Record<string, string>;
}

export const RESOLVERS: ResolverConfig[] = [
  {
    id: 'google',
    name: 'Google Public DNS',
    location: 'Global (8.8.8.8)',
    buildUrl: (name, type) =>
      `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
    headers: { Accept: 'application/dns-json' },
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare DNS',
    location: 'Global Edge (1.1.1.1)',
    buildUrl: (name, type) =>
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
    headers: { Accept: 'application/dns-json' },
  },
  {
    id: 'alibaba',
    name: 'Alibaba Public DNS',
    location: 'APAC / Global (223.5.5.5)',
    buildUrl: (name, type) =>
      `https://dns.alidns.com/resolve?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
    headers: { Accept: 'application/dns-json' },
  },
];

const DNS_TYPE_NUMBERS: Record<DnsRecordType, number> = {
  A: 1,
  NS: 2,
  CNAME: 5,
  SOA: 6,
  PTR: 12,
  MX: 15,
  TXT: 16,
  AAAA: 28,
  CAA: 257,
};

/**
 * Normalizes TXT record strings returned by DoH JSON endpoints.
 * Handles single-quoted strings (`"v=spf1 ..."`) and multi-chunk split strings (`"part1" "part2"`).
 */
export function cleanTxtRecord(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.includes('"')) {
    return trimmed;
  }

  // Match all quoted segments and concatenate them per RFC 1035 / RFC 7208
  const matches = trimmed.match(/"((?:[^"\\]|\\.)*)"/g);
  if (matches && matches.length > 0) {
    return matches
      .map((chunk) => chunk.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\'))
      .join('');
  }

  return trimmed.replace(/^"|"$/g, '');
}

export async function queryDoh(
  name: string,
  type: DnsRecordType,
  resolverId: ResolverId = 'google',
  timeoutMs = 6000
): Promise<DohQueryResult> {
  const resolver = RESOLVERS.find((r) => r.id === resolverId) ?? RESOLVERS[0];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = performance.now();

  try {
    const response = await fetch(resolver.buildUrl(name, type), {
      method: 'GET',
      headers: resolver.headers,
      signal: controller.signal,
    });

    const latencyMs = Math.round(performance.now() - start);
    if (!response.ok) {
      return {
        resolverId: resolver.id,
        resolverName: resolver.name,
        status: -1,
        answers: [],
        latencyMs,
        error: `HTTP ${response.status}`,
      };
    }

    const json = (await response.json()) as {
      Status?: number;
      Answer?: Array<{ name?: string; type?: number; TTL?: number; data?: string }>;
    };

    const expectedType = DNS_TYPE_NUMBERS[type];
    const answers: DohAnswer[] = (json.Answer ?? [])
      .filter((ans) => typeof ans.data === 'string' && (!expectedType || ans.type === expectedType))
      .map((ans) => ({
        name: ans.name ?? name,
        type: ans.type ?? expectedType,
        TTL: ans.TTL ?? 0,
        data: type === 'TXT' ? cleanTxtRecord(ans.data ?? '') : (ans.data ?? '').trim(),
      }));

    return {
      resolverId: resolver.id,
      resolverName: resolver.name,
      status: typeof json.Status === 'number' ? json.Status : 0,
      answers,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Request timed out (6s)'
          : err.message
        : 'Network error';

    return {
      resolverId: resolver.id,
      resolverName: resolver.name,
      status: -1,
      answers: [],
      latencyMs,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Queries primary DoH (Google) and automatically falls back to Cloudflare if Google fails.
 */
export async function queryDns(name: string, type: DnsRecordType): Promise<DohQueryResult> {
  const primary = await queryDoh(name, type, 'google');
  if (!primary.error) {
    return primary;
  }
  const fallback = await queryDoh(name, type, 'cloudflare');
  return fallback;
}

/**
 * Queries all configured public DoH resolvers in parallel for propagation comparison.
 */
export async function queryAllResolvers(
  name: string,
  type: DnsRecordType
): Promise<DohQueryResult[]> {
  return Promise.all(RESOLVERS.map((r) => queryDoh(name, type, r.id)));
}
