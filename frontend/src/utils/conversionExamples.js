import durable from '../../../shared/dollarSnapshot.cjs';
import { calculatorRate } from './calculatorRates.js';

// Both renderers use the same verified observation. Never echo query strings.
export function conversionExamples(raw, language, now = Date.now()) {
  const q = durable.snapshot(raw, now);
  if (!q) return '';
  const es = language === 'es';
  const locale = es ? 'es-BO' : 'en-US';
  const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const at = new Date(q.updated_at_iso);
  const time = at.toLocaleString(locale, { timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short' });
  const stamp = `<time datetime="${at.toISOString()}">${time}</time> (UTC−4)`;
  if (q.is_stale || now - at.getTime() > 1200000) {
    return `<p data-calculator-delayed>${es ? 'Última lectura P2P' : 'Last P2P reading'} · ${stamp}. ${es ? 'Esperando una nueva cotización para calcular los ejemplos.' : 'Waiting for a new quote to calculate examples.'}</p>`;
  }
  const official = durable.hasBoard(q) && q.official_status === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(q.official_source_date);
  const amount = (n, bob, bcb = false) => {
    const rate = calculatorRate(q, 'USD', bcb, bob);
    return money.format(bob ? n / rate : n * rate) + (bob ? ' USD' : ' Bs');
  };
  function table(values, bob, caption) {
    const rows = values.map(n => {
      const label = n.toLocaleString(locale) + (bob ? ' Bs' : ' USD');
      const href = '/calculadora?' + (bob ? 'bob=' : 'usd=') + n + (es ? '' : '&amp;lang=en');
      return `<tr class="border-t border-gray-200 dark:border-gray-700"><th scope="row" class="text-left"><a class="inline-flex items-center min-h-11 underline text-sky-700 dark:text-sky-300" href="${href}">${label}</a></th><td>${amount(n,bob)}</td>${official ? '<td>' + amount(n,bob,true) + '</td>' : ''}</tr>`;
    }).join('');
    return `<div class="overflow-x-auto"><table class="w-full text-right tabular-nums text-sm"><caption class="text-left font-semibold py-2">${caption}</caption><thead><tr><th scope="col" class="text-left">${es ? 'Entregás' : 'You give'}</th><th scope="col">${es ? 'Recibís' : 'You get'} P2P</th>${official ? '<th scope="col">BCB</th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  const example = amount(100, false);
  return `<section data-conversion-examples class="rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white p-3 space-y-2">
    <h2 class="font-bold text-lg">${es ? '¿Cuánto son 100 dólares en bolivianos?' : 'How much is $100 in bolivianos?'}</h2>
    <p>${es ? 'Por 100 USD recibirías' : 'For 100 USD you would receive'} <strong>${example}</strong> ${es ? 'al cambio paralelo' : 'at the blue rate'}${official ? (es ? ' y ' : ' and ') + amount(100,false,true) + (es ? ' al oficial' : ' at the official rate') : ''}.</p>
    <p class="text-sm">${es ? 'Estimación con USDT antes de comisiones. La tasa en efectivo puede variar.' : 'USDT estimate before fees. Cash rates may differ.'}</p>
    <p class="text-sm">P2P · ${stamp} · BCB ${official ? q.official_source_date : es ? 'sin dato vigente' : 'unavailable'}</p>
    ${table([1, 19, 100, 500, 1000, 1200], false, es ? 'Dólares a bolivianos' : 'Dollars to bolivianos')}
    ${table([100, 1000, 5000], true, es ? 'Bolivianos a dólares' : 'Bolivianos to dollars')}
    <details><summary class="cursor-pointer py-3 font-semibold">${es ? 'Más montos en dólares' : 'More dollar amounts'}</summary>
    ${table([2, 2.99, 4.99, 6.49, 15, 30, 33, 125, 130, 220, 420, 900, 1700, 3000, 3500, 10000, 15000], false, 'USD → BOB')}</details></section>`;
}
