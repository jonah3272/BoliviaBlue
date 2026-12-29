import test from 'node:test';
import assert from 'node:assert/strict';
import { qrFunding } from '../frontend/src/data/qrFunding.js';
import { renderQrCardHtml } from '../seo/paymentToolsSeo.js';
import { renderDollarRateHtml } from '../seo/dollarRateSeo.js';
import { localizedHref } from '../frontend/src/utils/pageLocale.js';

const shell = '<html lang="es"><head><title>Old</title><meta name="robots" content="noindex"></head><body><div id="root"><main data-seo-shell="home"></main></div></body></html>';
for (const language of ['en', 'es']) {
  test('QR steps and bank, card and balance options are available without JS in ' + language, () => {
    const guide = qrFunding(language);
    const search = language === 'en' ? '?lang=en' : '';
    const path = '/comparar-qr-tarjeta' + search;
    const html = renderQrCardHtml(renderQrCardHtml(shell), search);
    assert.equal(html.split('id="pay-qr"').length, 2);
    assert.match(html, /noindex/);
    assert.ok(html.includes('rel="canonical" href="https://www.boliviablue.com' + path + '"'));
    assert.deepEqual(guide.routes.map(r => r.id), ['ach', 'international', 'sepa', 'card', 'balance', 'wallet']);
    assert.deepEqual(guide.routes.filter(r => r.bank).map(r => r.id), ['ach', 'international', 'sepa']);
    for (const [id, word] of [['sepa', 'IBAN'], ['wallet', 'Airtm'], ['ach', 'ACH'], ['international', 'SWIFT']]) {
      assert.ok(guide.routes.find(r => r.id === id).text.includes(word));
    }
    for (const entry of [...guide.steps, ...guide.routes.map(r => r.text)]) assert.ok(html.includes(entry));
    for (const [label, href] of guide.sources) {
      assert.equal(new URL(href).protocol, 'https:');
      assert.ok(['help.takenos.com', 'eldorado.io', 'www.airtm.com'].includes(new URL(href).host));
      assert.ok(html.includes('href="' + href + '">' + label));
    }
    assert.ok(!html.includes('takenos.go.link'));
    assert.equal(localizedHref('/comparar-qr-tarjeta#pay-qr', language), path + '#pay-qr');
    assert.ok(renderDollarRateHtml(shell, '/', null, language).includes('href="' + path + '#pay-qr"'));
  });
}
