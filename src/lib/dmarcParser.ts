import type { CheckStatus } from './spfParser';

export interface DmarcTags {
  v?: string;
  p?: string;
  sp?: string;
  pct?: number;
  rua?: string[];
  ruf?: string[];
  adkim?: 'r' | 's';
  aspf?: 'r' | 's';
  fo?: string;
  ri?: number;
}

export interface DmarcAnalysisResult {
  status: CheckStatus;
  rawRecords: string[];
  primaryRecord: string | null;
  tags: DmarcTags;
  policy: 'none' | 'quarantine' | 'reject' | 'missing' | 'invalid';
  hasReporting: boolean;
  bulkSenderCompliant: boolean;
  issues: string[];
  summary: string;
}

export function extractDmarcRecords(txtRecords: string[]): string[] {
  return txtRecords.filter((r) => /^v=DMARC1(\s*;|$)/i.test(r.trim()));
}

export function parseDmarc(txtRecords: string[]): DmarcAnalysisResult {
  const dmarcRecords = extractDmarcRecords(txtRecords);

  if (dmarcRecords.length === 0) {
    return {
      status: 'fail',
      rawRecords: [],
      primaryRecord: null,
      tags: {},
      policy: 'missing',
      hasReporting: false,
      bulkSenderCompliant: false,
      issues: [
        'No DMARC record found at _dmarc. Required by Gmail, Yahoo, and Microsoft for reliable inbox delivery.',
      ],
      summary: 'Missing DMARC record. Domain is vulnerable to spoofing and bulk-sender rejections.',
    };
  }

  const issues: string[] = [];
  if (dmarcRecords.length > 1) {
    issues.push(
      `Multiple DMARC records found (${dmarcRecords.length}). Only one v=DMARC1 record is permitted.`
    );
  }

  const primaryRecord = dmarcRecords[0];
  const parts = primaryRecord
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);

  const tags: DmarcTags = {};
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim().toLowerCase();
    const val = part.slice(eqIdx + 1).trim();

    switch (key) {
      case 'v':
        tags.v = val;
        break;
      case 'p':
        tags.p = val.toLowerCase();
        break;
      case 'sp':
        tags.sp = val.toLowerCase();
        break;
      case 'pct': {
        const num = Number(val);
        if (!Number.isNaN(num)) tags.pct = num;
        break;
      }
      case 'rua':
        tags.rua = val.split(',').map((s) => s.trim()).filter(Boolean);
        break;
      case 'ruf':
        tags.ruf = val.split(',').map((s) => s.trim()).filter(Boolean);
        break;
      case 'adkim':
        if (val === 'r' || val === 's') tags.adkim = val;
        break;
      case 'aspf':
        if (val === 'r' || val === 's') tags.aspf = val;
        break;
      case 'fo':
        tags.fo = val;
        break;
      case 'ri': {
        const num = Number(val);
        if (!Number.isNaN(num)) tags.ri = num;
        break;
      }
    }
  }

  let policy: DmarcAnalysisResult['policy'] = 'invalid';
  if (tags.p === 'none' || tags.p === 'quarantine' || tags.p === 'reject') {
    policy = tags.p;
  } else {
    issues.push('Missing or invalid DMARC policy tag (p=none, p=quarantine, or p=reject).');
  }

  if (tags.p === 'none') {
    issues.push(
      'DMARC is set to p=none (monitoring only). Spoofed emails are still delivered; upgrade to p=quarantine or p=reject after reviewing reports.'
    );
  }

  const hasReporting = Boolean(tags.rua && tags.rua.length > 0);
  if (!hasReporting) {
    issues.push('No aggregate reporting address (rua=mailto:...) configured. You will not receive DMARC reports.');
  }

  if (tags.pct !== undefined && tags.pct < 100) {
    issues.push(`DMARC pct=${tags.pct} applies policy to only ${tags.pct}% of messages.`);
  }

  const bulkSenderCompliant = policy === 'none' || policy === 'quarantine' || policy === 'reject';

  let status: CheckStatus = 'pass';
  if (policy === 'invalid' || dmarcRecords.length > 1) {
    status = 'fail';
  } else if (policy === 'none' || !hasReporting || (tags.pct !== undefined && tags.pct < 100)) {
    status = 'warn';
  }

  const summary =
    status === 'pass'
      ? `Enforced DMARC policy (p=${policy})${hasReporting ? ' with aggregate reporting' : ''}.`
      : status === 'warn'
        ? `DMARC record exists (p=${policy}) with ${issues.length} recommendation(s).`
        : 'Invalid or duplicate DMARC configuration.';

  return {
    status,
    rawRecords: dmarcRecords,
    primaryRecord,
    tags,
    policy,
    hasReporting,
    bulkSenderCompliant,
    issues,
    summary,
  };
}
