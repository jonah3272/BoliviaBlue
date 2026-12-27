import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { reportLinks } from '../frontend/src/data/reportLinks.js';
import { renderPressStories } from '../frontend/src/data/pressStories.js';
const require = createRequire(import.meta.url);
const { paths, render, csv } = require('../scripts/build-december-study.cjs');
const { buildSitemapXml } = require('../api/_lib/sitemapXml.js');
const base = 'https://www.boliviablue.com';
for (const lang of ['es','en']) test('study discovery, data and canonical ' + lang, () => {
  const {html,chart} = render(lang);
  const url = base + paths[lang];
  assert.ok(reportLinks(lang).some(([href])=>href===paths[lang]));
  assert.ok(renderPressStories(lang).includes('href="'+paths[lang]+'"'));
  assert.ok(html.includes('rel="canonical" href="'+url+'"'));
  const entry = buildSitemapXml().split('</url>').find(item=>item.includes('<loc>'+url+'</loc>'));
  for(const href of Object.values(paths)) assert.ok(entry.includes(base+href) && html.includes(base+href));
  const dataset = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(dataset.isBasedOn.length,11);
  // Direct static crawl paths from indexed studies to the correct guide locale.
  const suffix = lang==='en'?'?lang=en':'';
  const wrongSuffix = lang==='en'?'':'?lang=en';
  for (const path of ['/bolivian-blue','/usdt-bolivia','/binance-p2p-bolivia']) {
    assert.equal(html.split('href="'+path+suffix+'"').length-1, 1);
    assert.ok(!html.includes('href="'+path+wrongSuffix+'"'));
    assert.ok(buildSitemapXml().includes('<loc>'+base+path+suffix+'</loc>'));
  }
  const external = 'https://mundoejecutivo.com.bo/finanzas/como-comprar-dolares-en-bolivia-bancos-requisitos/';
  assert.ok(html.includes('href="'+external+'" rel="nofollow" hreflang="es"'));
  assert.ok(html.includes(lang==='es'?'no una fuente de las observaciones P2P':'not a source for the P2P observations'));
  assert.ok(dataset.isBasedOn.every(source=>source.startsWith(base+'/')));
  assert.equal(dataset.url,url);
  assert.equal(dataset.distribution.length,2);
  assert.equal(chart.match(/width="14" height="[^"]+" rx="2"/g).length,22);
  assert.equal(html.match(/scope="row"/g).length,21);
});
test('CSV keeps missing days blank and preserves the count',()=>{
  const rows=csv().trim().split('\r\n').slice(1).map(line=>line.split(','));
  assert.deepEqual(rows.filter(r=>!r[1]).map(r=>r[0]),['2026-12-14','2026-12-15','2026-12-16']);
  assert.equal(rows.reduce((sum,row)=>sum+Number(row[1]),0),3916);
});


const roundtrip = require('../scripts/december-roundtrip.cjs');
test('supplementary seven-day signed spread snapshot and provenance', () => {
  assert.equal(roundtrip.total, 6892);
  assert.deepEqual(roundtrip.weekly.map(p=>p.median), [5,19.35,2.9]);
  const rows = roundtrip.csv().trim().split('\r\n').slice(1);
  assert.equal(rows.length,21);
  assert.equal(new Set(rows.map(row=>row.split(',').at(-1))).size,7);
  for (const lang of ['es','en']) {
    const {html} = render(lang);
    const objects = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
    assert.equal(objects.length,2);
    assert.equal(objects[1].isBasedOn.length,7);
    assert.ok(html.includes('id="round-trip"'));
    assert.ok(html.includes('href="'+roundtrip.root+'/data.csv"'));
    assert.ok(html.includes('href="'+roundtrip.root+'/data.json"'));
    assert.ok(html.includes(lang==='es'?'comisiones por referidos':'referral commissions'));
  }
});
