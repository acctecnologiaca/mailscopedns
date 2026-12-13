import { describe, expect, it } from 'vitest';
import { parseEmailHeaders, SAMPLE_EMAIL_HEADER } from '../headerParser';

describe('parseEmailHeaders', () => {
  it('parses sample header verdicts and chronological hops', () => {
    const res = parseEmailHeaders(SAMPLE_EMAIL_HEADER);

    expect(res.auth.spf).toBe('pass');
    expect(res.auth.dkim).toBe('pass');
    expect(res.auth.dmarc).toBe('pass');
    expect(res.auth.dkimDomain).toBe('example-shop.com');
    expect(res.auth.dkimSelector).toBe('s1');
    expect(res.hops.length).toBe(3);
    expect(res.totalTransitSeconds).toBe(8);
    expect(res.alignmentMismatch).toBe(false);
  });

  it('flags domain mismatch between From and Return-Path', () => {
    const raw = `From: "Billing" <billing@brand.com>
Return-Path: <bounce@unrelated-sender.net>
Authentication-Results: mx.google.com; spf=fail; dkim=none; dmarc=fail`;

    const res = parseEmailHeaders(raw);
    expect(res.alignmentMismatch).toBe(true);
    expect(res.auth.spf).toBe('fail');
    expect(res.auth.dmarc).toBe('fail');
    expect(res.warnings.length).toBeGreaterThanOrEqual(3);
  });
});
