// Fixed supplementary research snapshot; no network calls during build or runtime.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { BASKET, BASE, median, reportPath, verifyReport } = require('../shared/dailyEvidence.cjs');
const rows = require('../frontend/public/studies/2026-12-17-23/data.json');
const root = '/studies/2026-12-17-23';
const dates = Array.from({ length: 7 }, (_, i) => '2026-12-' + (17 + i));
const names = { binance: 'Binance', eldorado: 'El Dorado', bybit: 'Bybit' };
const source = row => BASE + reportPath(row.date, row.revision) + '/datos.json';
const round = n => Number(n.toFixed(6));
function summarize(report) {
  const r = verifyReport(report);
  assert.ok(r.day.coverage.qualifies);
  const platforms = BASKET.map(id => {
    const values = r.day.eligible.map(o => {
      const p = o.platforms.find(p => p.id === id);
      return (p.buy - p.sell) * 100;
    });
    return { id, median_bob_per_100_usdt: round(median(values)), negative: values.filter(x => x < 0).length, zero: values.filter(x => x === 0).length };
  });
  return { date: r.date, revision: r.revision, sha256: r.sha256, count: r.day.eligible.length, platforms };
}
function validate(data) {
  assert.deepEqual(data.map(r => r.date), dates);
  for (const row of data) {
    assert.equal(row.revision, 1);
    assert.match(row.sha256, /^[0-9a-f]{64}$/);
    assert.ok(Number.isInteger(row.count) && row.count > 0);
    assert.deepEqual(row.platforms.map(p => p.id), BASKET);
    for (const p of row.platforms) {
      assert.ok(Number.isFinite(p.median_bob_per_100_usdt));
      assert.ok([p.negative, p.zero].every(n => Number.isInteger(n) && n >= 0) && p.negative + p.zero <= row.count);
    }
  }
}
validate(rows);
const total = rows.reduce((sum, row) => sum + row.count, 0);
const weekly = BASKET.map(id => ({ id, median: median(rows.map(r => r.platforms.find(p => p.id === id).median_bob_per_100_usdt)) }));
function csv() {
  return ['date_bolivia,platform,observations,median_buy_minus_sell_bob_per_100_usdt,negative_observations,zero_observations,source_json,edition_sha256',
    ...rows.flatMap(r => r.platforms.map(p => [r.date, p.id, r.count, p.median_bob_per_100_usdt, p.negative, p.zero, source(r), r.sha256].join(',')))].join('\r\n') + '\r\n';
}
function render(lang) {
  const es = lang === 'es', t = (a,b) => es ? a : b;
  const n = x => x.toLocaleString(es ? 'es-BO' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const count = total.toLocaleString(es ? 'es-BO' : 'en-US');
  return `<section id="round-trip"><h2>${t('Compra y venta de 100 USDT en la misma plataforma: 17–23 de diciembre de 2026','Buying and selling 100 USDT on the same platform: December 17–23, 2026')}</h2>
<p>${t('Una pregunta distinta: ¿cuánta diferencia había entre el precio de compra y de venta de la misma plataforma?','A different question: how far apart were the buy and sell quotes on each platform?')} ${t('En siete informes consecutivos, con','Across seven consecutive reports containing')} ${count} ${t('lecturas válidas por plataforma, la mediana de las siete medianas diarias fue:','eligible observations per platform, the median of the seven daily medians was:')}</p>
<ul>${weekly.map(p => `<li>${names[p.id]}: Bs ${n(p.median)} ${t('por 100 USDT','per 100 USDT')}</li>`).join('')}</ul>
<p>${t('No es el precio de una operación real ni una recomendación de plataforma. La cantidad se utiliza únicamente para expresar el diferencial en bolivianos; no confirma disponibilidad, límites, método de pago, comisiones o ejecución. No mide el precio del dólar en efectivo.','This is not an executed trade or a platform recommendation. The amount only expresses the quote gap in bolivianos; it does not establish availability, limits, payment method, fees or execution. It is not a cash-dollar price.')}</p>
<table><caption>${t('Mediana diaria de compra menos venta, Bs por 100 USDT','Daily median buy minus sell, Bs per 100 USDT')}</caption><thead><tr><th scope="col">${t('Día','Day')}</th><th scope="col">${t('Lecturas','Readings')}</th>${BASKET.map(id=>`<th scope="col">${names[id]}</th>`).join('')}</tr></thead><tbody>
${rows.map(r=>`<tr><th scope="row"><a href="${reportPath(r.date,r.revision)+(es?'':'?lang=en')}">${r.date.slice(-2)} ↗</a></th><td>${r.count}</td>${r.platforms.map(p=>`<td>${n(p.median_bob_per_100_usdt)}</td>`).join('')}</tr>`).join('')}
</tbody></table>
<p>${t('Método: restamos venta de compra para cada plataforma y lectura válida del conjunto fijo, multiplicamos por 100, calculamos la mediana por día y luego la mediana de los siete días. Conservamos el signo del diferencial. Todos los días cumplen el criterio de cobertura del informe; cada día recibe el mismo peso, aunque la frecuencia de muestreo dentro del día puede variar. Son observaciones, no transacciones.','Method: subtract the sell quote from the buy quote for each eligible fixed-basket reading and platform, multiply by 100, take the daily median and then the median of the seven days. The sign is preserved. All days pass the report coverage gate; days have equal weight, though sampling frequency within a day may vary. These are observations, not transactions.')}</p>
<p>${t('Transparencia: Bolivia Blue puede recibir comisiones por referidos de El Dorado. Este análisis aplica el mismo método a las tres plataformas y no incluye enlaces de referido.','Disclosure: Bolivia Blue may receive El Dorado referral commissions. This analysis applies the same method to all three platforms and contains no referral links.')}</p>
<div class="actions"><a download href="${root}/data.csv">CSV</a><a download href="${root}/data.json">JSON</a><a href="https://github.com/jonah3272/BoliviaBlue/blob/main/scripts/december-roundtrip.cjs">${t('Código de verificación','Verification code')}</a></div></section>`;
}
function dataset(lang, url) {
  const es = lang === 'es';
  return { '@context':'https://schema.org', '@type':'Dataset', '@id':url+'#round-trip', url:url+'#round-trip',
    name:es?'Diferencial de compra y venta en una misma plataforma P2P, Bolivia, 17–23 de diciembre de 2026':'Within-platform P2P buy–sell spread in Bolivia, December 17–23, 2026',
    description:es?'Medianas diarias de compra menos venta en Bs por 100 USDT, a partir de siete informes publicados.':'Daily medians of buy minus sell in Bs per 100 USDT, from seven published reports.',
    inLanguage:lang, temporalCoverage:'2026-12-17/2026-12-23', spatialCoverage:{'@type':'Place', name:'Bolivia'},
    creator:{'@type':'Organization',name:'Bolivia Blue',url:BASE+'/'}, isBasedOn:rows.map(source),
    variableMeasured:{'@type':'PropertyValue',name:'Median buy minus sell',unitText:'BOB / 100 USDT'},
    distribution:['csv','json'].map(ext=>({'@type':'DataDownload',contentUrl:BASE+root+'/data.'+ext,encodingFormat:ext==='csv'?'text/csv':'application/json'})) };
}
module.exports = { summarize, validate, rows, total, weekly, csv, render, dataset, root };
if (require.main === module) {
  assert.equal(process.argv.length, 9, 'Supply seven local v1 JSON report files in date order');
  const actual = process.argv.slice(2).map(file => summarize(JSON.parse(fs.readFileSync(file,'utf8'))));
  validate(actual);
  assert.deepEqual(actual, rows);
  console.log('Verified seven editions and independently reproduced all 21 daily medians.');
}
