const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkHtml } = require('./check-jsonld.cjs');
const { reportHtml } = require('../../shared/dailyEvidenceRender.cjs');
const seed = require('../../data/daily-evidence/2026-10-13-v1.json');

const wrap = text => '<script type="application/ld+json">' + text + '</script>';

test('identifies a bad escape in the second block and accepts properly escaped text', () => {
  const good = wrap(JSON.stringify({ name: 'Bolivia "Blue" ' + String.fromCharCode(92) + 'q' }));
  assert.equal(checkHtml(good, 'good'), 1);
  const bad = wrap(String.raw`{"name":"Bolivia\q"}`);
  assert.throws(() => checkHtml(good + bad, 'example.html'), /example.html JSON-LD #2/);
});

test('checks nested Dataset descriptions in both daily report languages', () => {
  assert.throws(() => checkHtml(wrap('{"about":{"@type":"Dataset","name":"Test"}}'), 'bad'), /description/);
  for (const lang of ['es', 'en']) {
    assert.equal(checkHtml(reportHtml(seed, lang), lang), 1);
  }
});
