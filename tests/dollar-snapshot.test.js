import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import middleware from '../middleware.js';
import durable from '../shared/dollarSnapshot.cjs';
import { dollarSeed, checkedUpdate } from '../frontend/src/utils/dollarSeed.js';
import { normalizeHomeRatePayload } from '../frontend/src/utils/dollarRateSearchCopy.js';
import { renderDollarRateHtml } from '../seo/dollarRateSeo.js';

const require = createRequire(new URL('../frontend/package.json', import.meta.url));
const { JSDOM } = require('jsdom');
const now = Date.now();
const template = '<html lang="es"><head><title>Old</title><meta name="description" content="Old"></head><body><main data-seo-shell="home"></main></body></html>';
function sample(minutes, buy = 12) {
  const t = new Date(now - minutes * 60000).toISOString();
  return {
    t, buy, sell: 11.92, source_observation: {
      version: 1, method: 'median_of_platform_quotes', quote_asset: 'USDT', fiat: 'BOB', observed_at: t,
      platforms: [{ id: 'binance', buy, sell: 11.92, extra: '</script>private' }],
    },
    official_buy: 11.90, official_sell: 11.90, official_mid: 11.90,
    official_observation: { version: 1, status: 'verified', source: 'bcb', source_url: 'https://www.bcb.gob.bo/',
      source_date: new Date(Date.parse(t) - 14400000).toISOString().slice(0, 10), observed_at: t, buy: 11.90, sell: 11.90, mid: 11.90 },
  };
}

test('only accept verified, past observations and never leak arbitrary quote fields', () => {
  const row = sample(2);
  for (const bad of [null, sample(-15), { ...row, buy: 20 }, { ...row, sell: 0 }, { ...row, t: null },
    { ...row, source_observation: null }, { ...row, buy: true }]) assert.equal(durable.snapshot(bad, now), null);
  const newer = { ...sample(3,12.01), official_observation: null };
  const older = sample(9);
  const result = durable.bestSnapshot([older, sample(-1), newer], now);
  assert.equal(result.buy_bob_per_usd,12.01);
  assert.equal(result.official_status, 'stale');
  assert.equal(result.official_observed_at,older.t);
  assert.doesNotMatch(JSON.stringify(result),/private/);
  assert.equal(durable.readSnapshot('invalid'),null);
  assert.throws(() => checkedUpdate(older, row));
  assert.throws(() => checkedUpdate({ ...row, buy: 95 }, row));
  assert.equal(checkedUpdate(row, older).updated_at_iso,row.t);
});

for (const route of durable.routes) for (const lang of ['es','en']) {
  test(`${route} ${lang} cold HTML survives API, database and browser refresh failures`, async () => {
    const originalFetch = globalThis.fetch, originalDoc = globalThis.document;
    const backup = sample(120,11.96), db = sample(14,11.98), current = sample(2,12.01);
    const asset = renderDollarRateHtml(template, route, normalizeHomeRatePayload(backup), 'es', now);
    try {
      for (const [live, persisted, choice, row] of [
        [current, null, 'api', current], [null, db, 'database', db],
        [{...current, buy:42}, db, 'database', db], [sample(-20), null, 'build', backup],
        [null, null, 'build', backup], [sample(180), sample(181), 'build', backup],
      ]) {
        globalThis.fetch = async url => {
          const path = String(url);
          if (path.includes('view=home-summary')) return new Response(null, { status: 503 });
          if (path.includes('/api/blue-rate')) {
            if (!live) throw new Error('offline');
            return Response.json(live);
          }
          if (path.includes('feature=dollar-snapshot')) return persisted ? Response.json(persisted) : new Response(null,{ status: 503 });
          return new Response(asset, { headers: { 'content-type':'text/html' } });
        };
        let first;
        for (const agent of ['Mozilla/5.0', 'Googlebot/2.1', 'OAI-SearchBot']) {
          const response = await middleware(new Request('https://www.boliviablue.com'+route+(lang==='en'?'?lang=en':''), { headers:{ accept:'text/html','user-agent':agent } }));
          assert.equal(response.status,200);
          assert.equal(response.headers.get('x-bb-snapshot'),choice);
          const body = await response.text();
          if (first) { assert.equal(body,first); continue; }
          first = body;
          const doc = new JSDOM(body).window.document;
          globalThis.document = doc;
          const seed = dollarSeed();
          assert.equal(seed.updated_at_iso,row.t);
          assert.equal(seed.buy,row.buy);
          assert.equal(seed.is_stale,choice !== 'api');
          assert.equal(doc.querySelectorAll('#bb-dollar-snapshot').length,1);
          assert.equal(doc.querySelectorAll('[data-home-source-comparison]').length,1);
          assert.ok(doc.querySelector('time[datetime="'+row.t+'"]'));
          assert.match(doc.querySelector('tbody').textContent,/Binance P2P/);
          assert.match(doc.querySelector('[data-home-official-reference]').textContent,/11.90 Bs\/USD/);
          assert.equal(doc.querySelectorAll('[data-dollar-comparison] a:is([href^="/calculadora?usd="],[href^="/calculadora?bob="])').length,4);
          assert.doesNotMatch(body,/private|Cargando lectura|Compra —/);
          if (choice !== 'api') {
            assert.match(doc.querySelector('[data-dollar-comparison]').textContent,/actualización pendiente|update pending/);
            assert.doesNotMatch(doc.title,/en vivo/i);
            assert.equal(response.headers.get('cache-control'),'no-store');
          } else if (route==='/' && lang==='es') {
            assert.match(doc.title,/^Dólar blue en Bolivia hoy \| Compra, venta y cambio de \$100$/);
            assert.match(doc.querySelector('meta[name=description]').content,/dólar paralelo.*oficial del BCB.*100 dólares antes de comisiones/);
          }
          doc.defaultView.close();
        }
      }
    } finally {
      globalThis.fetch = originalFetch;
      if (originalDoc) globalThis.document = originalDoc;
      else delete globalThis.document;
    }
  });
}

test('calculator HTML shows both directions, original clock and dated BCB, including fallback', async () => {
  const previous = globalThis.fetch;
  try {
    for (const stale of [false, true]) {
      const row = sample(stale ? 90 : 1);
      globalThis.fetch = async url => {
        if (url.pathname.endsWith('index.html')) return new Response('<html lang="es"><head></head><body><div id="root"></div></body></html>');
        if (stale && url.pathname === '/api/blue-rate') return new Response(null, { status: 503 });
        return Response.json(row);
      };
      const res = await middleware(new Request('https://www.boliviablue.com/calculadora?lang=en', { headers: { accept: 'text/html' } }));
      const html = await res.text();
      assert.ok(html.includes(row.t));
      assert.equal(html.includes('178.80 Bs'), !stale);
      assert.equal(html.includes('83.33 USD'), !stale);
      assert.equal(html.includes('BCB ' + row.official_observation.source_date), !stale);
      assert.equal(html.includes('data-calculator-delayed'), stale);
      assert.ok(!html.includes('</script>private'));
    }
  } finally { globalThis.fetch = previous; }
});

test('reviewed anomalous readings cannot return as cached snapshots', () => {
  const row = sample(1, 77.77);
  row.t = row.source_observation.observed_at = '2026-12-14T04:57:44Z';
  row.sell = row.source_observation.platforms[0].sell = 78.88;
  assert.equal(durable.snapshot(row, Date.parse(row.t)), null);
});
