import React, { useState } from 'react';
import { AlertTriangle, ExternalLink, Loader2, ShieldCheck, Store } from 'lucide-react';
import { api } from '../services/api';
import { RiskBadge } from '../components/RiskBadge';
import { RiskLevel } from '../types';

interface ShopScanResult {
  normalizedUrl: string;
  hostname: string;
  score: number;
  riskLevel: Exclude<RiskLevel, 'INSUFFICIENT EVIDENCE'>;
  timestamp: string;
  findings: Array<{ title: string; detail: string; source: string }>;
  checks: Array<{ label: string; state: string; detail: string }>;
  recommendations: string[];
  disclaimer: string;
}

type StorePolicyStatus = 'unknown' | 'present' | 'missing';

const checkStyles: Record<string, string> = {
  Observed: 'bg-blue-50 text-blue-700 border-blue-200',
  Flagged: 'bg-red-50 text-red-700 border-red-200',
  'Not checked': 'bg-gray-50 text-gray-600 border-gray-200',
  'User-reported': 'bg-amber-50 text-amber-800 border-amber-200',
};

const riskMeterStyles: Record<ShopScanResult['riskLevel'], string> = {
  LOW: 'bg-emerald-500',
  MEDIUM: 'bg-amber-500',
  HIGH: 'bg-red-500',
  CRITICAL: 'bg-purple-600',
};

export const ShopSafetyPage: React.FC = () => {
  const [url, setUrl] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [paymentMethods, setPaymentMethods] = useState('');
  const [contactPage, setContactPage] = useState<StorePolicyStatus>('unknown');
  const [refundPolicy, setRefundPolicy] = useState<StorePolicyStatus>('unknown');
  const [privacyPolicy, setPrivacyPolicy] = useState<StorePolicyStatus>('unknown');
  const [result, setResult] = useState<ShopScanResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleScan = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.analyzeShop({
        url,
        discountPercent: discountPercent === '' ? undefined : Number(discountPercent),
        paymentMethods: paymentMethods || undefined,
        contactPage,
        refundPolicy,
        privacyPolicy,
      });
      if (!response.success || !response.data) {
        setError(response.error || 'Unable to check this store. Review the URL and try again.');
        return;
      }
      setResult(response.data as ShopScanResult);
    } catch {
      setError('The store check could not reach SmartShield. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-7">
      <header className="text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
          <Store className="w-3.5 h-3.5" />
          <span>Online Store Safety Check</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Check a store before you shop
        </h1>
        <p className="text-sm text-muted max-w-2xl mx-auto">
          Review URL warning signs alongside details you can see on the store. A low score is not a guarantee that a shop is safe.
        </p>
      </header>

      <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-apple border border-amber-200 text-sm text-amber-900">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>Never share your card PIN, banking password, or one-time code.</strong> This check does not open the store or verify its certificate, reputation, or policies.
        </p>
      </div>

      <section className="bg-surface rounded-apple border border-border p-5 sm:p-7 shadow-subtle">
        <form onSubmit={handleScan} className="space-y-5">
          <div>
            <label htmlFor="shop-url" className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider">
              Store URL
            </label>
            <input
              id="shop-url"
              type="url"
              required
              maxLength={2048}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com"
              className="w-full px-3.5 py-3 bg-background border border-border rounded-apple-sm text-sm text-foreground focus:outline-none focus:border-accent"
            />
            <p className="mt-1.5 text-xs text-muted">Enter the address only. The site is never opened by this check.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="shop-discount" className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider">
                Claimed discount (optional)
              </label>
              <div className="relative">
                <input
                  id="shop-discount"
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(event) => setDiscountPercent(event.target.value)}
                  placeholder="e.g. 90"
                  className="w-full px-3.5 py-3 pr-9 bg-background border border-border rounded-apple-sm text-sm text-foreground focus:outline-none focus:border-accent"
                />
                <span className="absolute right-3.5 top-3 text-sm text-muted">%</span>
              </div>
            </div>
            <div>
              <label htmlFor="shop-payment" className="block text-xs font-semibold text-foreground mb-1.5 uppercase tracking-wider">
                Payment options shown (optional)
              </label>
              <input
                id="shop-payment"
                type="text"
                maxLength={500}
                value={paymentMethods}
                onChange={(event) => setPaymentMethods(event.target.value)}
                placeholder="e.g. card, bank transfer, gift cards"
                className="w-full px-3.5 py-3 bg-background border border-border rounded-apple-sm text-sm text-foreground focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <fieldset>
            <legend className="block text-xs font-semibold text-foreground mb-2 uppercase tracking-wider">
              What store information can you find?
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {([
                ['Contact information', contactPage, setContactPage],
                ['Refund / return policy', refundPolicy, setRefundPolicy],
                ['Privacy policy', privacyPolicy, setPrivacyPolicy],
              ] as const).map(([label, value, setValue]) => (
                <label key={label} className="text-xs text-muted">
                  <span className="block mb-1.5">{label}</span>
                  <select
                    value={value}
                    onChange={(event) => setValue(event.target.value as StorePolicyStatus)}
                    className="w-full px-3 py-2.5 bg-background border border-border rounded-apple-sm text-sm text-foreground focus:outline-none focus:border-accent"
                  >
                    <option value="unknown">Not sure</option>
                    <option value="present">I can find it</option>
                    <option value="missing">I cannot find it</option>
                  </select>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">These answers are treated as user-reported, not independently verified.</p>
          </fieldset>

          {error && <p role="alert" className="p-3 rounded-apple-sm bg-red-50 border border-red-200 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-accent text-white font-medium hover:bg-accent-hover transition-colors shadow-subtle flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Checking store signals...</> : <><ShieldCheck className="w-4 h-4" />Check store safety</>}
          </button>
        </form>
      </section>

      {result && (
        <section aria-live="polite" className="space-y-5">
          <div className="bg-surface rounded-apple border border-border p-5 sm:p-6 shadow-subtle space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted font-semibold">Store risk assessment</p>
                <p className="mt-1 text-sm font-medium text-foreground break-all">{result.hostname}</p>
                <a href={result.normalizedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 mt-1 text-xs text-accent hover:underline">
                  Open store yourself <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="flex items-center gap-3">
                <RiskBadge level={result.riskLevel} />
                <span className="text-sm font-semibold text-foreground">{result.score}/100</span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden" role="meter" aria-label="Store risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.score}>
              <div className={`h-full rounded-full transition-all ${riskMeterStyles[result.riskLevel]}`} style={{ width: `${result.score}%` }} />
            </div>
            <p className="text-xs text-muted">Assessed {new Date(result.timestamp).toLocaleString()}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-surface rounded-apple border border-border p-5 shadow-subtle space-y-3">
              <h2 className="text-sm font-semibold text-foreground">Signals found</h2>
              {result.findings.map((finding) => (
                <article key={finding.title} className="p-3 bg-amber-50/60 rounded-apple-sm border border-amber-100 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-foreground">{finding.title}</h3>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted">{finding.source}</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{finding.detail}</p>
                </article>
              ))}
            </div>

            <div className="bg-surface rounded-apple border border-border p-5 shadow-subtle space-y-3">
              <h2 className="text-sm font-semibold text-foreground">What was and wasn’t checked</h2>
              <ul className="space-y-2">
                {result.checks.map((check) => (
                  <li key={check.label} className="flex items-start gap-2.5">
                    <span className={`shrink-0 px-2 py-0.5 mt-0.5 rounded-full border text-[10px] font-semibold ${checkStyles[check.state] || checkStyles['Not checked']}`}>
                      {check.state}
                    </span>
                    <div>
                      <p className="text-xs font-medium text-foreground">{check.label}</p>
                      <p className="text-xs text-muted leading-relaxed">{check.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-blue-50 rounded-apple border border-blue-100 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-blue-950">Safer next steps</h2>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-blue-900">
              {result.recommendations.map((recommendation) => <li key={recommendation}>{recommendation}</li>)}
            </ol>
            <p className="pt-2 border-t border-blue-200 text-xs text-blue-800">{result.disclaimer}</p>
          </div>
        </section>
      )}
    </div>
  );
};
