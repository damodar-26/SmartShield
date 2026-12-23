import { describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { shopSafetyController } from '../controllers/shopSafetyController';
import { analyzeShoppingSite, parsePublicShoppingUrl } from '../services/shopSafetyService';

describe('shopping site safety analysis', () => {
  it('rejects unsafe schemes, embedded credentials, and internal hosts', () => {
    expect(parsePublicShoppingUrl('javascript:alert(1)')).toBeNull();
    expect(parsePublicShoppingUrl('https://user:pass@example.com')).toBeNull();
    expect(parsePublicShoppingUrl('http://127.0.0.1/admin')).toBeNull();
    expect(parsePublicShoppingUrl('http://192.168.1.5')).toBeNull();
    expect(parsePublicShoppingUrl('http://[::1]/admin')).toBeNull();
    expect(parsePublicShoppingUrl('http://store.local')).toBeNull();
  });

  it('reports a normal HTTPS URL as low risk without claiming remote checks ran', () => {
    const result = analyzeShoppingSite({ url: 'https://shop.example/products' });
    expect(result.riskLevel).toBe('LOW');
    expect(result.checks.find((check) => check.label === 'SSL certificate')?.state).toBe('Not checked');
    expect(result.checks.find((check) => check.label === 'Reputation services')?.state).toBe('Not checked');
    expect(result.disclaimer).toContain('not a finding that a website is fraudulent');
  });

  it('combines URL and user-reported warning signs transparently', () => {
    const result = analyzeShoppingSite({
      url: 'http://amaz0n-login.zip',
      discountPercent: 95,
      paymentMethods: 'Gift cards only',
      contactPage: 'missing',
      refundPolicy: 'missing',
    });
    expect(result.riskLevel).toBe('CRITICAL');
    expect(result.findings.some((finding) => finding.title === 'Possible brand-name lookalike')).toBe(true);
    expect(result.findings.some((finding) => finding.source === 'User-reported')).toBe(true);
    expect(result.checks.some((check) => check.label === 'Domain age' && check.state === 'Not checked')).toBe(true);
  });

  it('does not classify a site as critical based on a single weak URL clue', () => {
    const result = analyzeShoppingSite({ url: 'http://sale.shop.example' });
    expect(result.riskLevel).not.toBe('CRITICAL');
  });

  it('returns a validated assessment through the analysis endpoint contract', () => {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    shopSafetyController.analyze(
      { body: { url: 'https://shop.example' } } as unknown as Request,
      response as unknown as Response,
    );

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json.mock.calls[0][0]).toMatchObject({
      success: true,
      data: { hostname: 'shop.example', riskLevel: 'LOW' },
    });
  });

  it('rejects invalid URL input through the analysis endpoint contract', () => {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    shopSafetyController.analyze(
      { body: { url: 'file:///etc/passwd' } } as unknown as Request,
      response as unknown as Response,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json.mock.calls[0][0]).toMatchObject({ success: false });
  });
});
