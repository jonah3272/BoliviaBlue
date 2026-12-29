import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {renderRateGuide} from '../seo/rateGuideSeo.js';
import {renderArticleHtml} from '../seo/articleSeo.js';
import middleware from '../middleware.js';
import {localizedLocation} from '../frontend/src/utils/pageLocale.js';
const require = createRequire(import.meta.url);
const {redirects, rewrites} = require('../vercel.json');
const base = 'https://www.boliviablue.com';
const shell = '<html lang="es"><head></head><body><div id="root"></div><script src="/app.js"></script></body></html>';

test('news assets and RSS never trigger article queries or a second rewrite', async () => {
  const fetchBefore = globalThis.fetch;
  const requests = [];
  try {
    globalThis.fetch = async url => { requests.push(String(url)); throw Error('unexpected request'); };
    for (const path of ['/noticias', '/noticias?lang=en', '/noticias/rss.xml', '/noticias/english.html', '/noticias/spanish.html']) {
      assert.equal(await middleware(new Request(base + path)), undefined);
    }
    assert.deepEqual(requests, []);
  } finally { globalThis.fetch = fetchBefore; }
  assert.equal(redirects.find(r=>r.source==='/noticias/index.html').destination, '/noticias');
  assert.equal(rewrites.find(r=>r.source==='/noticias/:slug').destination, '/noticias/spanish.html');
  assert.ok(!rewrites.some(r => r.destination==='/noticias/index.html'));
});

test('news articles keep one Spanish canonical and replace the index shell', () => {
  const path = '/noticias/prueba-1234';
  const news = renderRateGuide(shell, '/noticias', 'es');
  const article = renderArticleHtml(news, {status:200,language:'es',title:'Prueba',description:'Prueba',canonical:base+path,kind:'noticias',path},
    {kind:'noticias',slug:'prueba-1234',language:'en'});
  assert.equal(article.match(/rel="canonical"/g).length,1);
  assert.ok(article.includes('rel="canonical" href="'+base+path+'"'));
  assert.ok(!article.includes('data-seo-shell="noticias"'));
  assert.ok(!article.includes(path+'?lang=en'));
});

test('English news sends readers to English rates and back to the Spanish index', () => {
  const html = renderRateGuide(shell, '/noticias', 'en');
  assert.ok(html.includes('href="/?lang=en"'));
  assert.ok(html.includes('href="/noticias" hreflang="es"'));
  assert.ok(!html.includes('href="/"'));
  assert.equal(localizedLocation({pathname:'/noticias',search:'?lang=en',hash:'#news'}, 'es'),'/noticias#news');
  assert.equal(localizedLocation({pathname:'/calculadora',search:'?usd=100'}, 'en'),'/calculadora?usd=100&lang=en');
});
