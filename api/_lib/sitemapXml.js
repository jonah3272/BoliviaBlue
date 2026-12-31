/**
 * Sitemap XML. Only verified significant edits get lastmod.
 * A request or deployment is not evidence that the underlying rates changed.
 */

const comparisonPaths = require('../../shared/bolivianoPaths.cjs');
const englishPages = new Set([
  '/noticias', '/prensa', '/usdt-bolivia', '/binance-p2p-bolivia',
  '/que-es-dolar-blue', '/comparacion', '/bancos', '/cotiza-dolar-paralelo',
  '/comparar-qr-tarjeta', '/dolar-blue-santa-cruz', '/acerca-de', '/plataformas', '/comprar-dolares',
  '/', '/euro-a-boliviano', '/dolar-blue-hoy', '/bolivian-blue', '/calculadora',
  '/efectivo-o-tarjeta-bolivia', '/cuanto-esta-dolar-bolivia', '/fuente-de-datos', '/datos-historicos', '/api-docs']);
const BASE = 'https://www.boliviablue.com';

// Set lastmod only for a verified significant edit; ordinary deploys must not bump it.
// The methodology gained a reproducible source-composition example on 2026-10-10.
const study = { es: '/estudios/dolar-paralelo-bolivia-diciembre-2026.html', en: '/research/bolivia-blue-dollar-december-2026.html' };
// PR #79 (merged 2026-12-29) added the bilingual QR payment instructions,
// funding choices and discovery links on the home, QR and traveler guides.
const QR_GUIDE_REVISED = '2026-12-29';
const PAGES = [
  { path: '/estudios/remesas-mexico-bolivia.html', changefreq: 'yearly', priority: '0.7' },
  ...Object.values(study).map(path => ({ path, lastmod: '2026-12-27', changefreq: 'yearly', priority: '0.7' })),
  ...Object.values(comparisonPaths).map(path => ({ path, lastmod: '2026-12-14', changefreq: 'hourly', priority: '0.9' })),
  { path: '/', lastmod: QR_GUIDE_REVISED, changefreq: 'hourly', priority: '1.0' },
  { path: '/comparar-qr-tarjeta', lastmod: QR_GUIDE_REVISED, changefreq: 'monthly', priority: '0.9' },
  { path: '/efectivo-o-tarjeta-bolivia', lastmod: '2026-10-22', changefreq: 'daily', priority: '0.9' },
  { path: '/dolar-blue-hoy', lastmod: '2026-12-21', changefreq: 'hourly', priority: '1.0' },
  { path: '/bolivian-blue', lastmod: '2026-12-21', changefreq: 'hourly', priority: '0.95' },
  { path: '/calculadora', lastmod: '2026-12-28', changefreq: 'daily', priority: '0.9' },
  { path: '/cuanto-esta-dolar-bolivia', changefreq: 'hourly', priority: '0.85' },
  { path: '/cotiza-dolar-paralelo', lastmod: '2026-12-21', changefreq: 'hourly', priority: '0.85' },
  { path: '/que-es-dolar-blue', lastmod: '2026-12-21', changefreq: 'weekly', priority: '0.85' },
  { path: '/dolar-blue-la-paz', changefreq: 'hourly', priority: '0.85' },
  { path: '/dolar-blue-santa-cruz', lastmod: '2026-10-22', changefreq: 'hourly', priority: '0.85' },
  { path: '/dolar-blue-cochabamba', changefreq: 'hourly', priority: '0.85' },
  { path: '/noticias', changefreq: 'hourly', priority: '0.85' },
  { path: '/blog', changefreq: 'weekly', priority: '0.8' },
  { path: '/datos-historicos', changefreq: 'daily', priority: '0.9' },
  { path: '/comparacion', lastmod: '2026-12-21', changefreq: 'weekly', priority: '0.8' },
  { path: '/comprar-dolares', changefreq: 'weekly', priority: '0.85' },
  { path: '/plataformas', changefreq: 'weekly', priority: '0.85' },
  { path: '/binance-p2p-bolivia', lastmod: '2026-12-22', changefreq: 'daily', priority: '0.85' },
  { path: '/usdt-bolivia', lastmod: '2026-12-22', changefreq: 'daily', priority: '0.85' },
  { path: '/euro-a-boliviano', lastmod: '2026-12-14', changefreq: 'hourly', priority: '0.95' },
  { path: '/real-a-boliviano', changefreq: 'hourly', priority: '0.9' },
  { path: '/peso-a-boliviano', changefreq: 'hourly', priority: '0.9' },
  { path: '/sol-a-boliviano', lastmod: '2026-12-12', changefreq: 'hourly', priority: '0.9' },
  { path: '/peso-argentino-a-boliviano', lastmod: '2026-12-12', changefreq: 'hourly', priority: '0.9' },
  { path: '/peso-chileno-a-boliviano', lastmod: '2026-12-12', changefreq: 'hourly', priority: '0.9' },
  { path: '/bancos', lastmod: '2026-12-21', changefreq: 'monthly', priority: '0.75' },
  { path: '/preguntas-frecuentes', changefreq: 'monthly', priority: '0.85' },
  { path: '/fuente-de-datos', lastmod: '2026-10-10', changefreq: 'monthly', priority: '0.75' },
  { path: '/api-docs', changefreq: 'monthly', priority: '0.75' },
  { path: '/widget', changefreq: 'monthly', priority: '0.9' },
  { path: '/prensa', changefreq: 'monthly', priority: '0.9' },
  { path: '/guia-dinero-bolivia', lastmod: QR_GUIDE_REVISED, changefreq: 'weekly', priority: '0.9' },
  { path: '/bolivia-money-guide', lastmod: QR_GUIDE_REVISED, changefreq: 'weekly', priority: '0.9' },
  { path: '/publicitar', changefreq: 'monthly', priority: '0.85' },
  { path: '/acerca-de', changefreq: 'monthly', priority: '0.85' },
  { path: '/contacto', changefreq: 'monthly', priority: '0.65' },
  { path: '/terminos', changefreq: 'monthly', priority: '0.55' },
  { path: '/politica-de-privacidad', changefreq: 'monthly', priority: '0.55' },
];

const BLOG = [
  { path: '/blog/guia-airtm-enviar-dinero-bolivia-extranjeros', lastmod: '2026-12-23' },
  { path: '/blog/bolivia-blue-rate-reddit-discusiones-comunidad', lastmod: '2026-12-23' },
  { path: '/blog/politicas-paz-tipo-cambio', lastmod: '2026-12-23' },
  { path: '/blog/guia-comprar-dolares-binance-p2p', lastmod: '2025-11-13T12:00:00+00:00' },
  { path: '/blog/que-es-usdt-tether-guia-completa', lastmod: '2025-11-12T12:00:00+00:00' },
  { path: '/blog/estrategias-proteger-ahorros-volatilidad', lastmod: '2025-11-11T12:00:00+00:00' },
  { path: '/blog/historia-dolar-blue-bolivia-2020-2025', lastmod: '2025-11-10T12:00:00+00:00' },
  { path: '/blog/por-que-se-llama-dolar-blue-origen', lastmod: '2025-01-26T12:00:00+00:00' },
];

function urlEntry(locPath, lastmod, changefreq, priority) {
  const basePath = locPath.split('?')[0];
  const isGuide = ['/guia-dinero-bolivia', '/bolivia-money-guide'].includes(basePath);
  const isStudy = Object.values(study).includes(basePath);
  const esPath = isStudy ? study.es : isGuide ? '/guia-dinero-bolivia' : basePath;
  const enPath = isStudy ? study.en : isGuide ? '/bolivia-money-guide' : `${basePath}?lang=en`;
  // Blog translations use different slugs; do not invent query-string translations.
  // Emit query-language alternates only for pairs listed in both directions.
  const paired = isStudy || isGuide || englishPages.has(basePath);
  const alternates = Object.values(comparisonPaths).includes(basePath)
    ? Object.entries({ ...comparisonPaths, 'x-default': comparisonPaths.es }).map(([lang, url]) =>
      `    <xhtml:link rel="alternate" hreflang="${lang}" href="${BASE}${url}" />`).join('\n')
    : !paired ? '' : `
    <xhtml:link rel="alternate" hreflang="es" href="${BASE}${esPath}" />
    <xhtml:link rel="alternate" hreflang="en" href="${BASE}${enPath}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}${esPath}" />`;
  return `  <url>
    <loc>${BASE}${locPath}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}\
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${alternates}
  </url>
`;
}

function buildSitemapXml() {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">

`;
  for (const page of PAGES) {
    xml += urlEntry(page.path, page.lastmod, page.changefreq, page.priority);
    if (englishPages.has(page.path)) xml += urlEntry(`${page.path}?lang=en`, page.lastmod, page.changefreq, page.priority);
  }
  for (const article of BLOG) {
    xml += urlEntry(article.path, article.lastmod, 'monthly', '0.7');
  }
  xml += '</urlset>\n';
  return xml;
}

module.exports = {
  BASE, englishPages,
  PAGES,
  BLOG,
  buildSitemapXml,
};
