// node scripts/benchmark-report-html.cjs /path/to/baseline-checkout /path/to/datos.json
// Both checkouts need their normal server dependencies. No network calls.
// The first request for each implementation starts with empty edition caches.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const [baseline, file] = process.argv.slice(2);
const report = JSON.parse(fs.readFileSync(file, 'utf8'));
const store = require('../api/_lib/dailyEvidenceStore');
const row = {slug:store.slugFor(report.date,report.revision),content:store.encodeReport(report)};
const copy = () => ({ ...row, content:Buffer.from(row.content).toString() });
const db = {from(table) {
  assert.equal(table,'blog_articles');
  return { select(){return this},eq(){return this},gte(){return this},lt(){return this},
    limit(){return {data:[copy()]}},maybeSingle(){return {data:copy()}} };
}};
const expected = {};
async function measure(root) {
  const handler = require(path.resolve(root,'api/_lib/dailyReport.js')).createHandler(()=>db);
  const times = [];
  for(let i=0;i<10;i++) {
    const lang = i%2 ? 'es' : 'en';
    const query = {date:report.date,revision:report.revision,format:'html',lang};
    const res = {setHeader(){},status(code){this.code=code;return this},send(body){this.body=body;return this}};
    const start = performance.now();
    await handler({method:'GET',query},res);
    times.push(performance.now()-start);
    assert.equal(res.code,200);
    assert.ok(res.body.includes(report.sha256));
    expected[lang] ??= res.body;
    assert.equal(res.body,expected[lang]);
  }
  return {ms:times.reduce((a,b)=>a+b,0),firstMs:times[0]};
}
(async()=>{
  const before=await measure(baseline);
  const after=await measure(path.resolve(__dirname,'..'));
  console.log({date:report.date, before, after, speedup:before.ms/after.ms});
})().catch(error=>{console.error(error.message.slice(0,200)); process.exitCode=1});
