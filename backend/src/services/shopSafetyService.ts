import { isIP } from 'node:net';

export type ShopCheckState = 'Observed' | 'Flagged' | 'Not checked' | 'User-reported';
export type ShopFindingSource = 'URL observation' | 'Heuristic' | 'User-reported';
export type ShopRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ShopScanInput {
  url: string;
  discountPercent?: number | null;
  paymentMethods?: string;
  contactPage?: 'unknown' | 'present' | 'missing';
  refundPolicy?: 'unknown' | 'present' | 'missing';
  privacyPolicy?: 'unknown' | 'present' | 'missing';
}

export interface ShopScanResult {
  normalizedUrl: string;
  hostname: string;
  score: number;
  riskLevel: ShopRiskLevel;
  timestamp: string;
  findings: Array<{ title: string; detail: string; source: ShopFindingSource }>;
  checks: Array<{ label: string; state: ShopCheckState; detail: string }>;
  recommendations: string[];
  disclaimer: string;
}

const suspiciousTerms = /\b(?:login|verify|secure|account|wallet|support|checkout|claim|reward|clearance|outlet|discount|deal)\b/i;
const riskyTlds = new Set(['zip', 'mov', 'click', 'work', 'top', 'buzz', 'rest']);
const impersonatedBrands = ['amazon', 'walmart', 'target', 'bestbuy', 'ebay', 'apple', 'nike', 'costco', 'paypal'];

function levenshtein(left: string, right: string): number {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (left[i - 1] === right[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[right.length];
}

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second] = parts;
  return first === 10 || first === 127 || first === 0 || (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168) || first >= 224;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (normalized === 'localhost' || normalized.endsWith('.localhost') ||
      normalized.endsWith('.local') || normalized.endsWith('.internal')) return true;
  if (isPrivateIpv4(normalized)) return true;
  if (isIP(normalized) === 6) {
    return normalized === '::' || normalized === '::1' || normalized.startsWith('fc') ||
      normalized.startsWith('fd') || normalized.startsWith('fe80:') ||
      normalized.startsWith('::ffff:') || normalized.startsWith('ff');
  }
  return false;
}

export function parsePublicShoppingUrl(rawUrl: string): URL | null {
  try {
    const url = new URL(rawUrl.trim());
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    if (isPrivateOrLocalHostname(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

function riskFromScore(score: number): ShopRiskLevel {
  if (score >= 75) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 25) return 'MEDIUM';
  return 'LOW';
}

export function analyzeShoppingSite(input: ShopScanInput, now = new Date()): ShopScanResult {
  const url = parsePublicShoppingUrl(input.url);
  if (!url) throw new Error('Enter a public HTTP or HTTPS website URL without embedded credentials.');

  const hostname = url.hostname.toLowerCase();
  const normalizedHostname = hostname.replace(/^\[|\]$/g, '');
  const labels = normalizedHostname.split('.');
  const registrableLabel = labels.length > 1 ? labels[labels.length - 2] : labels[0];
  const tld = labels[labels.length - 1] ?? '';
  const findings: ShopScanResult['findings'] = [];
  const checks: ShopScanResult['checks'] = [];
  const recommendations = [
    'Do not enter payment details until you independently verify the store and its contact information.',
    'Use a payment method with buyer protection; avoid gift cards, cryptocurrency, wire transfers, or direct bank transfers.',
    'Navigate to the brand’s official site independently instead of following unsolicited links.',
  ];
  let score = 0;

  checks.push({ label: 'URL format', state: 'Observed', detail: 'The address is parseable as a public HTTP(S) URL. This does not establish that the store is legitimate.' });
  if (url.protocol === 'https:') {
    checks.push({ label: 'HTTPS scheme', state: 'Observed', detail: 'The URL uses HTTPS. Certificate validity and connection security were not tested.' });
  } else {
    checks.push({ label: 'HTTPS scheme', state: 'Flagged', detail: 'The URL uses HTTP rather than HTTPS. Do not submit sensitive information over an unencrypted connection.' });
    findings.push({ title: 'Unencrypted HTTP URL', detail: 'The address does not request HTTPS. This is a security concern, but is not by itself proof of fraud.', source: 'URL observation' });
    score += 18;
  }

  checks.push({ label: 'SSL certificate', state: 'Not checked', detail: 'Certificate validity is not inspected because this scanner never connects to the submitted website.' });
  checks.push({ label: 'Domain age', state: 'Not checked', detail: 'Reliable domain registration data is not configured.' });
  checks.push({ label: 'Redirect chain', state: 'Not checked', detail: 'The site is not opened and redirects are not followed.' });
  checks.push({ label: 'Reputation services', state: 'Not checked', detail: 'No reputation-service lookup is configured for this store scan.' });
  checks.push({ label: 'Store contact and policies', state: 'Not checked', detail: 'The website is not fetched. Optional details below are user-reported, not independently confirmed.' });

  if (labels.some((label) => label.startsWith('xn--'))) {
    findings.push({ title: 'Punycode domain label', detail: 'The hostname contains an internationalized label that can be used legitimately or to imitate another domain. Compare the displayed characters carefully.', source: 'Heuristic' });
    score += 22;
  }
  if (isIP(normalizedHostname)) {
    findings.push({ title: 'IP address used as store hostname', detail: 'The store URL uses a numeric IP address instead of a conventional domain. This is unusual for a retail storefront but not proof of fraud.', source: 'URL observation' });
    score += 22;
  }
  if (labels.length >= 5) {
    findings.push({ title: 'Deeply nested subdomains', detail: 'The hostname has several subdomain levels. Check which organization controls the registrable domain.', source: 'Heuristic' });
    score += 12;
  }
  if (riskyTlds.has(tld)) {
    findings.push({ title: 'Less common domain ending', detail: `The .${tld} ending is less commonly used by major retail brands. Domain endings alone do not determine legitimacy.`, source: 'Heuristic' });
    score += 10;
  }
  if (suspiciousTerms.test(registrableLabel)) {
    findings.push({ title: 'Security or promotion term in domain', detail: 'The registrable domain contains a term commonly used in account prompts or promotions. This is a weak clue and may be legitimate.', source: 'Heuristic' });
    score += 10;
  }
  const domainTokens = registrableLabel.split(/[-_]/).filter(Boolean);
  const lookalike = impersonatedBrands.find((brand) => domainTokens.some((token) => {
    const normalizedToken = token.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
    return token !== brand && normalizedToken !== brand && levenshtein(normalizedToken, brand) === 1;
  }) || domainTokens.some((token) => token !== brand && /[0-9]/.test(token) &&
    token.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's') === brand));
  if (lookalike) {
    findings.push({ title: 'Possible brand-name lookalike', detail: `A hostname label resembles “${lookalike}” with a small spelling or character substitution. Similarity is a warning clue, not confirmation of impersonation.`, source: 'Heuristic' });
    score += 24;
  }

  if (input.discountPercent !== null && input.discountPercent !== undefined) {
    checks.push({ label: 'Discount claim', state: 'User-reported', detail: `You entered a claimed discount of ${input.discountPercent}%. The offer itself was not inspected.` });
    if (input.discountPercent >= 80) {
      findings.push({ title: 'Unusually large discount claim', detail: `A ${input.discountPercent}% discount can warrant extra checking. Genuine clearance sales also exist; compare with the brand’s official store.`, source: 'User-reported' });
      score += 14;
    }
  }
  if (input.paymentMethods?.trim()) {
    checks.push({ label: 'Payment methods', state: 'User-reported', detail: 'Payment methods were supplied by you and were not inspected on the store.' });
    if (/gift\s*cards?|crypto(?:currency)?|bitcoin|wire transfer|bank transfer|friends and family/i.test(input.paymentMethods)) {
      findings.push({ title: 'Hard-to-reverse payment method reported', detail: 'You reported a payment option that may be difficult to reverse. Prefer a payment method with buyer protection.', source: 'User-reported' });
      score += 20;
    }
  }
  for (const [field, label] of [['contactPage', 'Contact information'], ['refundPolicy', 'Refund/return policy'], ['privacyPolicy', 'Privacy policy']] as const) {
    const value = input[field] ?? 'unknown';
    if (value === 'unknown') continue;
    checks.push({ label, state: 'User-reported', detail: `You marked this as ${value}; the page was not independently inspected.` });
    if (value === 'missing') {
      findings.push({ title: `${label} reported missing`, detail: `You reported that the store does not show ${label.toLowerCase()}. Missing information is a caution sign, not proof of fraud.`, source: 'User-reported' });
      score += 8;
    }
  }

  score = Math.min(100, score);
  const riskLevel = riskFromScore(score);
  if (score === 0) findings.push({ title: 'No URL warning pattern found', detail: 'This limited URL-only scan found no configured warning pattern. It did not verify the store or its reputation.', source: 'Heuristic' });
  if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') recommendations.unshift('Pause the purchase and independently verify the store before continuing.');

  return {
    normalizedUrl: url.toString(),
    hostname,
    score,
    riskLevel,
    timestamp: now.toISOString(),
    findings,
    checks,
    recommendations,
    disclaimer: 'This is a limited heuristic assessment, not a finding that a website is fraudulent. The site was not visited; certificate, domain age, redirects, reputation, and page content may be unverified.',
  };
}
