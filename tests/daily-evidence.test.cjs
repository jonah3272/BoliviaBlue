const { test }=require('node:test');const assert=require('node:assert/strict');
const core=require('../shared/dailyEvidence.cjs');const render=require('../shared/dailyEvidenceRender.cjs');
const seed=require('../data/daily-evidence/2026-10-13-v1.json');
const clone=x=>JSON.parse(JSON.stringify(x));
function row(t,buy=10,sell=12){return {t,buy,sell,source_observation:{version:1,observed_at:t,method:'median_of_platform_quotes',quote_asset:'USDT',fiat:'BOB',platforms:core.BASKET.map(id=>({id,buy,sell}))}};}
function day(date='2026-10-13'){return Array.from({length:48},(_,i)=>row(new Date(Date.parse(core.dayBounds(date).start)+i*30*60000+5*60000).toISOString()));}
const analyze=rows=>core.analyzeDay('2026-10-13',rows,'2026-10-14T04:00:00Z');
test('all five launch editions verify, with independent reference results',()=>{const expected=[11.865,11.83,11.835,11.83675,11.86175];for(let i=0;i<5;i++){let r=require(`../data/daily-evidence/2026-10-${String(9+i).padStart(2,'0')}-v1.json`);core.verifyReport(r);assert.ok(Math.abs(r.day.summary.mid-expected[i])<1e-12);assert.equal(r.day.coverage.hours.length,24);}assert.ok(Math.abs(seed.comparison.change-0.025)<1e-12);assert.ok(Math.abs(seed.comparison.change_percent-0.2112066234397)<1e-10);assert.equal(require('../data/daily-evidence/2026-10-09-v1.json').comparison,null);});
test('Bolivia boundaries, leap validity, current day and out-of-range rows',()=>{assert.equal(core.completedDate('2026-10-14T03:59:59Z'),'2026-10-12');assert.equal(core.completedDate('2026-10-14T04:00:00Z'),'2026-10-13');assert.equal(core.dayBounds('2026-10-13').end,'2026-10-14T04:00:00.000Z');assert.throws(()=>core.dayBounds('2026-02-30'));assert.throws(()=>core.analyzeDay('2026-10-14',[],'2026-10-14T23:59:59Z'),/not completed/);assert.throws(()=>analyze([row('2026-10-14T04:00:00Z')]),/outside/);});
test('coverage gates fail closed and invalid previous day suppresses all comparisons',()=>{assert.equal(analyze(day()).coverage.qualifies,true);const missingHour=day().filter((_,i)=>i!==10&&i!==11);assert.equal(analyze(missingHour).coverage.qualifies,false);const r=core.createReport({date:'2026-10-13',rows:day(),previousRows:[],generatedAt:'2026-10-14T04:00:00Z'});assert.equal(r.comparison,null);assert.equal(r.previous.summary,null);assert.throws(()=>core.createReport({date:'2026-10-13',rows:missingHour,generatedAt:'2026-10-14T04:00:00Z'}),/Coverage gate/);});
test('unrecognized provenance, duplicates and incomplete basket excluded with reasons',()=>{let rows=day();rows[1].source_observation=null;rows[2].source_observation.observed_at=rows[1].t;rows[3].source_observation.platforms.pop();rows.push(clone(rows[4]));let c=analyze(rows).coverage;assert.equal(c.exclusions.missing_provenance,1);assert.equal(c.exclusions.invalid_provenance,1);assert.equal(c.exclusions.missing_basket_source,1);assert.equal(c.exclusions.duplicate_timestamp,2);});
test('fourth platform never silently changes the fixed basket',()=>{let rows=day();for(const r of rows){r.source_observation.platforms.push({id:'okx',buy:30,sell:32});r.buy=10;r.sell=12;}let a=analyze(rows);assert.equal(a.summary.mid,11);assert.equal(a.eligible[0].platforms.length,3);});
test('median of observation midpoints is not average of daily side medians',()=>{let rows=day();rows.forEach((r,i)=>{const [b,s]=i<16?[1,100]:i<32?[2,3]:[90,4];r.buy=b;r.sell=s;r.source_observation.platforms.forEach(p=>{p.buy=b;p.sell=s;});});let a=analyze(rows);assert.equal(a.summary.mid,47);assert.notEqual(a.summary.mid,(a.summary.buy+a.summary.sell)/2);});
test('hash and recomputation reject corruption even with recomputed hash',()=>{let r=clone(seed);r.day.summary.mid=999;assert.throws(()=>core.verifyReport(r),/hash/);let {sha256,...payload}=r;r.sha256=core.digest(payload);assert.throws(()=>core.verifyReport(r),/calculation/);});
test('corrections require chain and first edition cannot impersonate a correction',()=>{assert.throws(()=>core.createReport({date:seed.date,rows:seed.day.evidence,revision:2}),/Correction/);assert.throws(()=>core.createReport({date:seed.date,rows:seed.day.evidence,correction:{reason:'test'}}),/First edition/);});
test('CSV retains all original source quotes and safely labels rejected unknown IDs',()=>{const csv=core.sourceCsv(seed);assert.equal(csv.trim().split('\n').length,1+(72+72)*3);assert.match(csv,/report_sha256/);assert.match(csv,/binance/);let rows=day();rows[1].source_observation.platforms[0].id='=1+1';const r=core.createReport({date:'2026-10-13',rows,generatedAt:'2026-10-14T04:00:00Z'});assert.doesNotMatch(core.sourceCsv(r),/=1\+1/);assert.match(core.sourceCsv(r),/unrecognized_source/);});
test('schema metadata is whitelisted on rejected evidence',()=>{let rows=day();rows[2].source_observation.version={secret:'not-schema'};let a=analyze(rows);assert.equal(a.evidence[2].source_observation.version,null);});
test('bilingual server HTML contains substantive evidence and same-payload downloads',()=>{for(const lang of ['es','en']){const html=render.reportHtml(seed,lang);assert.match(html,/11\.86175/);assert.match(html,/0\.02500/);assert.match(html,/datos\.json/);assert.match(html,/fuentes\.csv/);assert.match(html,/<title id="chart-title">/);assert.match(html,/America\/La_Paz/);assert.match(html,/SHA-256/);assert.match(html,/aria-labelledby/);assert.doesNotMatch(html,/confidence interval.*guaranteed|tamper.proof|immutable/i);assert.match(html,new RegExp(seed.sha256));}});
test('SVG includes attribution, date, basket, units, complete hash and portable dimensions',()=>{const svg=render.chartSvg(seed);for(const value of ['Bolivia Blue',seed.date,'Binance + El Dorado + Bybit','BOB/USDT',seed.sha256,seed.url])assert.ok(svg.includes(value));assert.match(svg,/width="1200" height="720"/);assert.equal(svg,render.chartSvg(seed));});
test('renderer escapes correction notes and preserves the old revision link',()=>{const r=core.createReport({date:seed.date,rows:seed.day.evidence,previousRows:seed.previous.evidence,revision:2,correction:{reason:'<img src=x onerror=alert(1)>',previous_sha256:seed.sha256},generatedAt:'2026-10-14T22:00:00Z'});let h=render.reportHtml(r);assert.doesNotMatch(h,/<img src=x/);assert.match(h,/&lt;img/);assert.match(h,/2026-10-13\/v1/);});
module.exports={day,row};

test('publication chart stays legible and keyboard-scrollable on narrow pages',()=>{const html=render.reportHtml(seed,'en');assert.match(html,/min-width:800px/);assert.match(html,/class="chart-scroll" tabindex="0" role="region"/);assert.match(html,/Scroll the chart to see the full day/);});

test('closing observation, contributions and prior close come from the frozen report', () => {
  for (const language of ['es', 'en']) {
    const last = seed.day.eligible.at(-1);
    const html = render.reportHtml(seed, language);
    assert.ok(html.includes('id="corte-diario"'));
    assert.ok(html.includes('datetime="' + last.t + '"'));
    for (const p of last.platforms) assert.ok(html.includes(p.buy.toFixed(5)));
    const cite = render.citation(seed, language);
    assert.ok(cite.includes(last.sell.toFixed(5)));
    assert.ok(cite.includes('23:40:26 (UTC−4)'));
    assert.ok(cite.includes('0.000%'));
    assert.ok(cite.includes(seed.sha256));
  }
});
