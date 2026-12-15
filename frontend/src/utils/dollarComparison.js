import { homeSourceComparison } from './homeSourceComparison.js';

export const comparisonStyle = 'max-w-xl mx-auto my-3 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-slate-900 p-3 text-center text-sm text-gray-900 dark:text-white';
export const presetStyle = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-sky-200 dark:border-sky-700 px-1 font-semibold text-sky-800 dark:text-sky-200 bg-white dark:bg-gray-800';

export function dollarComparison(rate, language, home, now = Date.now()) {
  const es = language !== 'en';
  const m = homeSourceComparison(rate, language, now);
  if (!m.sources.available) return null;
  const bolivianos = new Intl.NumberFormat(es ? 'es-BO' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const amounts = [m.sources.buy, m.sources.sell].map(n => bolivianos.format(n * 100));
  const label = es ? '100 USDT antes de comisiones' : '100 USDT before fees';
  const directions = home
    ? (es ? `Vender 100 USDT ≈ Bs ${amounts[1]} antes de comisiones.` : `Sell 100 USDT ≈ Bs ${amounts[1]} before fees.`)
    : es
    ? `Al comprar pagás Bs ${amounts[0]}. Al vender recibís Bs ${amounts[1]}.`
    : `Pay Bs ${amounts[0]} to buy. Receive Bs ${amounts[1]} when selling.`;
  const board = m.singleOfficial
    ? `${m.official.label} · ${m.officialValue} Bs/USD · ${m.official.official_source_date}` : null;
  const presets = [['usd', 50], ['usd', 100], ['usd', 500], ['bob', 1000]].map(([key, amount]) => ({
    href: `/calculadora?${key}=${amount}${es ? '' : '&lang=en'}`,
    key, amount, label: `${amount} ${key.toUpperCase()}`,
  }));
  return {
    warning: m.sources.stale ? (es ? 'Última lectura disponible, actualización pendiente.' : 'Last available reading, update pending.') : null,
    boardShort: board && !m.official.stale
      ? `BCB · ${m.officialValue} Bs/USD · ${m.official.official_source_date}` : null,
    label: home ? null : label, directions, board, gapPercent: m.gapPercent, gap: m.gapLabel, presets,
    back: home ? null : { href: es ? '/' : '/?lang=en', label: es ? 'Dólar blue y paralelo en Bolivia hoy' : 'Bolivia blue dollar rate today' },
  };
}
