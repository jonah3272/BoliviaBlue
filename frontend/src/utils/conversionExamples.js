import durable from '../../../shared/dollarSnapshot.cjs';
import { calculatorRate } from './calculatorRates.js';

// Shared by the HTML response and React. Only formatted numbers, fixed strings
// and normalized dates enter this markup. Never interpolate user input.
export function conversionExamples(raw, language, now = Date.now()) {
  const q = durable.snapshot(raw, now);
  if (!q) return '';
  const es = language === 'es';
  const locale = es ? 'es-BO' : 'en-US';
  const money = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const at = new Date(q.updated_at_iso);
  const time = at.toLocaleString(locale, { timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short' });
  const official = durable.hasBoard(q) && q.official_status === 'verified' && /^\d{4}-\d{2}-\d{2}$/.test(q.official_source_date);
  const note = es ? 'Estimación con USDT antes de comisiones. La tasa en efectivo puede variar.' : 'USDT estimate before fees. Cash rates may differ.';
  const warning = q.is_stale ? (es ? 'Lectura anterior. Confirmá la tasa antes de cambiar.' : 'Older reading. Check the rate before exchanging.') : '';
  const rows = [false, true].flatMap(bob => (bob ? [1000, 5000] : [1, 2.99, 6.49, 15, 30, 100, 900, 1000, 10000]).map(n => {
    const value = useBCB => {
      const rate = calculatorRate(q, 'USD', useBCB, bob);
      return money.format(bob ? n / rate : n * rate) + (bob ? ' USD' : ' Bs');
    };
    return `<tr class="border-t border-gray-200 dark:border-gray-700"><th scope="row" class="text-left py-2">${n.toLocaleString(locale)} ${bob ? 'Bs' : 'USD'}</th><td>${value(false)}</td><td>${official ? value(true) : '—'}</td></tr>`;
  })).join('');
  return `<section class="rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-white p-3 space-y-2">
    <h2 class="font-bold text-lg">${es ? 'Dólares y bolivianos al cambio paralelo y oficial' : 'Dollars and bolivianos at parallel and official rates'}</h2>
    ${warning ? '<strong>' + warning + '</strong>' : ''}
    <p class="text-sm">P2P · <time datetime="${at.toISOString()}">${time}</time> (UTC−4) · BCB ${official ? q.official_source_date : es ? 'sin dato vigente' : 'unavailable'}</p>
    <table class="w-full text-right tabular-nums text-sm"><thead><tr><th scope="col" class="text-left">${es ? 'Entregás' : 'You give'}</th><th scope="col">${es ? 'Recibís' : 'You get'} P2P</th><th scope="col">BCB</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="text-sm">${note}</p></section>`;
}
