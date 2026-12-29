const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');
const { JSDOM } = require('jsdom');
const { BASE, buildSitemapXml } = require('../../api/_lib/sitemapXml.js');
const { checkHtml } = require('./check-jsonld.cjs');

const path = '/estudios/remesas-mexico-bolivia.html';
const url = BASE + path;
const read = name => readFileSync(resolve(__dirname, '../public/estudios', name));
const html = read('remesas-mexico-bolivia.html').toString();
const doc = new JSDOM(html, { url }).window.document;
const csv = 'cotizaciones-mx-bo-2026-12-27.csv';
const pdf = 'remesas-mexico-bolivia.pdf';
// The frozen source has no quoted or multiline fields. Reject any format change.
const [header, ...lines] = read(csv).toString().trim().split(/\r?\n/);
const keys = header.split(',');
const quotes = lines.map(line => {
  const values = line.split(',');
  assert.equal(values.length, keys.length);
  return Object.fromEntries(keys.map((k,i) => [k, values[i]]));
});
const number = value => Number(value.replaceAll(' ', '').replace(',', '.').replace('%', ''));
const near = (a,b,delta) => assert.ok(Math.abs(a-b) <= delta, a + ' vs ' + b);

test('both downloads match the original 27 December edition and use direct links', () => {
  for (const [name, hash] of [
    [csv, '6bd800400078a328d60039e96af26938eb03f7d2c6ad7d287a97b63295df521e'],
    [pdf, 'bf467c39bb9d343340d868be854c79342a4e25425ebde4263bf8c2696c3e7844']
  ]) {
    assert.equal(createHash('sha256').update(read(name)).digest('hex'), hash);
    assert.ok(doc.querySelector('a[download][href="' + name + '"]'));
  }
  for (const a of doc.links) {
    assert.equal(a.protocol, 'https:');
    assert.equal(a.search, '');
    assert.notEqual(a.hostname, 'link.eldorado.io');
    if (a.hash) assert.ok(doc.getElementById(a.hash.slice(1)));
  }
});

test('canonical agrees with the press page, sitemap, Open Graph and dataset', async () => {
  const { renderPressStories } = await import('../src/data/pressStories.js');
  assert.ok(renderPressStories('es').includes('href="' + path + '"'));
  assert.equal(buildSitemapXml().split('<loc>' + url + '</loc>').length, 2);
  assert.equal(doc.querySelectorAll('link[rel=canonical]').length, 1);
  assert.equal(doc.querySelector('link[rel=canonical]').href, url);
  assert.equal(doc.querySelector('meta[property="og:url"]').content, url);
  assert.equal(checkHtml(html, path), 1);
  const article = JSON.parse(doc.querySelector('script').textContent);
  assert.equal(article.mainEntityOfPage, url);
  assert.equal(article.hasPart.distribution.contentUrl, new URL(csv, url).href);
  assert.equal(doc.querySelectorAll('script:not([type="application/ld+json"])').length, 0);
});

test('all 15 rows reproduce the net, timing, effective rate and benchmark gap', () => {
  const seen = new Set();
  assert.equal(quotes.length, 15);
  assert.equal(doc.querySelectorAll('tbody tr').length, 15);
  for (const q of quotes) {
    const reverse = q.origen === 'BOB';
    const amount = +q.presupuesto_origen;
    const net = +q.neto_destino;
    const ref = reverse ? 1/0.5876 : 0.5876;
    const gap = amount - net/ref;
    near(+q.referencia_destino_por_origen, ref, 1e-10);
    near(+q.tasa_efectiva, net/amount, 5.1e-9);
    near(+q.brecha_en_origen, gap, 5.1e-7);
    near(+q.brecha_pct, gap*100/amount, 5.1e-7);
    const table = doc.getElementById(reverse ? 'bo' : 'mx' + amount);
    const row = [...table.tBodies[0].rows].find(({ cells }) => reverse
      ? number(cells[0].textContent) === amount
      : cells[0].firstChild.textContent === q.proveedor);
    assert.ok(row && !seen.has(row));
    seen.add(row);
    assert.equal(number(row.cells[1].textContent), net);
    if (reverse) {
      assert.equal(q.proveedor, 'Vita Wallet');
      assert.equal(number(row.cells[2].textContent), +(net/amount).toFixed(5));
      assert.ok(doc.querySelector('#bolivia').textContent.includes(q.plazo_estimado));
    } else {
      assert.equal(row.cells[3].textContent, q.plazo_estimado);
      assert.equal(row.querySelector('.mobile-time').textContent, q.plazo_estimado);
    }
    const cost = row.cells[reverse ? 3 : 2];
    assert.equal(number(cost.firstChild.textContent), +gap.toFixed(2));
    assert.equal(number(cost.querySelector('small').textContent), +(gap*100/amount).toFixed(2));
    assert.ok([...doc.links].some(link => link.href === q.cotizador));
  }
});

test('headline, limited reverse evidence and conflicts are visible without interaction', () => {
  const offers = quotes.filter(q => q.presupuesto_origen === '5000')
    .sort((a,b) => b.neto_destino - a.neto_destino);
  assert.equal(offers.length, 4);
  assert.equal(offers[2].proveedor, 'Paysend');
  assert.equal(offers[2].cargo_origen_mostrado, '0');
  assert.equal((offers[0].neto_destino - offers[3].neto_destino).toFixed(2), '70.05');
  assert.equal(doc.querySelector('.amount').textContent, 'Bs 70,05');
  assert.ok(doc.querySelector('#b5000').checked);
  assert.match(doc.querySelector('#bolivia .notice').textContent, /Solo Vita Wallet.*El Dorado.*ventanilla.*Aún no sabemos/);
  assert.match(doc.body.textContent, /No hicimos transferencias/);
  assert.match(doc.body.textContent, /No recibe ni transfiere fondos.*comisiones por referidos de El Dorado.*no generan comisiones/);
});
