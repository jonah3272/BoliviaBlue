import test from 'node:test';
import assert from 'node:assert/strict';
import middleware from '../middleware.js';
import { NEIGHBOR_FIAT_LIST, renderNeighborHtml } from '../seo/neighborSeo.js';
import { neighborQuote } from '../frontend/src/utils/neighborQuote.js';

const template = '<html lang="es"><head><title>Old</title></head><body><div id="root"><main>Old quote</main></div><script src="app.js"></script></body></html>';
for (const config of NEIGHBOR_FIAT_LIST) {
  const now = Date.now();
  const at = new Date(now - 60000).toISOString();
  const rate = { [config.buyField]: 0.012, [config.sellField]: 0.011, [config.updatedField]: at, updated_at_iso: new Date(now).toISOString() };
  test(config.code + ' requires its own time and two valid prices', () => {
    for (const overrides of [{[config.updatedField]:null}, {[config.updatedField]:new Date(now+120000).toISOString()},
      {[config.buyField]:false}, {[config.sellField]:0}, {[config.buyField]:NaN}, {[config.sellField]:Infinity}]) {
      const output = renderNeighborHtml(template, config, '', {...rate,...overrides}, now);
      assert.match(output, /Lectura no disponible/);
      assert.doesNotMatch(output, /<time|<table|Old quote/);
    }
    assert.equal(neighborQuote(config, rate, 'es', now + 1200000).stale,true);
    assert.equal(neighborQuote(config,{...rate,[config.derivationField]:'usdt-cross-last-valid'},'en',now).stale,true);
  });
  for (const lang of ['es','en']) test(config.code + ' ' + lang + ' matches for bots, visitors and failures',async t => {
    const suffix = lang === 'en' ? '?lang=en' : '';
    const url = 'https://www.boliviablue.com'+config.path+suffix;
    const before = globalThis.fetch;
    t.after(() => { globalThis.fetch = before; });
    let failed = false;
    globalThis.fetch = async input => String(input).includes('/api/blue-rate')
      ? failed ? new Response('',{status:502}) : Response.json(rate)
      : new Response(template);
    for (const agent of ['Googlebot','Mozilla/5.0']) {
      const response = await middleware(new Request(url,{headers:{'user-agent':agent}}));
      const html = await response.text();
      assert.equal(response.status,200);
      assert.ok(html.includes('rel="canonical" href="'+url+'"'));
      assert.ok(html.includes('datetime="'+at+'"'));
      assert.ok(html.includes(neighborQuote(config,rate,lang).title));
      assert.equal((html.match(/<h1/g)||[]).length,1);
      assert.match(html, /<script src="app.js"/);
      assert.match(html,config.thousandScale ? /<td>12.00<\/td><td>11.00/ : /<td>0.24<\/td><td>0.22/);
    }
    failed = true;
    const offline = await middleware(new Request(url));
    assert.equal(offline.headers.get('cache-control'),'no-store');
    assert.doesNotMatch(await offline.text(),/<time|Old quote|<table/);
    assert.equal(await (await middleware(new Request(url,{method:'HEAD'}))).text(),'');
  });
}
