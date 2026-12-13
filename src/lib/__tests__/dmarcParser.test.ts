import { describe, expect, it } from 'vitest';
import { parseDmarc } from '../dmarcParser';

describe('parseDmarc', () => {
  it('parses enforced DMARC with reporting as pass', () => {
    const res = parseDmarc([
      'v=DMARC1; p=reject; rua=mailto:dmarc@example.com; adkim=s; pct=100',
    ]);
    expect(res.status).toBe('pass');
    expect(res.policy).toBe('reject');
    expect(res.hasReporting).toBe(true);
    expect(res.tags.adkim).toBe('s');
  });

  it('flags p=none as warn', () => {
    const res = parseDmarc(['v=DMARC1; p=none; rua=mailto:dmarc@example.com']);
    expect(res.status).toBe('warn');
    expect(res.policy).toBe('none');
  });

  it('flags missing DMARC as fail', () => {
    const res = parseDmarc(['some-other-txt-record']);
    expect(res.status).toBe('fail');
    expect(res.policy).toBe('missing');
  });
});
