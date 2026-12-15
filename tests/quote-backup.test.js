import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withQuoteBackup, siteDollarQuote } from '../frontend/src/utils/quoteBackup.js';

test('fast quote reads never start a backup request', async () => {
  let calls = 0;
  const value = await withQuoteBackup(async () => 1, async () => ++calls, 0);
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(value, 1);
  assert.equal(calls, 0);
});

test('the same-site reader takes over on a slow or failed database and cannot erase a valid quote', async () => {
  const failed = async () => { throw new Error('offline'); };
  const slow = () => new Promise(() => {});
  assert.equal(await withQuoteBackup(slow, async () => 5, 1), 5);
  assert.equal(await withQuoteBackup(failed, async () => 6), 6);
  assert.equal(await withQuoteBackup(() => new Promise(resolve => setTimeout(() => resolve(7), 10)), failed, 1), 7);
  await assert.rejects(withQuoteBackup(failed, failed));
});

test('the calculator and rate context share a dated API read, reject stale or inconsistent prices, and require BCB evidence', async t => {
  const time = new Date(Date.now() - 60000).toISOString();
  let data = {
    updated_at_iso: time, buy_bob_per_usd: 12, sell_bob_per_usd: 11.95, official_buy: 11.7,
    source_observation: { observed_at: time, method: 'median_of_platform_quotes', version: 1, quote_asset: 'USDT',
      fiat: 'BOB', platforms: [{ id: 'binance', buy: 12, sell: 11.95 }] },
  };
  const mock = t.mock.method(globalThis, 'fetch', async path => {
    assert.equal(path, '/api/blue-rate');
    return Response.json(data);
  });
  const [a,b] = await Promise.all([siteDollarQuote(), siteDollarQuote()]);
  assert.equal(mock.mock.callCount(), 1);
  assert.equal(a.sell,11.95);
  assert.equal(b.buy,12);
  assert.equal(a.official_buy,null);
  assert.equal(a.updated_at_iso,time);
  data.is_stale = true;
  await assert.rejects(siteDollarQuote());
  data.is_stale = false;
  data.buy_bob_per_usd = 20;
  await assert.rejects(siteDollarQuote());
});
