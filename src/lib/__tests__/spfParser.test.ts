import { describe, expect, it } from 'vitest';
import { analyzeSpf, type TxtFetcher } from '../spfParser';

describe('analyzeSpf', () => {
  it('counts recursive includes accurately', async () => {
    const mockDns: Record<string, string[]> = {
      'example.com': ['v=spf1 include:_spf.google.com include:sendgrid.net ~all'],
      '_spf.google.com': ['v=spf1 include:_netblocks.google.com include:_netblocks2.google.com ~all'],
      '_netblocks.google.com': ['v=spf1 ip4:35.190.247.0/24 ~all'],
      '_netblocks2.google.com': ['v=spf1 ip6:2001:4860:4000::/36 ~all'],
      'sendgrid.net': ['v=spf1 ip4:167.89.0.0/17 ~all'],
    };

    const fetcher: TxtFetcher = async (d) => mockDns[d] ?? [];
    const res = await analyzeSpf('example.com', fetcher);

    // example.com: 2 includes (_spf.google.com + sendgrid.net)
    // _spf.google.com: 2 includes (_netblocks + _netblocks2)
    // total = 4
    expect(res.totalLookups).toBe(4);
    expect(res.status).toBe('pass');
    expect(res.allQualifier).toBe('~all');
    expect(res.detectedServices).toContain('Google Workspace');
    expect(res.detectedServices).toContain('SendGrid');
  });

  it('flags >10 DNS lookups as fail', async () => {
    const mockDns: Record<string, string[]> = {
      'heavy.com': [
        'v=spf1 a mx include:a.com include:b.com include:c.com include:d.com include:e.com include:f.com include:g.com include:h.com include:i.com ~all',
      ],
      'a.com': ['v=spf1 ip4:1.1.1.1 ~all'],
      'b.com': ['v=spf1 ip4:1.1.1.2 ~all'],
      'c.com': ['v=spf1 ip4:1.1.1.3 ~all'],
      'd.com': ['v=spf1 ip4:1.1.1.4 ~all'],
      'e.com': ['v=spf1 ip4:1.1.1.5 ~all'],
      'f.com': ['v=spf1 ip4:1.1.1.6 ~all'],
      'g.com': ['v=spf1 ip4:1.1.1.7 ~all'],
      'h.com': ['v=spf1 ip4:1.1.1.8 ~all'],
      'i.com': ['v=spf1 ip4:1.1.1.9 ~all'],
    };

    const fetcher: TxtFetcher = async (d) => mockDns[d] ?? [];
    const res = await analyzeSpf('heavy.com', fetcher);

    expect(res.totalLookups).toBe(11);
    expect(res.status).toBe('fail');
    expect(res.issues.some((i) => i.includes('exceeding the RFC 7208 limit of 10'))).toBe(true);
  });

  it('detects duplicate SPF records and handles circular includes safely', async () => {
    const mockDns: Record<string, string[]> = {
      'loop.com': [
        'v=spf1 include:other.com ~all',
        'v=spf1 include:third.com -all',
      ],
      'other.com': ['v=spf1 include:loop.com ~all'],
    };

    const fetcher: TxtFetcher = async (d) => mockDns[d] ?? [];
    const res = await analyzeSpf('loop.com', fetcher);

    expect(res.status).toBe('fail');
    expect(res.rawRecords.length).toBe(2);
    expect(res.totalLookups).toBe(2);
  });
});
