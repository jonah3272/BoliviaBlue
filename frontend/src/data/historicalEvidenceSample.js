// A fixed historical example extracted from seven immutable published v1 editions.
// Never present this as the latest rates, change its dates or silently update its values.
// Reproduce with: node scripts/verify-history-sample.cjs <directory of edition JSON files>.
export const HISTORICAL_EVIDENCE_SAMPLE = Object.freeze([
  Object.freeze({"date": "2026-12-17", "revision": 1, "buy": 11.89, "sell": 11.84, "eligible": 646, "sha256": "c978878ef9c1acc175494abc9912c19570e73036e80bfaa7c4f9282fd76fd473"}),
  Object.freeze({"date": "2026-12-18", "revision": 1, "buy": 11.9, "sell": 11.84, "eligible": 897, "sha256": "59b702c24e2888cd4fb39b491dff568814a5e6e897c1ba93790d6e2fcc8f3739"}),
  Object.freeze({"date": "2026-12-19", "revision": 1, "buy": 11.925, "sell": 11.87, "eligible": 941, "sha256": "b6d47ec4e1d3daf1ed45fe2913bd80036982c0d3f26c7ba5fbbadb673b0fa1ac"}),
  Object.freeze({"date": "2026-12-20", "revision": 1, "buy": 11.92, "sell": 11.86, "eligible": 928, "sha256": "1a7b6d7a1cb7a7350f955c9900577dc7332df65d26a665ec95580625928a525e"}),
  Object.freeze({"date": "2026-12-21", "revision": 1, "buy": 11.87, "sell": 11.81, "eligible": 1167, "sha256": "ddaa06d0acbd7a6d78fe6ec9060a48c238f143cca4b0e4e2cee4c956795ad40c"}),
  Object.freeze({"date": "2026-12-22", "revision": 1, "buy": 11.83, "sell": 11.785, "eligible": 1199, "sha256": "39416159291c0151f74b2cd547604fd389dc8221c4c0a95d178d14fd18339d84"}),
  Object.freeze({"date": "2026-12-23", "revision": 1, "buy": 11.81, "sell": 11.75, "eligible": 1114, "sha256": "aafb512f752928c3e2490a84f45c66d9f5ad0df57b921b115378dab6c34105ef"}),
]);

export function historicalEvidenceSample(language = 'es') {
  const es = language !== 'en';
  const rate = new Intl.NumberFormat(es ? 'es-BO' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const count = new Intl.NumberFormat(es ? 'es-BO' : 'en-US');
  return {
    heading: es ? 'Referencia P2P histórica: 17–23 de diciembre de 2026' : 'Historical P2P exchange-rate sample: December 17–23, 2026',
    introduction: es
      ? 'Muestra fija de siete días completos en hora de Bolivia. Cada fila resume las medianas diarias de compra y venta de la canasta fija Binance, El Dorado y Bybit. Los enlaces llevan a las ediciones publicadas y sus datos verificables.'
      : 'A fixed sample of seven completed days in Bolivia time. Each row shows the daily buy and sell medians for the fixed Binance, El Dorado and Bybit basket. Links lead to the published evidence editions and their verifiable data.',
    caption: es ? 'Medianas diarias observadas en Bs por USDT (BOB/USDT)' : 'Observed daily medians, bolivianos per USDT (BOB/USDT)',
    dateLabel: es ? 'Fecha / informe' : 'Date / report',
    buyLabel: es ? 'Compra' : 'Buy',
    sellLabel: es ? 'Venta' : 'Sell',
    samplesLabel: es ? 'Observaciones elegibles' : 'Eligible observations',
    limitations: es
      ? 'Muestra histórica, no cotizaciones actuales. Compra y venta son campos del recolector; no son precios garantizados ni de dólares físicos. Las medianas no están ponderadas por tiempo ni volumen. Esta tabla no reemplaza la serie histórica interactiva.'
      : 'Historical sample, not current quotes. Buy and sell are collector fields, not guaranteed or cash-dollar prices. Medians are not weighted by time or volume. This table does not replace the interactive historical series.',
    archiveLabel: es ? 'Ver todos los informes publicados' : 'Browse all published evidence reports',
    archiveHref: es ? '/prensa#informes-diarios' : '/prensa?lang=en#informes-diarios',
    rows: HISTORICAL_EVIDENCE_SAMPLE.map((row) => ({
      ...row,
      href: '/prensa/informes/' + row.date + '/v' + row.revision + (es ? '' : '?lang=en'),
      buyText: rate.format(row.buy),
      sellText: rate.format(row.sell),
      eligibleText: count.format(row.eligible),
    })),
  };
}
