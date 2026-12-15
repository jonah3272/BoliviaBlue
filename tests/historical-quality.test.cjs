const { test } = require('node:test');
const assert = require('node:assert/strict');
const { P2P_EXCLUSIONS, BCB_EXCLUSIONS, excludedP2P, excludedOfficial, maskExcludedOfficial } = require('../shared/historicalQuality.cjs');
test('quarantines all six reviewed P2P anomalies, including REAL-rounded rates', () => {
  for (const [t, buy, sell] of P2P_EXCLUSIONS) {
    const row = { t, buy: Math.fround(buy), sell: Math.fround(sell) };
    assert.ok(excludedP2P(row), t);
    assert.ok(!excludedP2P({ ...row, buy: 11.98, sell: 11.91 }), 'keep corrected quote at same time');
    assert.ok(!excludedP2P({ ...row, t: new Date(Date.parse(t) + 15000).toISOString() }), 'do not suppress genuine movement at other times');
  }
});
test('BCB exclusions preserve P2P fields and never mutate the stored row', () => {
  for (const [t, buy, sell] of BCB_EXCLUSIONS) {
    const row = { t, buy: 11.98, sell: 11.91, official_buy: buy, official_sell: sell, official_mid: 1, official_observation: { status: 'stale' } };
    assert.ok(excludedOfficial(row));
    assert.deepEqual(maskExcludedOfficial(row), { ...row, official_buy: null, official_sell: null, official_mid: null, official_observation: null });
    assert.equal(row.official_buy, 1);
    const corrected = { ...row, official_buy: 11.91, official_sell: 11.91, official_mid: 11.91 };
    assert.equal(maskExcludedOfficial(corrected), corrected);
  }
});
