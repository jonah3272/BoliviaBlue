import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ratio = (n, d) => d > 0 && Number.isFinite(n) ? n / d : null;
const rpm = (n, d) => ratio(Number.isFinite(n) ? 1000 * n : NaN, d);
const p75 = xs => xs.length ? xs.sort((a,b) => a-b)[Math.ceil(xs.length * .75)-1] : null;
const key = e => JSON.stringify([e.partner, e.placement, e.offer, e.variant]);
const home = e => e.partner === 'eldorado' && e.placement === 'home_converter' && ['eldorado_bob_usdt','eldorado_usdt_bob'].includes(e.offer);

export function score(events, ledger = {}) {
  const tests = new Set(events.map(e => e.experiment));
  const modes = new Set(events.map(e => e.mode));
  if (tests.size !== 1 || modes.size !== 1 || !events[0]?.experiment ||
      !['manual','sponsor','measure'].includes(events[0].mode)) throw Error('Supply one experiment and mode');
  const docs = new Map();
  for (const e of events) {
    if (!e.doc || !['unit','holdout'].includes(e.arm)) throw Error('Missing assignment key');
    if (!docs.has(e.doc)) docs.set(e.doc, {arm:e.arm, assigned:false, stages:new Set(),
      viewed:new Map(), clicks:[], cls:new Map()});
    const d = docs.get(e.doc);
    if (d.arm !== e.arm) throw Error('Cross-arm document');
    if (e.event === 'mb_assigned') d.assigned = true;
    if (e.event === 'mb_stage') d.stages.add(e.stage);
    if (e.event === 'web_vital' && e.metric === 'CLS' && e.metric_id &&
        e.score != null && Number.isFinite(+e.score) && +e.score >= 0) {
      d.cls.set(e.metric_id, Math.max(d.cls.get(e.metric_id) ?? 0, +e.score));
    }
    if (home(e) && Number.isFinite(+e.micros)) {
      if (e.event === 'offer_viewed') d.viewed.set(key(e), Math.min(d.viewed.get(key(e)) ?? Infinity, +e.micros));
      if (e.event === 'referral_clicked') d.clicks.push(e);
    }
  }
  const assigned = [...docs.values()].filter(d => d.assigned);
  const report = { experiment:events[0].experiment, mode:events[0].mode,
    orphanDocuments:docs.size - assigned.length };
  if (Object.keys(ledger).length && (ledger.experiment !== report.experiment || !ledger.currency))
    throw Error('Reconcile experiment and currency first');
  for (const arm of ['holdout','unit']) {
    const rows = assigned.filter(d => d.arm === arm);
    const n = rows.length;
    const count = fn => rows.filter(fn).length;
    const cls = rows.flatMap(d => [...d.cls.values()]);
    const views = count(d => d.viewed.size);
    const clicks = count(d => d.clicks.length);
    const matched = count(d => d.clicks.some(e => d.viewed.get(key(e)) <= +e.micros));
    const stages = [...new Set(rows.flatMap(d => [...d.stages]))];
    const revenue = arm === 'holdout' ? 0 : ledger.placementRevenue;
    const a = ledger[arm] || {};
    report[arm] = {
      documents:n, stageDocuments:Object.fromEntries(stages.map(s => [s,count(d => d.stages.has(s))])),
      clsSamples:cls.length, clsCoverage:ratio(count(d => d.cls.size),n), clsP75:p75(cls),
      offerDocuments:views, intentDocuments:clicks, matchedIntentDocuments:matched,
      intentPerDocument:ratio(clicks,n), viewedThenClicked:ratio(matched, views),
      placementPerThousand:rpm(revenue,n),
      confirmedQualificationsPerThousand:rpm(a.qualified,n),
      affiliatePerThousand:rpm(a.netCommission,n),
      combinedPerThousand:Number.isFinite(a.netCommission) && Number.isFinite(revenue)
        ? rpm(a.netCommission + revenue,n) : null,
    };
  }
  const t = report.unit, h = report.holdout;
  const delta = k => t[k] == null || h[k] == null ? null : t[k]-h[k];
  report.currency = ledger.currency ?? null;
  report.change = { clsP75:delta('clsP75'), intentAbsolute:delta('intentPerDocument'),
    combinedPerThousand:delta('combinedPerThousand') };
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = readFileSync(process.argv[2],'utf8').split(/\r?\n/).filter(s=>s.trim()).map(s=>JSON.parse(s));
  const ledger = process.argv[3] ? JSON.parse(readFileSync(process.argv[3],'utf8')) : {};
  console.log(JSON.stringify(score(rows,ledger),null,2));
}
