import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { BASE, buildSitemapXml } = require('../api/_lib/sitemapXml.js');
const xml = buildSitemapXml();
const entries = [...xml.matchAll(/<url>\s*([\s\S]*?)<\/url>/g)].map(match => match[1]);
const findEntry = path => entries.filter(entry => entry.includes(`<loc>${BASE}${path}</loc>`));

test('December 29 QR content revision is discoverable for each canonical locale', () => {
  const pairs = [
    ['/', '/?lang=en'],
    ['/comparar-qr-tarjeta', '/comparar-qr-tarjeta?lang=en'],
    ['/guia-dinero-bolivia', '/bolivia-money-guide'],
  ];
  for (const [es, en] of pairs) {
    for (const path of [es, en]) {
      const matching = findEntry(path);
      assert.equal(matching.length, 1, path);
      const [entry] = matching;
      assert.match(entry, /<lastmod>2026-12-29<\/lastmod>/, path);
      assert.ok(entry.includes(`hreflang="es" href="${BASE}${es}"`), path);
      assert.ok(entry.includes(`hreflang="en" href="${BASE}${en}"`), path);
    }
  }
});

test('unrelated and dynamic-only pages retain their prior freshness policy', () => {
  assert.match(findEntry('/dolar-blue-hoy')[0], /<lastmod>2026-12-21<\/lastmod>/);
  assert.match(findEntry('/efectivo-o-tarjeta-bolivia')[0], /<lastmod>2026-10-22<\/lastmod>/);
  assert.doesNotMatch(findEntry('/prensa')[0], /<lastmod>/);
  assert.doesNotMatch(findEntry('/datos-historicos')[0], /<lastmod>/);
  assert.equal(entries.length, new Set(entries.map(entry => entry.match(/<loc>(.*?)<\/loc>/)[1])).size);
});
