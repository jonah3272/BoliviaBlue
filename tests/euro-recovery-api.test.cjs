const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function handler(file, mocks) {
  const context = { module: {}, Date, console, process: { env: { SUPABASE_URL: 'test', SUPABASE_ANON_KEY: 'test' } },
    require: id => { assert.ok(id in mocks, id); return mocks[id]; } };
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, '../api', file), 'utf8'), context);
  return context.module.exports;
}
async function get(api, query = {}) {
  const res = { headers: {}, setHeader(k,v) { this.headers[k] = v; },
    status(n) { this.code = n; return this; }, json(value) { this.body = value; } };
  await api({ method: 'GET', query }, res);
  return res;
}

test('EUR recovery reads one complete stored pair, keeps its time and rejects invalid or absent data', async () => {
  const row = { t: '2026-01-02T03:04:05Z', buy_bob_per_eur: 12.51, sell_bob_per_eur: 12.47 };
  const db = { from(){ return this; }, select(){return this;}, gte(){return this;}, lte(){return this;},
    order(){return this;}, limit(){return { data: this.rows };} };
  const api = handler('historical-data.js', { '@supabase/supabase-js': { createClient: () => db }, './_lib/historicalExport': {} });
  const query = { feature: 'euro-snapshot' };
  db.rows = [{ ...row, t: 'invalid' }, { ...row, sell_bob_per_eur: null }, { ...row, t:'2999-01-01T00:00:00Z' }];
  assert.equal((await get(api, query)).code, 503);
  db.rows.push(row);
  const result = await get(api, query);
  assert.equal(result.code, 200);
  assert.equal(result.body.eur_updated_at_iso, row.t);
  assert.equal(result.body.is_stale, true);
  assert.equal(result.headers['Cache-Control'], 'no-store');
  assert.equal(result.body.buy_bob_per_eur, 12.51);
  assert.equal(result.body.sell_bob_per_eur, 12.47);
});

test('carried EUR cannot taint subsequent rows, and a cached public rate never answers card requests', async () => {
  let reads = 0, cards = 0;
  const t = new Date(Date.now()-1000).toISOString();
  const official = require('../shared/officialProvenance.cjs');
  const sources = require('../shared/rateProvenance.cjs');
  const board = official.createOfficialObservation({buy:11.6,sell:11.6,source_date:new Date(Date.parse(t)-4*3600000).toISOString().slice(0,10)}, t);
  const row = { t, buy:11.8, sell:11.7, ...official.observationPayload(board),
    source_observation:sources.createSourceObservation({buy:11.8,sell:11.7,platforms:[{id:'binance',buy:11.8,sell:11.7}]},t) };
  for (const code of ['cop','ars','pen','clp']) {
    row['buy_bob_per_' + code] = 1;
    row['sell_bob_per_' + code] = 1;
  }
  const db = { from(){return this;},select(){return this;},order(){return this;},limit(){return this;},not(){return this;},
    single(){ reads++; return {data:{...row}}; },
    maybeSingle(){return {data:{t:'2026-01-02T03:04:05Z', buy_bob_per_eur:12, sell_bob_per_eur:11.98}};} };
  const api = handler('blue-rate.js', {
    './_lib/binanceRefresh': { createSupabaseClient:()=>db, isRateStale:()=>false, STALE_MS:1200000 },
    '../shared/officialProvenance.cjs': official,
    '../shared/rateProvenance.cjs': sources,
    './_lib/officialRate': { attachOfficial:r=>r },
    './_lib/cardRate': { attachFreshCardRate:()=>{ cards++; return {visa:11.7}; },toPayload:r=>r },
  });
  const prior = await get(api);
  assert.equal(prior.body.eur_derivation, 'usdt-cross-last-valid');
  assert.equal(prior.headers['Cache-Control'], 'no-store');
  Object.assign(row, {buy_bob_per_eur:12.5, sell_bob_per_eur:12.4});
  const live = await get(api);
  assert.equal(live.body.eur_derivation, 'usdt-cross');
  assert.equal(live.body.eur_updated_at_iso,t);
  assert.equal((await get(api)).body.buy_bob_per_eur,12.5);
  assert.equal(reads,2);
  assert.equal(cards,0);
  assert.equal((await get(api,{view:'card'})).body.visa,11.7);
  assert.equal(cards,1);
});
