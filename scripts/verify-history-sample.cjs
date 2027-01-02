// Offline verifier. Supply the public edition JSON files named YYYY-MM-DD.json.
// Download each from /prensa/informes/YYYY-MM-DD/v1/datos.json. No network or publication.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { verifyReport } = require('../shared/dailyEvidence.cjs');

(async () => {
  assert.ok(process.argv[2], 'Usage: node scripts/verify-history-sample.cjs <edition JSON directory>');
  const { reportHtml } = require("../shared/dailyEvidenceRender.cjs");
  const { HISTORICAL_EVIDENCE_SAMPLE, historicalEvidenceSample } = await import('../frontend/src/data/historicalEvidenceSample.js');
  const dates = Array.from({ length: 7 }, (_, i) => '2026-12-' + (17 + i));
  assert.deepEqual(HISTORICAL_EVIDENCE_SAMPLE.map(row => row.date), dates);
  for (const sample of HISTORICAL_EVIDENCE_SAMPLE) {
    const edition = verifyReport(JSON.parse(readFileSync(join(process.argv[2], sample.date + '.json'), 'utf8')));
    assert.equal(edition.day.coverage.qualifies, true);
    assert.equal(edition.day.coverage.hours.length, 24);
    assert.deepEqual(sample, {
      date: edition.date,
      revision: edition.revision,
      buy: edition.day.summary.buy,
      sell: edition.day.summary.sell,
      eligible: edition.day.coverage.eligible,
      sha256: edition.sha256,
    });
    for (const lang of ['es', 'en']) {
      const row = historicalEvidenceSample(lang).rows.find(item => item.date === edition.date);
      const suffix = lang === 'en' ? '?lang=en' : '';
      assert.equal(row.href, edition.path + suffix);
      const destination = reportHtml(edition, lang);
      assert.ok(destination.includes('<html lang="' + lang + '">'), row.href);
      assert.ok(destination.includes('<link rel="canonical" href="' + edition.url + suffix + '"'), row.href);
      assert.ok(destination.includes(edition.sha256), 'Missing edition digest at ' + row.href);
    }
    console.log(`Verified ${edition.date}, ${edition.day.coverage.eligible} observations, ${edition.sha256}`);
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
