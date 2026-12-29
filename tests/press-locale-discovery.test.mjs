import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { renderPressStories } from '../frontend/src/data/pressStories.js';
const { BASE, buildSitemapXml } = createRequire(import.meta.url)('../api/_lib/sitemapXml.js');

test('sitemap pairs both press canonicals without archive cursors', () => {
  const entries = buildSitemapXml().split('</url>').filter(e => e.includes('<loc>' + BASE + '/prensa'));
  assert.equal(entries.length, 2);
  for (const suffix of ['', '?lang=en']) {
    const entry = entries.find(e => e.includes('<loc>' + BASE + '/prensa' + suffix + '</loc>'));
    assert.ok(entry);
    for (const lang of ['es', 'en', 'x-default']) {
      assert.ok(entry.includes(`hreflang="${lang}" href="${BASE}/prensa${lang === 'en' ? '?lang=en' : ''}"`));
    }
  }
});

for (const lang of ['es','en']) {
  for (const before of [null, '2026-11-21', '2026-02-31', '"><img>']) {
    test('press navigation ' + lang + ' / ' + before, () => {
      const older = before === '2026-11-21';
      const es = older ? '/prensa?before=2026-11-21' : '/prensa';
      const en = es + (older ? '&amp;' : '?') + 'lang=en';
      const html = renderPressStories(lang, before);
      const english = lang === 'en';
      assert.ok(html.includes(`href="${english ? es : en}" hreflang="${english ? 'es' : 'en'}"`));
      assert.ok(html.includes(`href="${english ? en : es}#informes-diarios"`));
      assert.equal(html.match(/#informes-diarios/g).length, 1);
      assert.ok(!html.includes('<img>'));
      assert.ok(html.includes(english ? '/research/bolivia-blue-dollar-december-2026.html"' : '/estudios/dolar-paralelo-bolivia-diciembre-2026.html"'));
      for (const path of ['/comparar-qr-tarjeta', '/dolar-blue-santa-cruz']) {
        assert.ok(html.includes(`href="${path}${english ? '?lang=en' : ''}"`));
      }
    });
  }
}

test('link the Spanish remittance study once in each kit without inventing an English URL', () => {
  const path = '/estudios/remesas-mexico-bolivia.html';
  const xml = buildSitemapXml();
  assert.equal(xml.split('<loc>' + BASE + path + '</loc>').length, 2);
  assert.ok(!xml.includes(path + '?'));
  for (const lang of ['es', 'en']) {
    const html = renderPressStories(lang);
    assert.equal(html.split('href="' + path + '"').length, 2);
    assert.ok(!html.includes(path + '?'));
    if (lang === 'en') assert.match(html, /Spanish guide/);
  }
});
