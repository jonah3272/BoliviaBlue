import { NEIGHBOR_FIAT_LIST } from '../frontend/src/config/neighborFiats.js';
import { neighborQuote } from '../frontend/src/utils/neighborQuote.js';
import { sanitizeLangSearch } from '../frontend/src/utils/urlLang.js';
import { currencyHtml } from './currencyHtml.js';

export { NEIGHBOR_FIAT_LIST };
export const neighborConfig = path => NEIGHBOR_FIAT_LIST.find(config => config.path === path);

export function renderNeighborHtml(html, config, search = '', rate = null, now = Date.now()) {
  const language = new URLSearchParams(sanitizeLangSearch(search)).get('lang') === 'en' ? 'en' : 'es';
  const es = language === 'es';
  const model = neighborQuote(config, rate, language, now);
  const { heading, title, description, status, observedAt } = model;
  const locale = es ? 'es-BO' : 'en-US';
  const when = observedAt && new Intl.DateTimeFormat(locale, {
    timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(observedAt));
  const links = [
    ['/', es ? 'Dólar paralelo en Bolivia' : 'Bolivia parallel dollar'],
    ['/fuente-de-datos', es ? 'Metodología' : 'Methodology'],
    ['/calculadora', es ? 'Calculadora' : 'Calculator'],
    ['/euro-a-boliviano', 'EUR / BOB'], ['/real-a-boliviano', 'BRL / BOB'], ['/peso-a-boliviano', 'COP / BOB'],
    ...NEIGHBOR_FIAT_LIST.filter(item => item.path !== config.path).map(item => [item.path, item.code + ' / BOB']),
  ];
  // Only validated numbers, a strict ISO instant and fixed translations enter the shell.
  const table = model.available ? `<table class="w-full text-sm tabular-nums">
    <caption class="py-2">${es ? 'Referencia vía USDT antes de comisiones' : 'USDT cross rate before fees'}</caption>
    <thead><tr><th>${config.code}</th><th>${es ? 'Costo de compra' : 'Cost to buy'} (Bs)</th><th>${es ? 'Ingreso por venta' : 'Sale proceeds'} (Bs)</th></tr></thead>
    <tbody>${config.convertAmounts.map(amount => `<tr><th scope="row">${amount.toLocaleString(locale)}</th><td>${(amount * model.buy).toFixed(2)}</td><td>${(amount * model.sell).toFixed(2)}</td></tr>`).join('')}</tbody>
  </table>` : '';
  const shell = `<main data-seo-shell="${config.path.slice(1)}" class="max-w-3xl mx-auto p-4 space-y-4 text-center">
    <h1 class="text-2xl sm:text-4xl font-bold">${heading}</h1>
    <p>${description}</p>
    ${status ? `<p role="status">${status}</p>` : ''}
    ${when ? `<p><time datetime="${observedAt}">${when}</time> (${es ? 'hora de Bolivia' : 'Bolivia time'})</p>` : ''}
    ${table}
    <nav class="flex flex-wrap justify-center gap-3 text-blue-600">${links.map(([path,label]) => `<a href="${path}${es ? '' : '?lang=en'}">${label}</a>`).join('')}</nav>
  </main>`;
  return currencyHtml(html, { path: config.path, language, heading, title, description, shell });
}
