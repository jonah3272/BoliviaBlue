// Run with Node 22+. Optional directory containing YYYY-MM-DD.json source editions.
const fs = require('node:fs');
const path = require('node:path');
const { verifyReport, median, reportPath, BASE } = require('../shared/dailyEvidence.cjs');

function summarize(report) {
  const { day, date, revision, sha256 } = verifyReport(report);
  const spread = side => {
    const values = day.eligible.map(o => o[side + '_range']);
    return Number((median(values) * 100).toFixed(4));
  };
  return { date, revision, sha256, count: day.coverage.eligible, buy100: spread('buy'), sell100: spread('sell') };
}
async function main() {
  const study = require('../frontend/public/studies/2026-12-07-20/data.json');
  const assert = require('node:assert/strict');
  for (const row of study) {
    const file = reportPath(row.date, row.revision) + '/datos.json';
    let report;
    if (process.argv[2]) report = JSON.parse(fs.readFileSync(path.join(process.argv[2], row.date + '.json'), 'utf8'));
    else {
      const response = await fetch(BASE + file);
      if (!response.ok) throw new Error(file + ' HTTP ' + response.status);
      report = await response.json();
    }
    assert.deepEqual(summarize(report), row);
    console.log('Verified', row.date, row.count);
  }
}
module.exports = { summarize };
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
