import { describe, expect, it } from 'vitest';
import { getRootDomain, sanitizeDomain } from '../domain';
import { cleanTxtRecord } from '../doh';

describe('sanitizeDomain', () => {
  it('strips protocols, paths, ports, and email prefixes', () => {
    expect(sanitizeDomain('https://Shopify.com/pricing?a=1')).toBe('shopify.com');
    expect(sanitizeDomain('http://mail.example.org:8080/login')).toBe('mail.example.org');
    expect(sanitizeDomain('alex@company-demo.com')).toBe('company-demo.com');
    expect(sanitizeDomain('  GOOGLE.COM.  ')).toBe('google.com');
  });

  it('rejects invalid inputs', () => {
    expect(sanitizeDomain('')).toBeNull();
    expect(sanitizeDomain('localhost')).toBeNull();
    expect(sanitizeDomain('not a domain')).toBeNull();
    expect(sanitizeDomain('127.0.0.1')).toBeNull();
  });

  it('extracts root domain', () => {
    expect(getRootDomain('mail.example.com')).toBe('example.com');
    expect(getRootDomain('app.store.co.uk')).toBe('store.co.uk');
  });
});

describe('cleanTxtRecord', () => {
  it('unquotes and joins multi-chunk TXT strings', () => {
    expect(cleanTxtRecord('"v=spf1 include:_spf.google.com ~all"')).toBe(
      'v=spf1 include:_spf.google.com ~all'
    );
    expect(cleanTxtRecord('"v=DKIM1; k=rsa; " "p=MIGfMA0GCSqGSIb3DQEBAQUAA4"')).toBe(
      'v=DKIM1; k=rsa; p=MIGfMA0GCSqGSIb3DQEBAQUAA4'
    );
  });
});
