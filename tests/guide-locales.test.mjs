import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { renderRateGuide, rateGuidePaths } from '../seo/rateGuideSeo.js';
import { rateGuide } from '../frontend/src/data/rateGuides.js';
const require = createRequire(import.meta.url);
const { rewrites } = require('../vercel.json');
const { buildSitemapXml } = require('../api/_lib/sitemapXml.js');
const sitemap = buildSitemapXml();
const base = 'https://www.boliviablue.com';
const shell = '<html lang="es"><head><title>Old</title><link rel="canonical" href="https://www.boliviablue.com/"><script type="application/ld+json">{"name":"Old"}</script></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
for (const path of rateGuidePaths) {
  for (const lang of ['es', 'en']) {
    test(path + ' ' + lang + ' renders correct content and identity without JS', () => {
      const guide = rateGuide(path, lang);
      const url = base + path + (lang === 'en' ? '?lang=en' : '');
      const rule = rewrites.find(r => r.source === path && (!r.has || r.has.every(h => h.type === 'query' && h.key === 'lang' && h.value === lang)));
      assert.equal(rule.destination, path + (lang === 'en' ? '/english.html' : '/spanish.html'));
      const html = renderRateGuide(shell, path, lang);
      assert.ok(html.includes('<html lang="' + lang + '">'));
      assert.equal(html.match(/rel="canonical"/g).length, 1);
      assert.ok(html.includes('rel="canonical" href="' + url + '"'));
      assert.equal(html.match(/<h1\b/g).length, 1);
      assert.ok(html.includes(guide.intro));
      assert.ok(html.includes(guide.answer));
      assert.ok(html.includes('/app.js'));
      assert.equal(JSON.parse(html.match(/application\/ld\+json"[^>]*>(.*?)<\/script>/)[1]).url, url);
      const block = sitemap.split('</url>').find(s => s.includes('<loc>' + url + '</loc>'));
      for (const tag of ['es','en','x-default']) {
        const alt = 'hreflang="' + tag + '" href="' + base + path + (tag === 'en' ? '?lang=en' : '') + '"';
        assert.ok(html.includes(alt) && block.includes(alt));
      }
      for (const [href] of guide.links) {
        if (href.endsWith('#cash-quote')) {
          assert.equal(href, (lang === 'en' ? '/bolivia-money-guide' : '/guia-dinero-bolivia') + '#cash-quote');
        } else assert.equal(href.includes('?lang=en'), lang === 'en');
      }
      const other = lang === 'es' ? 'en' : 'es';
      const translation = path + (other === 'en' ? '?lang=en' : '');
      // Match the body anchor, not the existing head-only hreflang tag.
      assert.ok(html.includes('<a class="underline" href="' + translation + '" hreflang="' + other + '" lang="' + other + '">'));
      assert.ok(sitemap.includes('<loc>' + base + translation + '</loc>'));
      assert.equal(guide.translation.href, translation);
    });
  }
}
test('preserves staging noindex', () => {
  assert.match(renderRateGuide(shell.replace('<head>', '<head><meta name="robots" content="noindex">'), rateGuidePaths[0], 'en'), /noindex/);
});
test('sitemap uses unique URLs', () => {
  const urls = sitemap.match(/<loc>[^<]+/g);
  assert.equal(urls.length, new Set(urls).size);
});
import { compareOffers } from '../frontend/src/utils/offerComparison.js';
test('offer winner changes at the fee break-even point', () => {
  const offers = [{ price: '12.00', fee: '12' }, { price: '12,05', fee: '0' }];
  assert.deepEqual(compareOffers('100', offers, 'buy'), {totals:[121200,120500], winner:'B', savings:700});
  assert.equal(compareOffers('240', offers, 'buy').winner, null);
  assert.equal(compareOffers('241', offers, 'buy').winner, 'A');
  assert.deepEqual(compareOffers('100', offers, 'sell'), {totals:[118800,120500], winner:'B', savings:1700});
  for (const invalid of ['0', '1e5', '-500', '', '1,200.50', '0.0001']) assert.equal(compareOffers(invalid, offers, 'buy'), null);
  assert.equal(compareOffers('1', offers, 'sell'), null);
});

test('P2P guides are reachable in the same language down to the original study', () => {
  for (const lang of ['es', 'en']) {
    const suffix = lang === 'en' ? '?lang=en' : '';
    const routes = ['/que-es-dolar-blue', '/usdt-bolivia', '/binance-p2p-bolivia'];
    const study = lang === 'en' ? '/research/bolivia-blue-dollar-december-2026.html'
      : '/estudios/dolar-paralelo-bolivia-diciembre-2026.html';
    const destinations = ['/usdt-bolivia' + suffix, '/binance-p2p-bolivia' + suffix, study];
    routes.forEach((path, i) => {
      const html = renderRateGuide(shell, path, lang);
      assert.ok(html.includes('href="' + destinations[i] + '"'));
      assert.ok(sitemap.includes('<loc>' + base + destinations[i] + '</loc>'));
    });
  }
});

import { renderDollarRateHtml } from '../seo/dollarRateSeo.js';

test('each homepage links to its translation and its own USDT guide without JavaScript', () => {
  const home = shell.replace('<div id="root"></div>', '<div id="root"><main data-seo-shell="home"></main></div>');
  for (const lang of ['es', 'en']) {
    const other = lang === 'es' ? 'en' : 'es';
    const href = other === 'en' ? '/?lang=en' : '/';
    const guide = lang === 'en' ? '/usdt-bolivia?lang=en' : '/usdt-bolivia';
    const html = renderDollarRateHtml(home, '/', null, lang);
    assert.ok(html.includes('<a href="' + href + '" hreflang="' + other + '" lang="' + other + '">'));
    assert.ok(html.includes('<a href="' + guide + '">'));
    for (const url of [href, guide]) assert.ok(sitemap.includes('<loc>' + base + url + '</loc>'));
  }
});

test('legacy P2P URLs redirect to bilingual routes without an index rewrite loop', () => {
  const { redirects } = require('../vercel.json');
  for (const [from, to] of [
    ['/blog/dolar-blue-era-digital-binance', '/binance-p2p-bolivia'],
    ['/binance-p2p-bolivia/index.html', '/binance-p2p-bolivia'],
    ['/usdt-bolivia/index.html', '/usdt-bolivia'],
  ]) {
    const rule = redirects.find(r => r.source === from);
    assert.equal(rule.destination, to);
    assert.equal(rule.permanent, true);
    assert.ok(!rewrites.some(r => r.source === to && r.destination === to + '/index.html'));
  }
});

test('Bolivian Blue exposes a reciprocal translation and a localized USDT guide in initial HTML', () => {
  const input = shell.replace('<div id="root"></div>', '<div id="root"><main data-seo-shell="bolivian-blue"></main></div>');
  for (const lang of ['es', 'en']) {
    const alternate = lang === 'es' ? 'en' : 'es';
    const translation = '/bolivian-blue' + (alternate === 'en' ? '?lang=en' : '');
    const usdt = '/usdt-bolivia' + (lang === 'en' ? '?lang=en' : '');
    const html = renderDollarRateHtml(input, '/bolivian-blue', null, lang);
    const group = html.match(/<div data-quote-guide-links[^>]*>([\s\S]*?)<\/div>/)[1];
    for (const [target, locale] of [[translation, alternate], [usdt, lang]]) {
      assert.ok(group.includes('href="' + target + '" hreflang="' + locale + '" lang="' + locale + '"'));
      assert.ok(sitemap.includes('<loc>' + base + target + '</loc>'));
    }
    assert.equal(html.match(/data-quote-guide-links/g).length, 1);
    assert.ok(!renderDollarRateHtml(input, '/', null, lang).includes('data-quote-guide-links'));
  }
});

import { marketExamples, usdtExamples } from '../frontend/src/utils/marketExamples.js';

// Bybit row from the December 25 public snapshot. The extra decimals catch
// premature rounding, and distinct sides catch the former buy-only payout.
const observed = '2026-12-25T13:39:22.419Z';
const asOf = Date.parse(observed);
const platform = { id: 'bybit', buy: 11.815, sell: 11.782 };
const quote = {
  updated_at_iso: observed, buy_bob_per_usd: platform.buy, sell_bob_per_usd: platform.sell,
  source_observation: {
    version: 1, observed_at: observed, method: 'median_of_platform_quotes',
    quote_asset: 'USDT', fiat: 'BOB', platforms: [platform],
  },
};

for (const lang of ['es', 'en']) {
  test('USDT guide distinguishes cost from proceeds before rounding in ' + lang, () => {
    const result = usdtExamples(quote, lang, asOf);
    const home = marketExamples(quote, lang, asOf);
    assert.equal(result.iso, observed);
    assert.deepEqual(result.rows.map(r => r.amount), [1, 10, 50, 100, 500, 1000]);
    assert.deepEqual(result.rows.slice(2), home.rows);
    const hundred = result.rows.find(r => r.amount === 100);
    const money = new Intl.NumberFormat(lang === 'es' ? 'es-BO' : 'en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
    assert.equal(hundred.buy, money.format(1181.50));
    assert.equal(hundred.sell, money.format(1178.20));
    const html = renderRateGuide(shell, '/usdt-bolivia', lang);
    assert.ok(html.includes(lang === 'es' ? '100 × Venta menos' : '100 × Sell minus'));
    assert.ok(html.includes(lang === 'es' ? '100 × Compra más' : '100 × Buy plus'));
    assert.ok(!html.includes(observed));
  });
}

test('USDT guide withholds estimates for missing, stale, future or inconsistent observations', () => {
  for (const input of [null, {...quote, is_stale:true}, {...quote, source_observation:null},
    {...quote, sell_bob_per_usd:null}, {...quote, sell_bob_per_usd:platform.buy}]) {
    assert.equal(usdtExamples(input, 'es', asOf), null);
  }
  assert.equal(usdtExamples(quote, 'en', asOf - 1), null);
  assert.equal(usdtExamples(quote, 'en', asOf + 20 * 60000 + 1), null);
});

test('USDT and quote-comparison pages expose same-language links to the dated spread study', () => {
  for (const lang of ['es', 'en']) {
    const target = lang === 'en' ? '/research/bolivia-blue-dollar-december-2026.html' : '/estudios/dolar-paralelo-bolivia-diciembre-2026.html';
    const other = lang === 'en' ? 'es' : 'en';
    const alternate = '/cotiza-dolar-paralelo' + (other === 'en' ? '?lang=en' : '');
    const usdt = renderRateGuide(shell, '/usdt-bolivia', lang);
    const input = shell.replace('<div id="root"></div>', '<div id="root"><main data-seo-shell="cotiza"></main></div>');
    const comparison = renderDollarRateHtml(input, '/cotiza-dolar-paralelo', null, lang);
    for (const html of [usdt, comparison]) {
      assert.ok(html.includes('href="' + target + '#round-trip"'));
      assert.ok(sitemap.includes('<loc>' + base + target + '</loc>'));
    }
    const group = comparison.match(/<div data-quote-guide-links[^>]*>([\s\S]*?)<\/div>/)[1];
    assert.ok(group.includes('href="' + alternate + '" hreflang="' + other + '" lang="' + other + '"'));
    assert.ok(sitemap.includes('<loc>' + base + alternate + '</loc>'));
  }
});
