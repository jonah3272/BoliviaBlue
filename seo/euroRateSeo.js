import { currencyHtml } from './currencyHtml.js';
import { euroRateModel, euroExamples, euroConversionTable, euroSearchMeta, euroSnapshot } from '../frontend/src/utils/euroRateModel.js';
import comparisonPaths from '../shared/bolivianoPaths.cjs';
export { euroRateModel };
import { sanitizeLangSearch } from '../frontend/src/utils/urlLang.js';

const PATH = '/euro-a-boliviano';
const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** Initial HTML only: React keeps its existing converter, history and next-step links. */
export function renderEuroRateHtml(html, search = '', rate = null, now = Date.now()) {
  const language = new URLSearchParams(sanitizeLangSearch(search)).get('lang') === 'en' ? 'en' : 'es';
  const es = language === 'es';
  const suffix = es ? '' : '?lang=en';
  const model = euroRateModel(rate, now);
  const { heading, title, quote, when, status, qualification, description } = euroSearchMeta(rate, language, now);
  const table = euroConversionTable(rate, language, now);
  const tableHtml = table ? `<section data-euro-conversions class="mx-auto max-w-3xl text-left rounded-xl border border-gray-200 dark:border-gray-700 p-3 sm:p-5 space-y-2"><h2 class="font-semibold text-lg">${esc(table.heading)}</h2><p class="text-sm">${esc(table.note)}</p><table class="w-full text-sm tabular-nums text-right"><thead><tr>${table.columns.map((c,i)=>`<th scope="col" class="${i===0?'text-left':''}">${esc(c)}</th>`).join('')}</tr></thead><tbody>${table.rows.map(([amount,buy,sell])=>`<tr class="border-t border-gray-200 dark:border-gray-700"><th scope="row" class="text-left py-2">${esc(amount)}</th><td>${esc(buy)}</td><td>${esc(sell)}</td></tr>`).join('')}</tbody></table></section>` : '';
  const examples = euroExamples(rate, model, language);
  const links = [
    ['/fuente-de-datos', es ? 'Metodología' : 'Methodology'], ['/calculadora', es ? 'Calculadora' : 'Calculator'],
    ['/', es ? 'Dólar blue' : 'Blue dollar'], ['/dolar-blue-hoy', es ? 'Dólar blue hoy' : 'Blue dollar today'],
    ['/real-a-boliviano', es ? 'Real a boliviano' : 'Real to boliviano'], ['/peso-a-boliviano', es ? 'Peso colombiano' : 'Colombian peso'],
  ];
  const shell = `<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="euro-a-boliviano"><div class="text-center space-y-4 mb-8">
<h1 class="text-3xl sm:text-5xl font-bold text-gray-900 dark:text-white">${esc(heading)}</h1>
<p class="text-base text-gray-700 dark:text-gray-300 max-w-2xl mx-auto" data-euro-quote>${esc(quote)}</p>
${status ? `<p class="text-sm text-amber-700 dark:text-amber-300" data-euro-stale>${esc(status)}</p>` : ''}
<p class="text-sm text-gray-600 dark:text-gray-400">${esc(qualification)}</p>
${when ? `<p class="text-sm text-gray-600 dark:text-gray-400">${es ? 'Lectura EUR' : 'EUR observation'}: <time datetime="${esc(model.observedAt)}">${esc(when)}</time> (${es ? 'hora de Bolivia' : 'Bolivia time'}).</p>` : ''}
${tableHtml}
<div class="max-w-2xl mx-auto space-y-3">${examples.map(([q,a]) => `<section><h2 class="font-semibold">${esc(q)}</h2><p>${esc(a)}</p></section>`).join('')}
<a class="text-blue-700 underline" href="${comparisonPaths[language]}">${es ? 'Bolivianos a dólares y euros' : 'Bolivianos to dollars and euros'}</a></div>
<nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="${es ? 'Enlaces relacionados' : 'Related links'}">${links.map(([path, label]) => `<a href="${path + suffix}" class="text-blue-600 dark:text-blue-400 font-medium">${esc(label)}</a>`).join('')}</nav>
</div></main>`;
  const quoteSnapshot = euroSnapshot(rate, now);
  let out = currencyHtml(html, { path: PATH, language, heading, title, description, shell });
  out = out.replace(/<script type="application\/json" id="bb-euro-snapshot">[^<]*<\/script>/gi, '');
  if (quoteSnapshot) out = out.replace('</head>', () => `<script type="application/json" id="bb-euro-snapshot">${JSON.stringify(quoteSnapshot).replaceAll('<', '\\u003c')}</script></head>`);
  return out;
}
