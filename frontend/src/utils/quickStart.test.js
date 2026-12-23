// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderDollarRateHtml } from '../../../seo/dollarRateSeo.js';
import { homeMarketSummary } from './homeMarketSummary.js';

const now = Date.parse('2026-12-23T10:00:00Z');
const t = new Date(now).toISOString();
const buy = 12, sell = 11.5;
const rates = { buy, sell, updatedAt: t, homeSourceRate: { buy, sell, t,
  source_observation: { version: 1, observed_at: t, method: 'median_of_platform_quotes',
    quote_asset: 'USDT', fiat: 'BOB', platforms: [{ id: 'binance', buy, sell }] } } };

describe.each(['es', 'en'])('initial converter %s', lang => {
  it('allows editing either field before React loads', () => {
    const html = renderDollarRateHtml('<main data-seo-shell="home"></main>', '/', rates, lang, now);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const box = doc.querySelector('.bb-convert');
    const script = box.querySelector('script');
    // Only run the calculator bootstrap generated from this fixed fixture.
    Function('document', script.textContent)({ currentScript: script });
    const [give, receive] = box.querySelectorAll('input');
    give.value = '12,5';
    give.dispatchEvent(new Event('input', { bubbles: true }));
    expect(receive.value).toBe('143.75');
    receive.value = '230';
    receive.dispatchEvent(new Event('input', { bubbles: true }));
    expect(Number(give.value)).toBe(20);
    give.value = '';
    give.dispatchEvent(new Event('input', { bubbles: true }));
    expect(receive.value).toBe('');
  });
  it('distinguishes older reports from yesterday at Bolivia midnight', () => {
    const report = { date: '2026-12-20', revision: 1, path: '/prensa/informes/2026-12-20/v1',
      median: 11, generated_at: '2026-12-21T04:00:00Z', sha256: 'a'.repeat(64) };
    const midnight = Date.parse('2026-12-22T04:00:00Z');
    expect(homeMarketSummary(report, lang, midnight - 1).heading).not.toMatch(/hist/i);
    expect(homeMarketSummary(report, lang, midnight).heading).toMatch(/hist/i);
  });
});
