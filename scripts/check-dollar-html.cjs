// No credentials or browser. Read the same HTML served to a first-time visitor.
const { readSnapshot, hasBoard, routes } = require('../shared/dollarSnapshot.cjs');
const assert = require('node:assert/strict');
const base = 'https://www.boliviablue.com';

async function check(route) {
  const url = base + route;
  const response = await fetch(url, {
    headers: { Accept: 'text/html', 'User-Agent': 'BoliviaBlue-HTML-monitor/1.0' },
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, `${url} returned ${response.status}`);
  const html = await response.text();
  const raw = html.match(/<script type="application\/json" id="bb-dollar-snapshot">([^<]*)<\/script>/i);
  const data = readSnapshot(raw?.[1]);
  assert.ok(data && hasBoard(data), 'Missing verified P2P or single BCB evidence');
  const visible = html.match(/<main\b[^>]*data-seo-shell[^>]*>[\s\S]*?<\/main>/i)?.[0] || '';
  const table = visible.match(/<tbody>([\s\S]+?)<\/tbody>/i)?.[1];
  assert.equal(table?.match(/<tr\b/g)?.length, data.source_count, 'Missing visible sources');
  assert.ok(visible.includes(`datetime="${data.updated_at_iso}"`), 'Missing observation time');
  assert.ok(visible.includes(`datetime="${data.official_source_date}"`), 'Missing BCB date');
  const answer = visible.match(/data-dollar-rate-answer>([^<]+)</)?.[1] || '';
  for (const amount of [data.buy_bob_per_usd, data.sell_bob_per_usd]) assert.ok(answer.includes(amount.toFixed(2)), 'Missing price');
  assert.ok(visible.includes('Bs/USD'), 'Missing BCB comparison');
  assert.doesNotMatch(visible, /Cargando lectura P2P|Compra —|Referencia oficial no disponible/);
  assert.ok(html.includes(`rel="canonical" href="${url}"`), 'Unexpected canonical');
  assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i);
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i);
  if (data.is_stale) assert.match(visible, /actualización pendiente|update pending/i, 'Missing stale warning');
  console.log(JSON.stringify({ checked_at: new Date().toISOString(), url, status: response.status,
    source: response.headers.get('x-bb-snapshot') || 'static', at: data.updated_at_iso,
    buy: data.buy_bob_per_usd, sell: data.sell_bob_per_usd, platforms: data.sources_used,
    bcb: data.official_mid, bcb_date: data.official_source_date, stale: data.is_stale }));
}

(async () => {
  for (const path of routes) for (const query of ['', '?lang=en']) {
    try { await check(path + query); }
    catch (err) { console.error(path + query, err.message); process.exitCode = 1; }
  }
})();
