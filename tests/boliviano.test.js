import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import paths from '../shared/bolivianoPaths.cjs';
import { buildSitemapXml } from '../api/_lib/sitemapXml.js';
import { bolivianoRates, renderComparison } from '../seo/boliviano.js';
import { euroExamples, euroRateModel } from '../frontend/src/utils/euroRateModel.js';
import middleware from '../middleware.js';

const { JSDOM } = createRequire(new URL('../frontend/package.json',import.meta.url))('jsdom');
const script = readFileSync(new URL('../frontend/public/boliviano.js', import.meta.url), 'utf8');
const base = 'https://www.boliviablue.com';
const now = Date.parse('2026-12-14T16:00:00Z');
const data = {
  buy_bob_per_usd: 12.5, sell_bob_per_usd: 12, updated_at_iso:'2026-12-14T15:55:00Z',
  buy_bob_per_eur: 16, sell_bob_per_eur: 15.12345, eur_updated_at_iso: '2026-12-14T15:50:00Z',
  official_buy: 11, official_sell: 11, official_mid: 11,
  official_observation: {version:1,status:'verified',source:'bcb',source_url:'https://www.bcb.gob.bo/',
    source_date:'2026-12-14',observed_at:'2026-12-14T15:55:00Z',buy:11,sell:11,mid:11},
};

for (const [lang,path] of Object.entries(paths)) {
  test(lang + ' comparison has reciprocal alternatives and usable tables before JS', () => {
    const html = renderComparison(lang, bolivianoRates(data,now));
    const doc = new JSDOM(html).window.document;
    assert.equal(doc.documentElement.lang,lang);
    assert.equal(doc.querySelectorAll('h1').length,1);
    assert.equal(doc.querySelector('link[rel=canonical]').href,base+path);
    const entry = buildSitemapXml().split('<url>').find(e=>e.includes('<loc>'+base+path+'</loc>'));
    for(const [l,p] of Object.entries({...paths,'x-default':paths.es})){
      assert.equal(doc.querySelector('link[hreflang="'+l+'"]').href,base+p);
      assert.ok(entry.includes('hreflang="'+l+'" href="'+base+p+'"'));
    }
    assert.equal(doc.querySelectorAll('tbody tr').length,12);
    assert.ok(doc.querySelector('aside').textContent.includes('1 USD = 11'));
    assert.equal(JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent).url, base+path);
    assert.equal(doc.querySelectorAll('time').length,3);
    assert.ok(html.includes(data.eur_updated_at_iso));
    assert.ok(html.includes(data.updated_at_iso));
    assert.doesNotMatch(html,/NaN|undefined|Infinity/);
  });
}
test('all four directions calculate from raw sides, apply optional fees, and reject invalid input',()=>{
  const dom = new JSDOM(renderComparison('en',bolivianoRates(data,now)),{runScripts:'outside-only'});
  const {document:doc,Event}=dom.window;
  dom.window.eval(script);
  const set = (id,value) => {
    const el=doc.getElementById(id);
    if(id==='pair') el.selectedIndex=value;
    else el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    return doc.querySelector('output').value;
  };
  assert.equal(set('pair',0),'8.00 USD');
  assert.equal(set('pair',1),'1,200.00 BOB');
  assert.equal(set('pair',2),'6.25 EUR');
  assert.equal(set('pair',3),'1,512.345 BOB');
  assert.equal(set('fee',2),'1,482.0981 BOB');
  for(const value of [-1,101,''])assert.equal(set('fee',value),'—');
  set('fee',0);
  for(const value of [-1,''])assert.equal(set('amount',value),'—');
  dom.window.close();
});
test('missing, future or stale observations cannot power conversions or unverified official quotes',()=>{
  for(const iso of [null,'2026-12-14T18:00:00Z','2026-12-14T12:00:00Z']){
    const model=bolivianoRates({...data,eur_updated_at_iso:iso,official_mid:9},now);
    assert.equal(model.official,null);
    const html=renderComparison('en',model);
    assert.ok(!html.includes('data-buy="16"'));
    assert.ok(html.includes('data-buy="12.5"'));
    assert.ok(!html.includes('1 USD = 11'));
  }
  const old = {...data, eur_derivation:'usdt-cross-last-valid'};
  assert.deepEqual(euroExamples(old,euroRateModel(old,now),'en'),[]);
  const answers=euroExamples(data,euroRateModel(data,now),'en');
  assert.ok(answers[0][1].includes((data.sell_bob_per_eur*100).toFixed(2)));
  assert.ok(answers[1][1].includes('1600.00'));
  assert.ok(answers[2][1].includes('62.50'));
});
test('search, human and HEAD requests receive the same content and private previews stay noindex',async()=>{
  const prev=globalThis.fetch;
  const iso=new Date().toISOString();
  try{
    globalThis.fetch=async()=>Response.json({...data,eur_updated_at_iso:iso,updated_at_iso:iso});
    const request=(ua,method='GET',site=base)=>middleware(new Request(site+paths.en+'?utm_source=chatgpt.com',{method,headers:{'user-agent':ua}}));
    const human=await request('Mozilla');
    const html=await human.text();
    assert.equal(human.status,200);
    assert.equal(human.headers.get('content-language'),'en');
    assert.doesNotMatch(html,/utm_source|noindex/);
    for(const agent of ['OAI-SearchBot','Googlebot','ChatGPT-User']){
      assert.equal(await (await request(agent)).text(),html);
    }
    assert.equal(await (await request('Googlebot','HEAD')).text(),'');
    assert.match(await (await request('Mozilla','GET','https://preview.example')).text(),/noindex/);
    globalThis.fetch=async()=>{throw new Error('offline')};
    const down=await request('Mozilla');
    assert.equal(down.status,503);
    assert.equal(down.headers.get('cache-control'),'no-store');
    assert.doesNotMatch(await down.text(),/data-buy=|data-sell=/);
  }finally{globalThis.fetch=prev;}
});

test('localized answers use correct sides and omit stale estimates', () => {
  for (const lang of Object.keys(paths)) {
    const model = bolivianoRates(data, now);
    const doc = new JSDOM(renderComparison(lang, model)).window.document;
    const answers = doc.querySelectorAll('.conversion-answer');
    assert.match(answers[0].textContent, /1000 BOB ≈ 80[.,]00 USD/);
    assert.match(answers[0].textContent, /62[.,]50 EUR/);
    assert.match(answers[1].textContent.replace(/[\s,.]/g,''), /100EUR≈151235BOB/);
    for (const rate of Object.values(model.rates)) rate.stale = true;
    assert.ok(!renderComparison(lang, model).includes('class="conversion-answer"'));
  }
});
