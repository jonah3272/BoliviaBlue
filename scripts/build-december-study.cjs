// Published snapshot. Build from checked-in public summaries only. No requests at build or page load.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { median, BASE, reportPath } = require('../shared/dailyEvidence.cjs');
const rows = require('../frontend/public/studies/2026-12-07-20/data.json');
const roundtrip = require('./december-roundtrip.cjs');
const paths = { es: '/estudios/dolar-paralelo-bolivia-diciembre-2026.html', en: '/research/bolivia-blue-dollar-december-2026.html' };
const root = '/studies/2026-12-07-20';
const days = Array.from({length:14}, (_, i) => '2026-12-' + String(i+7).padStart(2,'0'));
assert.deepEqual(rows.map(d=>d.date), days.filter(date=>!['14','15','16'].includes(date.slice(-2))));
for (const d of rows) {
  assert.match(d.sha256,/^[a-f0-9]{64}$/);
  assert.ok(Number.isInteger(d.count) && d.count > 0 && d.revision === 1);
  assert.ok([d.buy100,d.sell100].every(v => Number.isFinite(v) && v>=0 && v<=12));
}
const buy = median(rows.map(d=>d.buy100)), sell = median(rows.map(d=>d.sell100));
const count = rows.reduce((a,d)=>a+d.count,0);
const higher = rows.filter(d=>d.sell100>d.buy100).length;
assert.deepEqual([buy,sell,count,higher],[8.2,9.75,3916,8]);
const find = date => rows.find(d=>d.date===date);
const source = d => BASE + reportPath(d.date,d.revision);
function csv() {
  return ['date_bolivia,observations,buy_range_bob_per_100_usdt,sell_range_bob_per_100_usdt,source_json,edition_sha256',
    ...days.map(date=>{const d=find(date);return d?[date,d.count,d.buy100,d.sell100,source(d)+'/datos.json',d.sha256].join(','):date+',,,,,';})].join('\r\n')+'\r\n';
}
function render(lang) {
  const es=lang==='es', t=(a,b)=>es?a:b;
  const n=(x, digits=2)=>x.toLocaleString(es?'es-BO':'en-US',{minimumFractionDigits:digits,maximumFractionDigits:Math.max(3,digits)});
  const title=t('Dólar paralelo en Bolivia: diferencias entre tres plataformas','Bolivia blue dollar rates across three P2P platforms');
  const period=t('7 al 20 de diciembre de 2026','December 7–20, 2026');
  const lead=t('Por cada 100 USDT, la diferencia típica entre la cotización más alta y la más baja fue de Bs 8,20 en compra y Bs 9,75 en venta.','For 100 USDT, the typical difference between the highest and lowest quotes was Bs 8.20 on the buy side and Bs 9.75 on the sell side.');
  const description=lead+' Binance, El Dorado '+t('y','and')+' Bybit.';
  const label=t('Diferencia diaria entre plataformas','Daily difference across platforms');
  const legend=t('Mediana diaria en Bs por 100 USDT','Daily median in Bs per 100 USDT');
  const a=t('Compra','Buy'),b=t('Venta','Sell');
  const missing=t('Sin informe','No report');
  const url=BASE+paths[lang],other=es?'en':'es', suffix=es?'':'?lang=en';
  const chart=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 475" width="760" height="475" role="img" aria-labelledby="title desc">
<title id="title">${label}</title><desc id="desc">${legend}. ${lead} ${missing} 14–16.</desc>
<rect width="760" height="475" rx="14" fill="#f3f7fb"/>
<g font-family="Arial,sans-serif" fill="#102847"><text x="32" y="43" font-size="25" font-weight="bold">${label}</text>
<text x="32" y="75" font-size="18">${legend}</text>
<g font-size="17" font-weight="bold"><rect x="515" y="60" width="14" height="14" fill="#1554be"/><text x="536" y="73">${a}</text><rect x="630" y="60" width="14" height="14" fill="#b44c16"/><text x="651" y="73">${b}</text></g>
${[0,3,6,9,12].map(v=>`<path d="M56 ${360-v*20}H730" stroke="#c7d6e5"/><text font-size="17" text-anchor="end" x="44" y="${366-v*20}">${v}</text>`).join('')}
<rect x="393" y="120" width="144" height="240" fill="#dee7f0"/><text font-size="18" x="465" y="242" text-anchor="middle">${missing}</text>
${days.map((date,i)=>{const d=find(date),x=81+i*48;return `<text font-size="17" text-anchor="middle" x="${x}" y="388">${date.slice(-2)}</text>`+(d?[d.buy100,d.sell100].map((v,j)=>`<rect x="${x-16+17*j}" y="${360-v*20}" width="14" height="${v*20}" rx="2" fill="${j?'#b44c16':'#1554be'}"/>`).join(''):'');}).join('')}
<text x="32" y="440" font-size="17">${period}</text><text x="728" y="440" font-size="17" font-weight="bold" text-anchor="end">BoliviaBlue.com</text></g></svg>`;
  const dataset={'@context':'https://schema.org','@type':'Dataset',name:title,description,url,inLanguage:lang,
    datePublished:'2026-12-21',temporalCoverage:'2026-12-07/2026-12-20',spatialCoverage:{'@type':'Place',name:'Bolivia'},
    creator:{'@type':'Organization',name:'Bolivia Blue',url:BASE+'/'},isBasedOn:rows.map(source),
    measurementTechnique:legend,variableMeasured:[a,b].map(x=>({'@type':'PropertyValue',name:label+' · '+x,unitText:'BOB / 100 USDT'})),
    distribution:['csv','json'].map(ext=>({'@type':'DataDownload',contentUrl:BASE+root+'/data.'+ext,encodingFormat:ext==='csv'?'text/csv':'application/json'}))};
  const html=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | ${t('Dic','Dec')} 2026</title><meta name="description" content="${description}"><link rel="canonical" href="${url}">
${Object.entries({...paths,'x-default':paths.es}).map(([l,p])=>`<link rel="alternate" hreflang="${l}" href="${BASE+p}">`).join('')}
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:type" content="article">
<script type="application/ld+json">${JSON.stringify(dataset)}</script>
<script type="application/ld+json">${JSON.stringify(roundtrip.dataset(lang,url))}</script>
<style>*{box-sizing:border-box}body{margin:0 auto;padding:0 20px 64px;max-width:840px;color:#102847;font:17px/1.6 system-ui,sans-serif}nav,.actions{display:flex;gap:14px;flex-wrap:wrap;align-items:center}nav{justify-content:space-between;padding:22px 0;border-bottom:1px solid #dae2ee}a{color:#124eb1;text-underline-offset:3px}nav a:first-child{font-weight:850;text-decoration:none;font-size:21px}h1{font-size:clamp(32px,6vw,54px);line-height:1.08;letter-spacing:-.04em;margin:14px 0 24px}h2{font-size:24px;line-height:1.2;margin:36px 0 12px}.kicker{margin-top:38px;font-size:14px;font-weight:700;color:#315577}.lead{font-size:22px;line-height:1.4}svg{display:block;width:100%;height:auto;margin:26px 0 16px}.actions a{font-size:15px;font-weight:650}table{border-collapse:collapse;width:100%;text-align:right;font-size:15px;font-variant-numeric:tabular-nums}td,th{padding:9px 4px;border-bottom:1px solid #dce5ed}th:first-child{text-align:left}thead{background:#eef4fa}aside{padding:16px;background:#f3f7fb;border-left:4px solid #1554be}small{display:block;color:#415774;margin:18px 0}footer{margin-top:32px;border-top:1px solid #ccd9e9;padding-top:16px}@media(max-width:500px){table{font-size:13px}body{padding:0 14px 42px}.actions{gap:10px}}@media print{.actions,nav{display:none}svg,table{break-inside:avoid}}</style></head>
<body><nav><a href="/${suffix}">Bolivia Blue</a><a href="${paths[other]}" hreflang="${other}">${t('English','Español')}</a></nav>
<main><p class="kicker">${period} · ${t('ESTUDIO P2P','P2P STUDY')}</p><h1>${title}</h1><p class="lead">${lead}</p>
<p>${t('La diferencia fue mayor en venta en 8 de los 11 días con informe. Analizamos 3.916 lecturas de Binance, El Dorado y Bybit. Cada día tiene el mismo peso.','The sell-side gap was larger on 8 of the 11 reported days. We analyzed 3,916 observations from Binance, El Dorado and Bybit. Each day carries equal weight.')}</p>
${chart}<div class="actions"><a download href="${root}/data.csv">CSV</a><a download href="${root}/data.json">JSON</a><a download href="${root}/${lang}.svg">${t('Gráfico','Chart')} (SVG)</a><a href="#data">${t('Ver las fuentes','View sources')}</a></div>
<h2>${t('Qué cambia al comparar ofertas','How to interpret the gap')}</h2>
<p>${t('El 10 de diciembre, la mediana de las diferencias entre plataformas llegó a Bs 11,95 por cada 100 USDT en compra. El 19 fue de Bs 6,35. Los precios publicados pueden tener límites, comisiones y métodos de pago distintos.','On December 10, the median difference between platforms on the buy side was Bs 11.95 per 100 USDT. On December 19 it was Bs 6.35. Advertised prices can have different limits, fees and payment methods.')}</p>
<aside>${t('Comparamos precios publicados del mismo lado del mercado. La diferencia entre plataformas no mide la brecha con el dólar oficial, el precio del efectivo ni un ahorro garantizado.','We compared quotes on the same side of the market. These differences do not measure the premium over the official dollar, cash exchange prices or guaranteed savings.')}</aside>
<p>${t('Para interpretar estas diferencias, consultá','To interpret these differences, see')} <a href="/bolivian-blue${suffix}">${t('cómo leer una cotización de compra y venta','how to read buy and sell quotes')}</a>, <a href="/usdt-bolivia${suffix}">${t('cómo se usa USDT como referencia','how USDT is used as a dollar proxy')}</a> ${t('y','and')} <a href="/binance-p2p-bolivia${suffix}">${t('cómo comparar ofertas de Binance P2P','how to compare Binance P2P offers')}</a>.</p>
<p><a href="/cotiza-dolar-paralelo${suffix}">${t('Compará dos ofertas con sus comisiones','Compare two offers after fees')} →</a></p>
<p>${t('Si buscás dólares en efectivo en lugar de USDT, Mundo Ejecutivo Bolivia ofrece una guía sobre la compra de divisas en bancos y casas de cambio.','If you need physical dollars rather than USDT, Mundo Ejecutivo Bolivia has a guide to buying foreign currency at banks and exchange houses (in Spanish).')} <a href="https://mundoejecutivo.com.bo/finanzas/como-comprar-dolares-en-bolivia-bancos-requisitos/" rel="nofollow" hreflang="es">${t('Leer la guía de Mundo Ejecutivo Bolivia','Read the Mundo Ejecutivo Bolivia guide')}</a>. ${t('Es una lectura complementaria, no una fuente de las observaciones P2P de este estudio.','This is supplemental reading, not a source for the P2P observations in this study.')}</p>
${roundtrip.render(lang)}
<h2 id="data">${t('Datos y fuentes por día','Daily data and sources')}</h2>
<p>${t('Diciembre de 2026, hora de Bolivia. Valores en Bs por 100 USDT. Cada fecha enlaza al informe de esa jornada.','December 2026, Bolivia time. Values in Bs per 100 USDT. Each linked date opens the original daily report.')}</p>
<table><thead><tr><th scope="col">${t('Día','Day')}</th><th scope="col">${t('Lecturas','Readings')}</th><th scope="col">${a}</th><th scope="col">${b}</th></tr></thead><tbody>
${days.map(date=>{const d=find(date);return d?`<tr><th scope="row"><a href="${reportPath(date,d.revision)+suffix}">${date.slice(-2)} ↗</a></th><td>${d.count}</td><td>${n(d.buy100)}</td><td>${n(d.sell100)}</td></tr>`:`<tr><th scope="row">${date.slice(-2)}</th><td colspan="3">${missing}</td></tr>`;}).join('')}</tbody></table>
<h2>${t('Cómo reproducir el cálculo','How to reproduce the calculation')}</h2>
<p>${t('En cada lectura válida restamos el precio más bajo del más alto de las tres plataformas, por separado para compra y venta. Multiplicamos la diferencia por 100. Calculamos la mediana de cada día y luego la mediana de los 11 resultados diarios de cada lado.','For each eligible observation, subtract the lowest platform price from the highest separately for buys and sells. Multiply the difference by 100. Take each day’s median, then the median of the 11 daily values for each side.')}</p>
<p>${t('Del 14 al 16 de diciembre no había informes publicados al hacer el corte. Dejamos esos días en blanco. Las lecturas fueron más frecuentes a partir del 17. Dar el mismo peso a cada día limita el efecto de esa diferencia, aunque no elimina los cambios de muestreo dentro del día.','No published reports were available for December 14–16 at the cutoff. We left them blank. Observations were more frequent from December 17. Equal weighting keeps those dates from dominating the result, but cannot remove differences in sampling within each day.')}</p>
<p><a href="/fuente-de-datos${suffix}">${t('Método de recolección','Collection method')}</a> · <a href="https://github.com/jonah3272/BoliviaBlue/blob/main/scripts/verify-december-study.cjs">${t('Código de verificación','Verification code')}</a></p>
<small>${t('Publicado por Bolivia Blue el 21 de diciembre de 2026. Ediciones v1. Para ver correcciones, consultá cada informe.','Published by Bolivia Blue on December 21, 2026. Based on v1 editions. Check individual reports for corrections.')}</small>
</main><footer class="actions"><a href="/${suffix}">${t('Dólar blue hoy en Bolivia','Bolivia blue dollar rate today')}</a><a href="/dolar-blue-hoy${suffix}">${t('Gráfico histórico','Historical chart')}</a><a href="/prensa${suffix}">${t('Prensa','Press kit')}</a></footer></body></html>`;
  return {html,chart};
}
function build(dist) {
  function write(file, body) {
    const target=path.join(dist,file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,body);
  }
  write(root+'/data.csv',csv());
  write(roundtrip.root+'/data.csv',roundtrip.csv());
  for (const lang of ['es','en']) {
    const {html,chart}=render(lang);
    write(paths[lang],html);
    write(root+'/'+lang+'.svg',chart);
  }
}
module.exports={build,render,paths,csv};
if (require.main===module) build(path.join(__dirname,'../frontend/dist'));

