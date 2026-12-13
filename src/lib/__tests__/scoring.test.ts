import { describe, expect, it } from 'vitest';
import { computeScoreAndGrade, detectDnsHost, detectMailProvider } from '../emailAudit';
import type { SpfAnalysisResult } from '../spfParser';
import type { DmarcAnalysisResult } from '../dmarcParser';

describe('emailAudit scoring and detection', () => {
  it('computes A+ score for fully hardened domain', () => {
    const spf: SpfAnalysisResult = {
      status: 'pass',
      rawRecords: ['v=spf1 include:_spf.google.com ~all'],
      primaryRecord: 'v=spf1 include:_spf.google.com ~all',
      totalLookups: 4,
      maxLookups: 10,
      allQualifier: '~all',
      lookupTree: [],
      issues: [],
      summary: 'ok',
      detectedServices: ['Google Workspace'],
    };

    const dmarc: DmarcAnalysisResult = {
      status: 'pass',
      rawRecords: ['v=DMARC1; p=reject; rua=mailto:dmarc@example.com'],
      primaryRecord: 'v=DMARC1; p=reject; rua=mailto:dmarc@example.com',
      tags: { p: 'reject', rua: ['mailto:dmarc@example.com'] },
      policy: 'reject',
      hasReporting: true,
      bulkSenderCompliant: true,
      issues: [],
      summary: 'ok',
    };

    const result = computeScoreAndGrade({
      mxCount: 1,
      spf,
      dmarc,
      dkimFoundCount: 1,
      hardeningScore: 6,
    });

    expect(result.score).toBe(96);
    expect(result.grade).toBe('A+');
  });

  it('detects mail providers and DNS hosts', () => {
    expect(
      detectMailProvider([{ priority: 1, exchange: 'aspmx.l.google.com' }], [])
    ).toBe('Google Workspace');
    expect(detectDnsHost(['emma.ns.cloudflare.com'])).toBe('Cloudflare');
    expect(detectDnsHost(['ns01.domaincontrol.com'])).toBe('GoDaddy');
  });
});
