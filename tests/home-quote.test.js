import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeQuote, quoteExample } from '../frontend/src/utils/homeQuote.js';
import { estimatePurchase } from '../frontend/src/utils/homeExchange.js';
import { estimateSale } from '../frontend/src/utils/estimateSale.js';
import official from '../shared/officialProvenance.cjs';

const t = '2026-12-15T12:01:00Z';
const now = Date.parse(t) + 30000;
const rate = {
  buy: 11.95, sell: 11.88, updated_at_iso:t,
  buy_bob_per_eur:12.71, sell_bob_per_eur:12.61, eur_updated_at_iso:t,
  official_buy:11.87, official_sell:11.87, official_mid:11.87,
  official_observation: official.createOfficialObservation({buy:11.87,sell:11.87,source_date:'2026-12-15'}, t),
};
const row = { t, source:'wise-mid', visa_bob_per_usd:11.915 };
const model = (mode, options = {}) => homeQuote({ mode, rate, currency:'USD', language:'es', card:{row}, feeId:'0', now, ...options });
test('parallel trade direction and currency changes never substitute USD for an unavailable cross', () => {
  const usd = model('blue');
  assert.equal(usd.unit,'USDT');
  assert.equal(estimatePurchase(1195,usd.buy),'100.0000');
  assert.equal(estimateSale(100,usd.sell),'1188.00');
  const eur = model('blue',{currency:'EUR'});
  assert.equal(quoteExample(eur).bob, '1271.00');
  assert.equal(estimateSale(100,eur.sell),'1261.00');
  assert.equal(model('blue',{currency:'BRL'}).available,false);
  assert.equal(model('blue',{currency:'EUR',rate:{...rate,eur_updated_at_iso:'2026-12-15T08:00:00Z'}}).stale,true);
  assert.equal(estimatePurchase(34,0.0034),'10000.0000');
});
test('official data is verified, independent of parallel freshness and always USD', () => {
  const bcb=model('official',{currency:'EUR',rate:{...rate,is_stale:true}});
  assert.equal(bcb.currency,'USD');
  assert.equal(bcb.available,true);
  assert.equal(quoteExample(bcb).bob,'1187.00');
  assert.equal(bcb.stale,false);
  assert.equal(model('official',{rate:{...rate,official_observation:null}}).available,false);
  assert.equal(model('official',{rate:{...rate,official_mid:13}}).available,false);
  assert.equal(model('official',{now:now+86400000}).stale,true);
});
test('card estimate includes the selected fee exactly once and retains its own timestamp', () => {
  for(const feeId of ['0','2.7','3']){
    const card=model('card',{currency:'EUR',feeId});
    assert.equal(card.currency,'USD');
    assert.equal(card.at,t);
    assert.equal(card.wise,true);
    assert.equal(card.stale,false);
    assert.equal(card.buy,card.sell);
    assert.equal(card.buy,Math.round((11.915/(1+Number(feeId)/100))*10000)/10000);
  }
});
test('missing, stale, undated and failed card reads never use BCB or parallel quotes', () => {
  for (const bad of [null,{}, {...row,t:null},{...row,visa_bob_per_usd:0},{...row,t:'2030-01-01T00:00:00Z'}]) {
    const card=model('card',{card:{row:bad}});
    assert.equal(card.available,false);
    assert.equal(card.buy,null);
  }
  assert.equal(model('card',{card:{row,failed:true}}).stale,true);
  assert.equal(model('card',{now:now+46*60000}).stale,true);
});
