import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../scripts/guide-score.mjs';

const row = (doc,event,extra={}) => ({doc,event,arm:doc==='a'?'holdout':'unit',experiment:'fixture',mode:'sponsor',...extra});
const offer = {partner:'eldorado',offer:'eldorado_bob_usdt',placement:'home_converter',variant:'v1',micros:'10'};
const enrolled = ['a','b','c'].map(id=>row(id,'mb_assigned'));
test('all assigned documents stay in the denominator and no earnings are inferred',()=>{
  const s=score([...enrolled,enrolled[1],row('b','mb_stage',{stage:'queued'}),row('b','referral_clicked',offer)]);
  assert.equal(s.unit.documents,2);
  assert.equal(s.unit.intentPerDocument,.5);
  assert.equal(s.unit.viewedThenClicked,null);
  assert.equal(s.unit.placementPerThousand,null);
  assert.equal(s.change.combinedPerThousand,null);
});
test('matches exact home exposure before intent and ignores repeat clicks and legacy events',()=>{
  const s=score([...enrolled,row('b','offer_viewed',offer),row('b','referral_clicked',{...offer,micros:20}),
    row('b','referral_clicked',offer),row('c','offer_viewed',offer),row('c','referral_clicked',{...offer,micros:5}),
    row('c','referral_clicked',{...offer,variant:'other'}),row('a','outbound_source_clicked',offer),
    row('a','referral_clicked',{...offer,placement:'buy_page'})]);
  assert.equal(s.unit.viewedThenClicked,.5);
  assert.equal(s.unit.intentPerDocument,1);
  assert.equal(s.holdout.intentDocuments,0);
});
test('CLS uses final cumulative score per metric id, includes zero and drops orphan docs',()=>{
  const vital=(doc,metric_id,score)=>row(doc,'web_vital',{metric:'CLS',metric_id,score});
  const s=score([...enrolled,vital('b','1',0),vital('b','2',.02),vital('b','2',.12),vital('z','3',1),
    vital('c','4',null),vital('a','5',.03)]);
  assert.equal(s.orphanDocuments,1);
  assert.equal(s.unit.clsSamples,2);
  assert.equal(s.unit.clsCoverage,.5);
  assert.equal(s.change.clsP75,.09);
});
test('uses separately verified ledger totals, including zero and negative adjustments',()=>{
  const s=score(enrolled,{experiment:'fixture',currency:'USD',placementRevenue:2,
    unit:{qualified:0,netCommission:-1},holdout:{qualified:1,netCommission:1}});
  assert.equal(s.unit.placementPerThousand,1000);
  assert.equal(s.unit.confirmedQualificationsPerThousand,0);
  assert.equal(s.change.combinedPerThousand,-500);
});
test('rejects mixed assignments, mismatched ledger and combined releases',()=>{
  assert.throws(()=>score([...enrolled,row('b','mb_stage',{arm:'holdout'})]));
  assert.throws(()=>score(enrolled,{experiment:'wrong',currency:'USD'}));
  assert.throws(()=>score([...enrolled,row('c','mb_stage',{experiment:'different'})]));
});
test('counts selling as well as buying and never matches a click to the opposite direction',()=>{
  const sale={...offer,offer:'eldorado_usdt_bob'};
  const s=score([...enrolled,row('b','offer_viewed',sale),row('b','referral_clicked',{...sale,micros:20}),
    row('c','offer_viewed',offer),row('c','referral_clicked',{...sale,micros:20})]);
  assert.equal(s.unit.intentPerDocument,1);
  assert.equal(s.unit.viewedThenClicked,.5);
});
