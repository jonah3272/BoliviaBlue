import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { visiblePoll } from '../frontend/src/utils/visiblePoll.js';
import { marketExamples } from '../frontend/src/utils/marketExamples.js';
import middleware from '../middleware.js';
const require = createRequire(import.meta.url);
const { publicMemo } = require('../api/_lib/publicMemo.js');
const store = require('../api/_lib/dailyEvidenceStore.js');
const report = store.seedReport('2026-10-09', 1);
const row = report.day.evidence[0];
const now = Date.parse(row.t);
test('public memo combines concurrent reads and retries errors, empty data and expired values', async () => {
  const memo = publicMemo(2);
  let reads = 0;
  const read = () => ++reads;
  await Promise.all(Array.from({length: 50}, () => memo('a', 1000, read)));
  assert.equal(reads, 1);
  await assert.rejects(memo('b', 1000, () => { throw Error('offline'); }));
  assert.equal(await memo('b', 1000, () => null), null);
  assert.equal(await memo('b', 1000, read), 2);
  await memo('c', 0, read);
  assert.equal(await memo('c', 0, read), 4);
  assert.equal(await memo('a', 1000, read), 5);
});
test('only identical verified report bytes are reused and callers cannot change the cache', () => {
  const content = store.encodeReport(report);
  store.decodeReport(content).day.evidence.length = 0;
  assert.deepEqual(store.decodeReport(content), report);
  assert.throws(() => store.decodeReport(content.replace('gzip-v1:', 'gzip-v1:xxxx')));
});
test('examples use the same observed pair, before rounding, and reject stale or inconsistent data', () => {
  const en = marketExamples(row, 'en', now);
  assert.equal(en.rows[1].sell, '1,183.50');
  assert.equal(en.rows[1].buy, '1,192.00');
  assert.equal(en.rows[1].href, '/calculadora?usd=100&lang=en');
  assert.equal(marketExamples(row, 'es', now).rows[1].href, '/calculadora?usd=100');
  for (const time of [now - 1, now + 1200001]) assert.equal(marketExamples(row, 'es', time), null);
  for (const changes of [{sell: 3}, {is_stale:true}, {source_observation:null}]) {
    assert.equal(marketExamples({...row, ...changes}, 'en', now), null);
  }
});
test('polls pause when hidden, resume once and clean up', async t => {
  const tab = new EventTarget();
  tab.hidden = true;
  const original = globalThis.document;
  globalThis.document = tab;
  let calls = 0;
  const stop = visiblePoll(() => ++calls, 60000);
  t.after(() => { stop(); globalThis.document = original; });
  const wait = () => new Promise(resolve => setTimeout(resolve, 10));
  await wait();
  assert.equal(calls, 0);
  tab.hidden = false;
  for (let i = 0; i < 4; i++) tab.dispatchEvent(new Event('visibilitychange'));
  await wait();
  assert.equal(calls, 1);
  stop();
  tab.dispatchEvent(new Event('visibilitychange'));
  await wait();
  assert.equal(calls, 1);
});
test('ES and EN receive one localized page and distinct canonicals with shared upstream reads', async t => {
  const origin = 'https://www.boliviablue.com';
  const stamp = new Date(Date.now() - 10000).toISOString();
  const { createOfficialObservation, observationPayload } = require('../shared/officialProvenance.cjs');
  const board = createOfficialObservation({buy:11.5, sell:11.5, source_date:new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10)}, stamp);
  const api = {buy_bob_per_usd:row.buy, sell_bob_per_usd:row.sell,
    buy_bob_per_eur:13, sell_bob_per_eur:14, eur_derivation:'p2p-usdt', eur_updated_at_iso:stamp,
    updated_at_iso:stamp, generated_at_iso:new Date().toISOString(), is_stale:false,
    source_count:row.source_observation.platforms.length, source_observation:{...row.source_observation, observed_at:stamp},
    ...observationPayload(board)};
  const shell = '<html lang="es"><head><title>Original</title><link rel="canonical" href="' + origin + '/"></head><body><main data-seo-shell="home"></main></body></html>';
  const calls = {};
  t.mock.method(globalThis, 'fetch', async url => {
    calls[url.pathname] = (calls[url.pathname] || 0) + 1;
    if (url.pathname === '/index.html') return new Response(shell);
    if (url.pathname === '/api/blue-rate') return Response.json(api);
    if (url.pathname === '/api/daily-report') return Response.json({report: {date:'2026-10-09'}});
    return new Response(null, {status:503});
  });
  for (const lang of ['es','en']) {
    const url = origin + (lang === 'es' ? '/' : '/?lang=en');
    const response = await middleware(new Request(url, {headers:{accept:'text/html'}}));
    assert.equal(response?.status, 200);
    const html = await response.text();
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(html.includes(lang === 'es' ? '¿Cuántos bolivianos son' : 'How many bolivianos'));
    assert.ok(html.includes('data-market-examples'));
    assert.ok(html.includes(stamp));
  }
  assert.equal(calls['/api/blue-rate'], 1);
  assert.equal(calls['/api/daily-report'], 1);
});
