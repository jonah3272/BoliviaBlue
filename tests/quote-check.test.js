import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quoteCheck } from '../frontend/src/utils/quoteCheck.js';
import { archiveGapNote, renderArchiveHtml } from '../frontend/src/data/dailyEvidenceArchive.js';

test('sale: fees reverse an apparent advantage', () => {
  const sale = quoteCheck('100', false, 11, '11,05', '6');
  assert.equal(sale.net, '1099.00');
  assert.equal(sale.delta, -100);
  assert.equal(sale.difference, '1.00');
});
test('buy: fee comes out of a fixed BOB budget', () => {
  const buy = quoteCheck('1100', true, 11, '10', '5');
  assert.equal(buy.net, '109.5000');
  assert.equal(buy.difference, '9.5000');
  assert.equal(quoteCheck('1100', true, 11, '11').delta, 0);
});
test('reject invalid prices, budgets and fees', () => {
  for (const input of ['0', '1e3', '-1', '11.1,5', '']) assert.equal(quoteCheck('100', false, 11, input), null);
  for (const fee of ['-2','1.222','100']) assert.equal(quoteCheck('100', true, 11, '10', fee), null);
  assert.equal(quoteCheck('100', true, null, '10'), null);
});
test('archive flags only internal dates, never unpublished pages or duplicate revisions', () => {
  const rows = ['2026-12-17','2026-12-17','2026-12-13','2026-10-09'].map((date,i) =>
    ({date, revision:i+1, path:'/prensa/informes/'+date+'/v'+(i+1)}));
  const note = archiveGapNote(rows,'es','2026-12-13');
  assert.match(note,/2026-12-14 – 2026-12-16/);
  assert.doesNotMatch(note,/2026-10/);
  assert.ok(renderArchiveHtml(rows,'es',{nextBefore:'2026-12-13'}).includes(note));
  assert.equal(archiveGapNote(rows,'en','2026-12-17'),'');
  assert.doesNotMatch(renderArchiveHtml(rows,'en',{unavailable:true}),/No edition listed/);
});
