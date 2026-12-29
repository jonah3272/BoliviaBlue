const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const provenance = require('../shared/rateProvenance.cjs');
const official = require('../shared/officialProvenance.cjs');
const root = path.resolve(__dirname, '..');
const start = Date.parse('2026-12-28T12:00:00Z');
const iso = n => new Date(n).toISOString();
const pairs = ['brl','eur','cop','pen','ars','clp'];

function row(at, options = {}) {
  const boardAt = options.boardAt ?? at;
  const board = official.createOfficialObservation({
    buy: 11.8, sell: 11.8,
    source_date: options.boardDay || new Date(boardAt - 4 * 3600000).toISOString().slice(0,10),
  }, iso(boardAt));
  const quote = { buy: 12, sell: 11.9 };
  const rates = Object.fromEntries(pairs.flatMap(code => [[`buy_bob_per_${code}`, code === 'eur' ? 13 : 2], [`sell_bob_per_${code}`, code === 'eur' ? 12.9 : 1.9]]));
  return { t: iso(at), ...quote, ...rates,
    source_observation: provenance.createSourceObservation({ ...quote, platforms:[{ id:'binance', ...quote }] }, iso(at)),
    ...official.observationPayload(board, { now: at }) };
}

function fixture(initial = row(start - 1000)) {
  let now = start, latest = initial, heal, fallback, dbError, throwRead;
  const counts = { clients: 0, reads: 0, timestamp: 0, fallbacks: 0, heals: 0, card: 0, healOptions: null };
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const stale = (at, threshold = 1200000) => !Number.isFinite(Date.parse(at)) || now - Date.parse(at) > threshold;
  const db = { from(table) {
    assert.equal(table, 'rates');
    const query = { fields: '', select(fields) { this.fields = fields; return this; }, not() { return this; }, order() { return this; }, limit() { return this; },
      async single() {
        counts.reads++;
        if (throwRead) throw Error('database offline');
        await new Promise(resolve => setImmediate(resolve));
        return { data: latest, error: dbError };
      },
      async maybeSingle() {
        if (this.fields === 't') { counts.timestamp++; return { data: latest && { t: latest.t } }; }
        counts.fallbacks++;
        return { data: fallback };
      },
    }; return query;
  }};
  const context = { module: { exports: {} }, Date: Clock, console: { error() {} }, require(name) {
    if (name.includes('officialProvenance')) return {...official, officialPayload:(value,options={})=>official.officialPayload(value,{now,...options})};
    if (name.includes('rateProvenance')) return provenance;
    if (name === './_lib/binanceRefresh') return { STALE_MS:1200000, isRateStale:stale,
      createSupabaseClient:() => { counts.clients++; return db; },
      refreshBlueFromBinance:async (_, opts) => { counts.heals++; counts.healOptions = opts; if (!heal) throw Error('upstream offline'); return { row:heal, eurDerivation:'p2p-usdt' }; },
    };
    if (name === './_lib/officialRate') return { attachOfficial:async data => data };
    if (name === './_lib/cardRate') return { attachFreshCardRate:async () => { counts.card++; return { t:iso(now - 1199000), visa_bob_per_usd:12 }; }, toPayload:r => ({...r, updated_at_iso:r.t, is_stale:stale(r.t)}) };
    throw Error(name);
  }};
  vm.runInNewContext(fs.readFileSync(path.join(root,'api/blue-rate.js'),'utf8'),context);
  async function request(view, method = 'GET') {
    const result = { headers:{} };
    const res = { setHeader(k,v) { result.headers[k] = v; }, status(code) { result.status = code; return this; }, json(v) { result.data = v; return this; }, end() { return this; } };
    await context.module.exports({ method, query:view ? {view} : {} }, res);
    return result;
  }
  return { request, counts, setNow:n => now=n, setLatest:r => latest=r, setHeal:r=>heal=r, setFallback:r=>fallback=r, setDbError:e=>dbError=e, setThrowRead:v=>throwRead=v };
}
const ttl = r => /s-maxage=(\d+)/.exec(r.headers['Cache-Control'])?.[1] || null;

test('50 simultaneous complete requests share one Supabase read and preserve the exact observation', async () => {
  const f = fixture();
  const results = await Promise.all(Array.from({length:50}, () => f.request()));
  assert.equal(f.counts.reads,1);
  assert.equal(f.counts.clients,1);
  for (const r of results) {
    assert.equal(r.status,200);
    assert.equal(r.data.updated_at_iso,iso(start-1000));
    assert.equal(r.data.generated_at_iso,iso(start));
    assert.equal(r.data.source_count,1);
    assert.equal(r.data.official_status,'verified');
    assert.equal(ttl(r),'120');
  }
  f.setNow(start+60000);
  assert.equal(ttl(await f.request()),'60');
  assert.equal(f.counts.reads,1);
  f.setNow(start+120000);
  f.setLatest(row(start+119000));
  const fresh = await f.request();
  assert.equal(f.counts.reads,2);
  assert.equal(f.counts.clients,1);
  assert.equal(fresh.data.updated_at_iso,iso(start+119000));
  assert.equal(ttl(fresh),'120');
});

test('already-aged cache can never extend across USD, EUR, BCB, or generation expiry', async () => {
  for (const [reading, expected] of [
    [row(start-1199000), '1'],
    [row(start-1000,{boardAt:start-21600000+1000}), '1'],
  ]) {
    const f = fixture(reading);
    const r = await f.request();
    assert.equal(ttl(r),expected);
    f.setNow(start+1001);
    const after = await f.request();
    assert.equal(f.counts.reads,2);
    if (Date.parse(reading.t) === start-1199000) {
      assert.equal(after.headers['Cache-Control'],'no-store');
      assert.equal(after.data.is_stale,true);
    } else {
      assert.equal(after.data.official_status,'stale');
      assert.equal(after.data.official_observed_at,reading.official_observed_at);
    }
  }
  const f=fixture();
  const r=await f.request();
  assert.equal(provenance.publicRateCacheUntil(r.data,start+119000),start+120000);
  assert.equal(provenance.publicRateCacheUntil(r.data,start+120000),0);
  for (const changes of [
    {eur_updated_at_iso:iso(start-2000)},
    {eur_derivation:'usdt-cross-last-valid'},
    {official_mid:null},
    {source_observation:null},
    {generated_at_iso:iso(start+1000)},
  ]) assert.equal(provenance.publicRateCacheUntil({...r.data,...changes},start),0);
});

test('verified official data becomes explicitly stale at Bolivia midnight', async () => {
  const midnight=Date.parse('2026-12-29T04:00:00Z');
  const reading=row(midnight-2000);
  const f=fixture(reading);
  f.setNow(midnight-1000);
  const before=await f.request();
  assert.equal(before.data.official_status,'verified');
  assert.equal(ttl(before),'1');
  f.setNow(midnight+1);
  const after=await f.request();
  assert.equal(f.counts.reads,2);
  assert.equal(after.data.official_status,'stale');
  assert.equal(after.data.official_source_date,'2026-12-28');
  assert.equal(after.data.official_observed_at,reading.official_observed_at);
});

test('missing EUR uses a dated last-valid observation and is never cached', async () => {
  const f=fixture({...row(start-1000),buy_bob_per_eur:null,sell_bob_per_eur:null});
  f.setFallback({t:iso(start-2000000),buy_bob_per_eur:13,sell_bob_per_eur:12.9});
  for (let i=0;i<2;i++) {
    const r=await f.request();
    assert.equal(r.data.eur_updated_at_iso,iso(start-2000000));
    assert.equal(r.data.eur_derivation,'usdt-cross-last-valid');
    assert.equal(r.headers['Cache-Control'],'no-store');
  }
  assert.equal(f.counts.reads,2); assert.equal(f.counts.fallbacks,2);
});

test('a self-heal failure keeps the original stale USD reading; concurrent repair runs once and excludes Wise', async () => {
  const f=fixture(row(start-1200001));
  const failed = await Promise.all(Array.from({length:30},()=>f.request()));
  assert.equal(f.counts.heals,1);
  assert.equal(f.counts.reads,1);
  assert.equal(f.counts.timestamp,1);
  assert.equal(f.counts.healOptions.refreshCard,false);
  for(const r of failed) {
    assert.equal(r.data.is_stale,true); assert.equal(r.data.updated_at_iso,iso(start-1200001));
    assert.equal(r.headers['Cache-Control'],'no-store');
  }
  f.setHeal(row(start));
  const recovered=await f.request();
  assert.equal(f.counts.heals,2);
  assert.equal(recovered.data.is_stale,false); assert.equal(ttl(recovered),'120');
});

test('database errors and missing rows never stick; card view is isolated and expires at its own boundary', async () => {
  const f=fixture(null);
  const failed=await f.request();
  assert.equal(failed.status,503); assert.equal(failed.headers['Cache-Control'],'no-store');
  f.setThrowRead(true);
  assert.equal((await f.request()).status,500);
  f.setThrowRead(false);
  f.setLatest(row(start-1000));
  assert.equal((await f.request()).status,200);
  const card=await f.request('card');
  assert.equal(card.data.visa_bob_per_usd,12);
  assert.equal(card.data.buy_bob_per_usd,undefined);
  assert.equal(f.counts.card,1); assert.equal(ttl(card),'1');
  const blue=await f.request();
  assert.equal(blue.data.visa_bob_per_usd,undefined);
  assert.equal(f.counts.reads,3);
  assert.equal((await f.request(null,'OPTIONS')).status,200);
  assert.equal((await f.request(null,'POST')).status,405);
});

test('scheduled collection still collects card rates, traffic repair does not', async () => {
  let cardCalls=0, inserts=0;
  const context={module:{exports:{}},Date,console,process:{env:{}},fetch:async()=>({ok:false}),require(name){
    if(name.includes('rateProvenance')) return provenance;
    if(name==='@supabase/supabase-js')return {};
    if(name==='./p2pCrossSource')return {fetchCrossSourceBobRates:async()=>({buy:12,sell:11.9,sources_used:['binance'],platforms:[{id:'binance',buy:12,sell:11.9}]}), fetchBinanceSide:async()=>4};
    if(name==='./fxDerive')return require('../api/_lib/fxDerive');
    if(name==='./officialRate')return {resolveOfficialRate:async()=>({})};
    if(name==='./cardRate')return {refreshCardRates:async()=>{cardCalls++;return {t:'card'};}};
    throw Error(name);
  }};
  vm.runInNewContext(fs.readFileSync(path.join(root,'api/_lib/binanceRefresh.js'),'utf8'),context);
  const db={from(){return {insert:async()=>{inserts++;return {error:null};}};}};
  assert.equal((await context.module.exports.refreshBlueFromBinance(db,{refreshCard:false})).cardRate,null);
  assert.equal(cardCalls,0);
  assert.equal((await context.module.exports.refreshBlueFromBinance(db)).cardRate.t,'card');
  assert.equal(cardCalls,1); assert.equal(inserts,2);
});
