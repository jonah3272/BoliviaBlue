import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {conversionExamples} from '../frontend/src/utils/conversionExamples.js';
import {renderPressStories} from '../frontend/src/data/pressStories.js';
import {buildDollarRateSearchCopy} from '../frontend/src/utils/dollarRateSearchCopy.js';
import middleware from '../middleware.js';

function row(t, buy = 12, sell = 11) {
  return { t, buy, sell, source_observation: {version:1, observed_at:t, method:'median_of_platform_quotes',
    quote_asset:'USDT', fiat:'BOB', platforms:[{id:'binance',buy,sell}] } };
}
const now = Date.parse('2026-12-28T15:00:00Z');
const sample = row(new Date(now - 60000).toISOString());
for (const lang of ['es','en']) {
  test(lang + ' examples use the correct side, direction, amount and language', () => {
    const doc = JSDOM.fragment(conversionExamples(sample, lang, now));
    assert.equal(doc.querySelectorAll('table').length,3);
    assert.equal(doc.querySelectorAll('th[scope=col]').length,6);
    for(const [key,n,expected] of [['usd',19,209],['usd',1200,13200],['usd',1700,18700],['bob',1000,83.33]]) {
      const href = '/calculadora?' + key+'='+n+(lang==='en'?'&lang=en':'');
      const link = doc.querySelector('a[href="'+href+'"]');
      assert.equal(link.closest('tr').querySelector('td').textContent,expected.toLocaleString(lang==='es'?'es-BO':'en-US',{minimumFractionDigits:2})+(key==='usd'?' Bs':' USD'));
    }
    assert.ok(!doc.textContent.includes('NaN'));
    assert.equal(doc.querySelector('time').dateTime,sample.t);
  });
  test(lang + ' delayed quotes have a date and no answer table',()=>{
    for(const q of [{...sample,is_stale:true},row(new Date(now-1200001).toISOString())]){
      const html=conversionExamples(q,lang,now);
      assert.ok(html.includes(q.t));
      assert.doesNotMatch(html,/<table|209[.,]00/);
    }
    assert.equal(conversionExamples({...sample,sell:30},lang,now),'');
    assert.equal(conversionExamples(null,lang,now),'');
  });
  test(lang+' editorial quote includes the sample, gaps and the original study',()=>{
    const html=renderPressStories(lang);
    assert.match(html,/8[.,]20/);assert.match(html,/9[.,]75/);assert.match(html,/3[.,]916/);
    assert.match(html,/14.*16/); assert.match(html,/2026.html/);
  });
  test(lang+' fresh answer starts with the two sides and flags USDT',()=>{
    const answer=buildDollarRateSearchCopy({...sample,updatedAt:sample.t,now,language:lang}).answer;
    assert.match(answer,/1 USDT.*12\.00.*11\.00/);
  });
}
test('a newer backup replaces a 25-minute-old calculator quote',async()=>{
  const original=globalThis.fetch;
  const recent=row(new Date(Date.now()-60000).toISOString());
  try{
    globalThis.fetch=async url=>url.pathname.endsWith('index.html')?new Response('<html lang="en"><head></head><body><div id="root"></div></body></html>'):Response.json(url.pathname==='/api/blue-rate'?row(new Date(Date.now()-1500000).toISOString(),13,12):recent);
    const res=await middleware(new Request('https://example.org/calculadora?lang=en',{headers:{accept:'text/html'}}));
    const doc=new JSDOM(await res.text()).window.document;
    assert.equal(doc.querySelector('time').dateTime,recent.t);
    assert.equal(doc.querySelectorAll('table').length,3);
  }finally{globalThis.fetch=original;}
});
