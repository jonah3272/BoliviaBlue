import test from 'node:test';
import assert from 'node:assert/strict';
import { renderDollarRateHtml } from '../seo/dollarRateSeo.js';
import { renderQrCardHtml } from '../seo/paymentToolsSeo.js';
import { travelGuideTeaserCopy } from '../frontend/src/config/travelGuide.js';

const shell = '<!doctype html><html lang="es"><head><title>Original</title><link rel="canonical" href="https://www.boliviablue.com/"></head><body><div id="root"><main data-seo-shell="home"><p>Original shell</p></main></div><script src="/assets/app.js"></script></body></html>';
const cases = [
  ['en', '/bolivia-money-guide', '/guia-dinero-bolivia', '?lang=en'],
  ['es', '/guia-dinero-bolivia', '/bolivia-money-guide', ''],
];

for (const [language, destination, otherLocale, search] of cases) {
  test(`${language}: homepage exposes the existing traveler teaser and canonical guide without JS`, () => {
    const html = renderDollarRateHtml(shell, '/', null, language);
    const match = html.match(/<aside data-travel-guide-teaser[^>]*>[\s\S]*?<\/aside>/);
    assert.ok(match, 'expected pre-hydration traveler teaser');
    const teaser = match[0];
    const copy = travelGuideTeaserCopy(language);
    assert.equal(copy.href, destination);
    assert.ok(teaser.includes(`href="${destination}"`));
    assert.ok(teaser.includes(copy.label));
    assert.ok(teaser.includes(copy.heading));
    assert.ok(teaser.includes(`href="${destination}#cash-quote"`));
    assert.ok(!teaser.includes(otherLocale));
    assert.equal((html.match(/data-travel-guide-teaser/g) || []).length, 1);
    assert.ok(!renderDollarRateHtml(shell, '/dolar-blue-hoy', null, language).includes('data-travel-guide-teaser'));
  });
  test(`${language}: QR calculator offers the canonical money guide before JS`, () => {
    const html = renderQrCardHtml(shell, search);
    const copy = travelGuideTeaserCopy(language);
    assert.ok(html.includes(`href="${destination}">${copy.label}</a>`));
    assert.ok(!html.includes(`href="${otherLocale}"`));
    assert.ok(html.includes(`rel="canonical" href="https://www.boliviablue.com/comparar-qr-tarjeta${search}"`));
    assert.ok(html.includes('id="pay-qr"'));
  });
}
