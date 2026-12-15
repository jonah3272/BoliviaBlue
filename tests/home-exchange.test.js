import test from 'node:test';
import assert from 'node:assert/strict';
import { amountValue, estimatePurchase, homeExchange } from '../frontend/src/utils/homeExchange.js';
import { estimateSale } from '../frontend/src/utils/estimateSale.js';
import { calculatorRate } from '../frontend/src/utils/calculatorRates.js';

const t = '2026-12-13T18:51:00Z';
const now = Date.parse(t) + 15000;
const rate = {
  t, buy: 11.965, sell: 11.902,
  source_observation: {
    version: 1, method: 'median_of_platform_quotes', quote_asset: 'USDT', fiat: 'BOB', observed_at: t,
    platforms: [{id:'bybit', buy:11.965, sell:11.902}],
  },
};

test('decimal input survives a trip to the full calculator', () => {
  for (const [typed, expected] of [['.25','0.25'], [' 25,5 ','25.5'], ['25.', '25'], ['0,0001','0.0001']]) {
    assert.equal(amountValue(typed), expected);
    assert.match(amountValue(typed), /^\d+(\.\d+)?$/);
  }
  for (const bad of [' ', '0', '-1', '1.000,00', '10e2', '1234567890123', '1.23456', '1&bob=2']) {
    assert.equal(amountValue(bad), '');
  }
});

test('both directions use the visitor side, retain raw rate precision and match the full calculator', () => {
  assert.equal(estimateSale(100, rate.sell), '1190.20');
  assert.equal(estimatePurchase(1000, rate.buy), (1000/11.965).toFixed(4));
  assert.equal(estimatePurchase('10,50', rate.buy), (10.5 / calculatorRate(rate, 'USD', false, true)).toFixed(4));
  assert.equal(estimateSale('25.50', rate.sell), (25.5 * calculatorRate(rate, 'USD', false, false)).toFixed(2));
  for (const bad of [NaN, 0, -1, '12', null, Infinity]) assert.equal(estimatePurchase(10, bad), null);
  assert.equal(estimatePurchase('0.0001',12),null);
});

test('the four quick links keep language and direction, even with JavaScript off', () => {
  for (const lang of ['es','en']) {
    const model = homeExchange(rate, lang, now);
    const suffix = lang === 'es' ? '' : '&lang=en';
    assert.deepEqual(model.presets.map(p => p.href),
      ['usd=50','usd=100','usd=500','bob=1000'].map(q => '/calculadora?' + q + suffix));
    assert.equal(model.warning, null);
    assert.ok(homeExchange(rate, lang, now + 3600000).warning);
    assert.equal(homeExchange(rate, lang, now + 3600000).gap, null);
    assert.equal(homeExchange(null, lang, now).board, undefined);
  }
});
