// Offline verifier. Supply the public edition JSON files named YYYY-MM-DD.json.
// Download each from /prensa/informes/YYYY-MM-DD/v1/datos.json. No network or publication.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { verifyReport } = require('../shared/dailyEvidence.cjs');

(async () => {
  assert.ok(process.argv[2], 'Usage: node scripts/verify-history-sample.cjs <edition JSON directory>');
  const { HISTORICAL_EVIDENCE_SAMPLE } = await import('../frontend/src/data/historicalEvidenceSample.js');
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
    console.log(`Verified ${edition.date}, ${edition.day.coverage.eligible} observations, ${edition.sha256}`);
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
