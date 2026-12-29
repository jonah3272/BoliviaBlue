import test from 'node:test';
import assert from 'node:assert/strict';
import { cashLink, cents, compareCash } from '../frontend/src/data/cashQuote.js';
import { renderRateGuide } from '../seo/rateGuideSeo.js';
import { renderDollarRateHtml } from '../seo/dollarRateSeo.js';

test('net cash uses one USD amount, exact centavo differences and no implied quote', () => {
  const empty = compareCash('100', '', '');
  assert.deepEqual(empty.rates, [null, null]);
  assert.equal(empty.difference, null);
  assert.match(empty.question, /USD 100, ¿cuántos bolivianos/);
  const a = compareCash('20,50', '200,01', '200');
  assert.equal(a.rates[0], 20001 / 2050);
  assert.equal(a.difference, 1);
  assert.match(a.question, /USD 20,50/);
  assert.doesNotMatch(a.question, /200/);
  assert.equal(compareCash('100', '345.29', '345,30').difference, -1);
  assert.equal(compareCash('100', '345', '345.00').difference, 0);
  assert.deepEqual(compareCash('100', '345', '').rates, [3.45, null]);
});

test('reject ambiguous amounts without presenting a winner', () => {
  for (const value of ['1.000', '1,234.56', '100.', '-1', '0', '1e2', '12345678', '1 000', '', '<b>']) {
    assert.equal(cents(value), null);
    assert.equal(compareCash(value, '100', '200'), null);
    assert.equal(compareCash('100', value, '200').difference, null);
  }
});

for (const language of ['es', 'en']) {
  test('home and blue dollar guide link to the native cash card in ' + language, () => {
    const shell = '<html lang="es"><head><title>Old</title></head><body><div id="root"><main data-seo-shell="home"></main></div></body></html>';
    const href = (language === 'en' ? '/bolivia-money-guide' : '/guia-dinero-bolivia') + '#cash-quote';
    assert.equal(cashLink(language).href, href);
    for (const html of [renderDollarRateHtml(shell, '/', null, language),
      renderRateGuide(shell, '/que-es-dolar-blue', language)]) {
      assert.equal(html.split('href="' + href + '"').length, 2);
    }
  });
}
