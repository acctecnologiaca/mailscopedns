export type AuthVerdict = 'pass' | 'fail' | 'softfail' | 'neutral' | 'none' | 'temperror' | 'permerror' | 'unknown';

export interface EmailHop {
  index: number;
  from: string;
  by: string;
  protocol: string;
  ip: string | null;
  timestampRaw: string | null;
  timestampMs: number | null;
  delaySeconds: number | null;
  encrypted: boolean;
  raw: string;
}

export interface ParsedHeaderResult {
  metadata: {
    from: string | null;
    to: string | null;
    subject: string | null;
    date: string | null;
    messageId: string | null;
    returnPath: string | null;
    replyTo: string | null;
  };
  fromDomain: string | null;
  returnPathDomain: string | null;
  alignmentMismatch: boolean;
  auth: {
    spf: AuthVerdict;
    dkim: AuthVerdict;
    dmarc: AuthVerdict;
    dkimDomain: string | null;
    dkimSelector: string | null;
    rawAuthResults: string[];
  };
  hops: EmailHop[];
  totalTransitSeconds: number | null;
  warnings: string[];
}

export const SAMPLE_EMAIL_HEADER = `Return-Path: <bounce@mailer.example-shop.com>
Delivered-To: alex@company-demo.org
Received: by 2002:a05:6a00:1234:b0:6b1:2345:6789 with SMTP id x12csp991823;
        Sat, 28 Nov 2026 14:12:09 -0800 (PST)
Received: from mail-out-01.example-shop.com (mail-out-01.example-shop.com. [198.51.100.42])
        by mx.google.com with ESMTPS id k19-20020a05620a1234.123.2026.11.28.14.12.06
        for <alex@company-demo.org>
        (version=TLS1_3 cipher=TLS_AES_256_GCM_SHA384 bits=256/256);
        Sat, 28 Nov 2026 14:12:07 -0800 (PST)
Received: from app-worker-3.internal (10.24.0.15)
        by mail-out-01.example-shop.com with ESMTP id 88412A;
        Sat, 28 Nov 2026 14:12:01 -0800 (PST)
Authentication-Results: mx.google.com;
       dkim=pass header.i=@example-shop.com header.s=s1 header.b=AbCdEf12;
       spf=pass (google.com: domain of bounce@mailer.example-shop.com designates 198.51.100.42 as permitted sender) smtp.mailfrom=bounce@mailer.example-shop.com;
       dmarc=pass (p=QUARANTINE sp=QUARANTINE dis=NONE) header.from=example-shop.com
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=example-shop.com; s=s1;
        h=from:to:subject:date:message-id; bh=47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=;
        b=AbCdEf1234567890exampleSignaturePlaceholder
From: "Example Shop Billing" <billing@example-shop.com>
To: "Alex" <alex@company-demo.org>
Subject: Your November Invoice #INV-2048
Date: Sat, 28 Nov 2026 14:12:00 -0800
Message-ID: <inv-2048-demo@example-shop.com>`;

function extractDomainFromAddress(value: string | null): string | null {
  if (!value) return null;
  const match = value.match(/@([a-z0-9.-]+\.[a-z]{2,})/i);
  return match ? match[1].toLowerCase() : null;
}

function normalizeVerdict(raw: string | undefined): AuthVerdict {
  if (!raw) return 'unknown';
  const v = raw.toLowerCase();
  if (
    v === 'pass' ||
    v === 'fail' ||
    v === 'softfail' ||
    v === 'neutral' ||
    v === 'none' ||
    v === 'temperror' ||
    v === 'permerror'
  ) {
    return v;
  }
  return 'unknown';
}

/**
 * Unfolds RFC 5322 multi-line headers into an array of [name, value] pairs.
 */
function unfoldHeaders(raw: string): Array<{ name: string; value: string }> {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const unfolded: string[] = [];

  for (const line of lines) {
    if (/^[ \t]+/.test(line) && unfolded.length > 0) {
      unfolded[unfolded.length - 1] += ' ' + line.trim();
    } else if (line.trim()) {
      unfolded.push(line);
    }
  }

  const headers: Array<{ name: string; value: string }> = [];
  for (const entry of unfolded) {
    const colonIdx = entry.indexOf(':');
    if (colonIdx > 0) {
      headers.push({
        name: entry.slice(0, colonIdx).trim(),
        value: entry.slice(colonIdx + 1).trim(),
      });
    }
  }
  return headers;
}

function parseReceivedLine(raw: string, index: number): EmailHop {
  const fromMatch = raw.match(/\bfrom\s+([^\s(]+(?:\s*\([^)]+\))?)/i);
  const byMatch = raw.match(/\bby\s+([^\s(]+)/i);
  const withMatch = raw.match(/\bwith\s+([A-Z0-9_-]+)/i);
  const ipMatch = raw.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);

  // Timestamp usually appears after the last semicolon
  let timestampRaw: string | null = null;
  let timestampMs: number | null = null;
  const semiIdx = raw.lastIndexOf(';');
  if (semiIdx !== -1) {
    const candidate = raw.slice(semiIdx + 1).trim();
    const parsed = Date.parse(candidate);
    if (!Number.isNaN(parsed)) {
      timestampRaw = candidate;
      timestampMs = parsed;
    }
  }

  const protocol = withMatch ? withMatch[1].toUpperCase() : 'SMTP';
  const encrypted =
    /ESMTPS|TLS|SSL/i.test(raw) || /version=TLS/i.test(raw);

  return {
    index,
    from: fromMatch ? fromMatch[1].trim() : 'Origin / Local',
    by: byMatch ? byMatch[1].trim() : 'Unknown host',
    protocol,
    ip: ipMatch ? ipMatch[1] : null,
    timestampRaw,
    timestampMs,
    delaySeconds: null,
    encrypted,
    raw,
  };
}

export function parseEmailHeaders(rawHeaders: string): ParsedHeaderResult {
  const headers = unfoldHeaders(rawHeaders);

  const getFirst = (name: string): string | null => {
    const found = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
    return found ? found.value : null;
  };

  const getAll = (name: string): string[] =>
    headers.filter((h) => h.name.toLowerCase() === name.toLowerCase()).map((h) => h.value);

  const metadata = {
    from: getFirst('From'),
    to: getFirst('To'),
    subject: getFirst('Subject'),
    date: getFirst('Date'),
    messageId: getFirst('Message-ID'),
    returnPath: getFirst('Return-Path'),
    replyTo: getFirst('Reply-To'),
  };

  const fromDomain = extractDomainFromAddress(metadata.from);
  const returnPathDomain = extractDomainFromAddress(metadata.returnPath);

  const alignmentMismatch = Boolean(
    fromDomain &&
      returnPathDomain &&
      fromDomain !== returnPathDomain &&
      !returnPathDomain.endsWith('.' + fromDomain) &&
      !fromDomain.endsWith('.' + returnPathDomain)
  );

  const rawAuthResults = [
    ...getAll('Authentication-Results'),
    ...getAll('ARC-Authentication-Results'),
  ];
  const combinedAuth = rawAuthResults.join(' ; ');

  let spf: AuthVerdict = normalizeVerdict(combinedAuth.match(/\bspf=([a-z]+)/i)?.[1]);
  if (spf === 'unknown') {
    const recSpf = getFirst('Received-SPF');
    if (recSpf) {
      spf = normalizeVerdict(recSpf.match(/^([a-z]+)/i)?.[1]);
    }
  }

  const dkim = normalizeVerdict(combinedAuth.match(/\bdkim=([a-z]+)/i)?.[1]);
  const dmarc = normalizeVerdict(combinedAuth.match(/\bdmarc=([a-z]+)/i)?.[1]);

  const dkimSig = getFirst('DKIM-Signature');
  const dkimDomain =
    combinedAuth.match(/header\.i=@?([^\s;]+)/i)?.[1] ??
    dkimSig?.match(/\bd=([^;\s]+)/i)?.[1] ??
    null;
  const dkimSelector =
    combinedAuth.match(/header\.s=([^\s;]+)/i)?.[1] ??
    dkimSig?.match(/\bs=([^;\s]+)/i)?.[1] ??
    null;

  // Received headers appear newest-first; reverse for chronological hop order
  const receivedRaw = getAll('Received').reverse();
  const hops: EmailHop[] = receivedRaw.map((line, idx) => parseReceivedLine(line, idx + 1));

  for (let i = 1; i < hops.length; i++) {
    const prev = hops[i - 1].timestampMs;
    const curr = hops[i].timestampMs;
    if (prev !== null && curr !== null) {
      const diff = Math.round((curr - prev) / 1000);
      hops[i].delaySeconds = diff >= 0 ? diff : 0;
    }
  }

  let totalTransitSeconds: number | null = null;
  const firstTs = hops.find((h) => h.timestampMs !== null)?.timestampMs ?? null;
  const lastTs = [...hops].reverse().find((h) => h.timestampMs !== null)?.timestampMs ?? null;
  if (firstTs !== null && lastTs !== null && lastTs >= firstTs) {
    totalTransitSeconds = Math.round((lastTs - firstTs) / 1000);
  }

  const warnings: string[] = [];
  if (spf === 'fail' || spf === 'softfail') {
    warnings.push(`SPF check returned "${spf}". The sending IP was not authorized by the Return-Path domain.`);
  }
  if (dkim === 'fail') {
    warnings.push('DKIM signature failed verification. The message may have been altered in transit or signed improperly.');
  }
  if (dmarc === 'fail') {
    warnings.push('DMARC failed. Neither SPF nor DKIM aligned with the visible From domain.');
  }
  if (alignmentMismatch) {
    warnings.push(
      `From domain (${fromDomain}) differs from Return-Path domain (${returnPathDomain}). Ensure DKIM is aligned with ${fromDomain} to pass DMARC.`
    );
  }
  if (hops.some((h) => !h.encrypted)) {
    warnings.push('At least one mail hop did not report TLS encryption (cleartext SMTP).');
  }

  return {
    metadata,
    fromDomain,
    returnPathDomain,
    alignmentMismatch,
    auth: {
      spf,
      dkim,
      dmarc,
      dkimDomain,
      dkimSelector,
      rawAuthResults,
    },
    hops,
    totalTransitSeconds,
    warnings,
  };
}
